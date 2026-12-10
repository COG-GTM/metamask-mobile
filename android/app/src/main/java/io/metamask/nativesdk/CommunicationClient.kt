package io.metamask.nativesdk

import android.content.*
import android.os.IBinder
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter
import java.lang.ref.WeakReference

/**
 * Wallet-side React Native module. It talks to [MessageService] in-process only, so dapp requests
 * and wallet replies are never exposed to other apps through broadcasts.
 */
class CommunicationClient(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val reactAppContext = reactContext

    override fun getName() = "CommunicationClient"

    @Volatile
    private var isServiceConnected = false
    private var messageService: IMessegeService? = null

    private val connectionStatusManager: ConnectionStatusManager = ConnectionStatusManager.getInstance()

    private var didPerformTearDown = false

    companion object {
        @Volatile
        private var listeningClient: WeakReference<CommunicationClient>? = null

        /** Called in-process by [MessageService] with an authenticated dapp event. */
        fun emitToWallet(event: String, data: String): Boolean {
            val client = listeningClient?.get() ?: return false
            client.broadcastToMetaMask(event, data)
            return true
        }

        fun requestBind() {
            Logger.log("CommunicationClient:: Request to bind service")
            listeningClient?.get()?.bindService()
        }
    }

    private val serviceConnection = object : ServiceConnection {

        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            Logger.log("CommunicationClient:: Service connected $name")
            messageService = IMessegeService.Stub.asInterface(service)
            isServiceConnected = true
            connectionStatusManager.onMetaMaskConnect()
        }

        override fun onServiceDisconnected(name: ComponentName?) {
            Logger.error("CommunicationClient:: Metamask disconnected $name")
            messageService = null
            isServiceConnected = false
            connectionStatusManager.onMetaMaskDisconnect()
        }
    }

    fun broadcastToMetaMask(event: String, data: Any) {
        Logger.log("CommunicationClient:: dapp -> metamask event=$event")
        reactAppContext.getJSModule(
            RCTDeviceEventEmitter::class.java
        )
            .emit(event, data)
    }

    private fun startListening() {
        Logger.log("CommunicationClient:: startListening")
        listeningClient = WeakReference(this)
        connectionStatusManager.onMetaMaskBroadcastRegistered()
    }

    private fun stopListening() {
        Logger.log("CommunicationClient:: stopListening")
        if (listeningClient?.get() === this) {
            listeningClient = null
        }
        connectionStatusManager.onMetaMaskBroadcastUnregistered()
    }

    override fun invalidate() {
        super.invalidate()
        Logger.log("CommunicationClient:: invalidate - app terminated")

        if (!didPerformTearDown) {
            destroyActiveConnections()
        }
    }

    private fun destroyActiveConnections() {
        unbindService()
        stopListening()
        connectionStatusManager.onMetaMaskDisconnect()
        didPerformTearDown = true
    }

    /*
        @ReactMethods
     */

    @ReactMethod
    fun bindService(promise: Promise) {
        Logger.log("CommunicationClient:: MetaMask binding")

        if (isServiceConnected) {
            promise.resolve(true)
            return
        }
        promise.resolve(bindService())
    }

    private fun bindService(): Boolean {
        startListening()

        Logger.log("CommunicationClient:: Binding native module")
        val intent = Intent(reactAppContext, MessageService::class.java)
        val success = reactAppContext.bindService(
            intent,
            serviceConnection,
            Context.BIND_IMPORTANT)

        // Metamask ready, start sending messages
        connectionStatusManager.onMetaMaskReady()
        return success
    }

    @ReactMethod
    fun unbindService(promise: Promise) {
        unbindService()
        promise.resolve(null)
    }

    private fun unbindService() {
        Logger.log("CommunicationClient:: unbindService")
        try {
            reactAppContext.unbindService(serviceConnection)
        } catch (e: IllegalArgumentException) {
            Logger.error("CommunicationClient:: service was not bound")
        }
    }

    /** Sends a wallet message only to the dapp that owns [sessionId]. */
    @ReactMethod
    fun sendMessage(message: String, sessionId: String, promise: Promise) {
        promise.resolve(null)

        if (!isServiceConnected) {
            Logger.log("CommunicationClient::sendMessage rx from wallet - service not yet connected")
            return
        }

        if (sessionId.isEmpty() || !MessageService.sendToDapp(sessionId, message)) {
            Logger.log("CommunicationClient::sendMessage no dapp session to deliver to")
            return
        }

        Logger.log("CommunicationClient::sendMessage wallet -> dapp session=$sessionId")
    }

    @ReactMethod
    fun disconnect(promise: Promise) {
        Logger.log("CommunicationClient:: Disconnecting native module")
        unbindService()
        promise.resolve(null)
    }

    @ReactMethod
    fun isConnected(promise: Promise) {
        Logger.log("isConnected: $isServiceConnected")
        promise.resolve(isServiceConnected)
    }
}
