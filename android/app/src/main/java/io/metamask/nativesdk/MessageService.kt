package io.metamask.nativesdk

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Binder
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Process
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.security.MessageDigest
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

/**
 * Exported Binder service that native dapps (other apps) bind to.
 *
 * Every call is attributed to the calling app via [Binder.getCallingUid]. Each calling app gets its
 * own callback and key exchange, session ids are bound to the app that opened them
 * ([DappSessionRegistry]), and traffic to the wallet stays in-process ([CommunicationClient]).
 */
class MessageService : Service(), MetaMaskConnectionStatusCallback {
    private class DappClient(val uid: Int, val identity: String) {
        var callback: IMessegeServiceCallback? = null
        var deathRecipient: IBinder.DeathRecipient? = null
        val keyExchange = KeyExchange()
        // Callbacks are synchronous Binder calls; a dapp that never returns only blocks its own queue.
        val outbound = ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS, LinkedBlockingQueue(MAX_PENDING_CALLBACKS))
    }

    // Dapp callbacks are synchronous Binder calls, so keep them off the UI thread.
    private val workerThread = HandlerThread("MessageService").apply { start() }
    private val workHandler = Handler(workerThread.looper)
    private val clients = HashMap<Int, DappClient>()
    private val jobQueue: MutableList<() -> Unit> = mutableListOf()

    private var isMetaMaskReady = false
    private var isMetaMaskBroadcastRegistered = false
    private var isMetaMaskBoundServiceConnected = false

    private lateinit var sessionRegistry: DappSessionRegistry
    private val connectionStatusManager: ConnectionStatusManager = ConnectionStatusManager.getInstance()

    companion object {
        private const val SESSION_BINDINGS_PREFS = "io.metamask.nativesdk.session_bindings"
        private const val MAX_PENDING_CALLBACKS = 64

        @Volatile
        private var activeService: WeakReference<MessageService>? = null

        /** Called in-process by [CommunicationClient] with a plaintext wallet message. */
        fun sendToDapp(sessionId: String, message: String): Boolean {
            val service = activeService?.get() ?: return false
            service.workHandler.post { service.deliverToDapp(sessionId, message) }
            return true
        }
    }

    override fun onCreate() {
        super.onCreate()
        val prefs = applicationContext.getSharedPreferences(SESSION_BINDINGS_PREFS, Context.MODE_PRIVATE)
        sessionRegistry = DappSessionRegistry(object : DappSessionRegistry.Store {
            override fun ownerOf(sessionId: String): String? = prefs.getString(sessionId, null)
            override fun setOwner(sessionId: String, callerIdentity: String) {
                prefs.edit().putString(sessionId, callerIdentity).apply()
            }
        })
        activeService = WeakReference(this)
        connectionStatusManager.setCallback(this)
    }

    override fun onDestroy() {
        super.onDestroy()
        Logger.log("MessageService:: onDestroy")
        activeService = null
        workHandler.post { clients.values.forEach { it.outbound.shutdownNow() } }
        workerThread.quitSafely()
    }

    override fun onBind(p0: Intent?): IBinder {
        Logger.log("MessageService:: onBind")
        return binder
    }

    override fun onMetaMaskConnect() {
        Logger.log("MessageService:: onMetaMaskConnect")
        workHandler.post {
            isMetaMaskBoundServiceConnected = true
            resumeQueuedJobs()
        }
    }

    override fun onMetaMaskReady() {
        Logger.log("MessageService:: onMetaMaskReady")
        workHandler.post {
            isMetaMaskReady = true
            resumeQueuedJobs()
        }
    }

    override fun onMetaMaskBroadcastRegistered() {
        Logger.log("MessageService:: onMetaMaskBroadcastRegistered")
        workHandler.post { isMetaMaskBroadcastRegistered = true }
    }

    override fun onMetaMaskBroadcastUnregistered() {
        Logger.log("MessageService:: onMetaMaskBroadcastUnregistered")
        workHandler.post { isMetaMaskBroadcastRegistered = false }
    }

    override fun onMetaMaskDisconnect() {
        Logger.log("MessageService:: onMetaMaskDisconnect")
        workHandler.post { isMetaMaskBoundServiceConnected = false }
        trackEvent(Event.SDK_DISCONNECTED, SessionManager.getInstance().sessionId)
    }

    private val binder = object : IMessegeService.Stub() {
        override fun registerCallback(callback: IMessegeServiceCallback?) {
            val uid = Binder.getCallingUid()
            if (uid == Process.myUid()) {
                Logger.log("MessageService:: Metamask callback registered")
                return
            }
            workHandler.post { registerDappCallback(uid, callback) }
        }

        override fun sendMessage(bundle: Bundle) {
            val uid = Binder.getCallingUid()
            if (uid == Process.myUid()) {
                return
            }
            val keyExchangeJson = bundle.getString(KEY_EXCHANGE)
            val messageJson = bundle.getString(MESSAGE)
            workHandler.post { handleDappMessage(uid, keyExchangeJson, messageJson) }
        }
    }

    private fun registerDappCallback(uid: Int, callback: IMessegeServiceCallback?) {
        val identity = callerIdentity(uid)
        if (identity == null) {
            Logger.error("MessageService:: rejecting callback from unidentified uid=$uid")
            return
        }

        val existing = clients[uid]
        val client = if (existing != null && existing.identity == identity) existing else {
            existing?.let { removeClient(it) }
            DappClient(uid, identity).also { clients[uid] = it }
        }

        client.deathRecipient?.let { client.callback?.asBinder()?.unlinkToDeath(it, 0) }
        client.callback = callback
        client.deathRecipient = callback?.let {
            val recipient = IBinder.DeathRecipient {
                workHandler.post { if (client.callback === it) removeClient(client) }
            }
            try {
                it.asBinder().linkToDeath(recipient, 0)
                recipient
            } catch (e: Exception) {
                null
            }
        }
        Logger.log("MessageService:: Dapp callback registered for uid=$uid")
    }

    private fun removeClient(client: DappClient) {
        if (clients[client.uid] === client) {
            clients.remove(client.uid)
            sessionRegistry.forgetUid(client.uid)
            client.outbound.shutdownNow()
        }
    }

    private fun handleDappMessage(uid: Int, keyExchangeJson: String?, messageJson: String?) {
        val client = clients[uid]
        if (client == null || client.callback == null) {
            Logger.error("MessageService:: rejecting message from uid=$uid without a registered callback")
            return
        }

        try {
            if (keyExchangeJson != null) {
                handleKeyExchange(client, keyExchangeJson)
            } else if (messageJson != null) {
                Logger.log("MessageService::sendMessage rx from dapp")
                val messageJsonObject = JSONObject(messageJson)
                val id = messageJsonObject.optString("id")
                val message = messageJsonObject.optString("message")

                if (isMetaMaskBoundServiceConnected || isMetaMaskReady || isMetaMaskBroadcastRegistered) {
                    handleMessage(client, message, id)
                } else {
                    if (!client.keyExchange.keysExchanged()) {
                        Logger.log("MessageService:: keys not exchanged, request new key exchange")
                        initiateKeyExchange(client)
                    } else {
                        Logger.log("MessageService:: SDK not yet connected to wallet, sending request to connect")
                        CommunicationClient.requestBind()
                    }
                    Logger.log("MessageService:: queueing job while waiting for SDK to connect to wallet")
                    queueJob { handleMessage(client, message, id) }
                }
            }
        } catch (e: Exception) {
            Logger.error("MessageService:: failed to handle message from uid=$uid: ${e.message}")
        }
    }

    private fun handleKeyExchange(client: DappClient, message: String) {
        Logger.log("MessageService:: Received key exchange")
        val json = JSONObject(message)

        val keyExchangeStep = json.optString(KeyExchange.TYPE, KeyExchangeMessageType.KEY_HANDSHAKE_SYN.name)
        val type = KeyExchangeMessageType.valueOf(keyExchangeStep)
        val theirPublicKey = json.optString(KeyExchange.PUBLIC_KEY)
        val keyExchangeMessage = KeyExchangeMessage(type.name, theirPublicKey)
        val nextStep = client.keyExchange.nextKeyExchangeMessage(keyExchangeMessage)

        if (nextStep != null) {
            val exchangeMessage = JSONObject().apply {
                put(KeyExchange.PUBLIC_KEY, nextStep.publicKey)
                put(KeyExchange.TYPE, nextStep.type)
            }.toString()

            sendToClient(client, KEY_EXCHANGE, exchangeMessage)
        }

        if (
            type == KeyExchangeMessageType.KEY_HANDSHAKE_SYNACK ||
            type == KeyExchangeMessageType.KEY_HANDSHAKE_ACK) {
            client.keyExchange.complete()

            val keysExchangedMessage = JSONObject().apply {
                put("type", EventType.KEYS_EXCHANGED.value)
            }.toString()

            sendToClient(client, MESSAGE, client.keyExchange.encrypt(keysExchangedMessage))
        }
    }

    private fun initiateKeyExchange(client: DappClient) {
        Logger.log("MessageService:: Initiating key exchange")

        val keyExchangeMessage = JSONObject().apply {
            put(KeyExchange.PUBLIC_KEY, client.keyExchange.publicKey)
            put(KeyExchange.TYPE, KeyExchangeMessageType.KEY_HANDSHAKE_START.name)
        }.toString()

        sendToClient(client, KEY_EXCHANGE, keyExchangeMessage)
    }

    private fun handleMessage(client: DappClient, message: String, id: String) {
        if (clients[client.uid] !== client) {
            return
        }

        val payloadJsonObject = try {
            JSONObject(client.keyExchange.decrypt(message))
        } catch (e: Exception) {
            Logger.error("MessageService:: failed to decrypt message from uid=${client.uid}: ${e.message}")
            return
        }
        val isOriginatorInfo = payloadJsonObject.optString("originatorInfo").isNotEmpty()

        val decision = sessionRegistry.authorize(id, client.identity, client.uid, isOriginatorInfo)
        if (decision == DappSessionRegistry.Decision.REJECTED) {
            Logger.error("MessageService:: rejecting message for a session not owned by uid=${client.uid}")
            return
        }

        SessionManager.getInstance().sessionId = id

        if (isOriginatorInfo) {
            payloadJsonObject.put("clientId", id)
            payloadJsonObject.put("newBinding", decision == DappSessionRegistry.Decision.NEW_BINDING)
            Logger.log("MessageService:: CLIENTS_CONNECTED for session $id")
            emitToWallet(EventType.CLIENTS_CONNECTED, payloadJsonObject.toString())
            trackEvent(Event.SDK_CONNECTION_ESTABLISHED, id)
            resumeQueuedJobs()
        } else {
            val messageJSON = JSONObject().apply {
                put("id", id)
                put("message", payloadJsonObject.toString())
            }.toString()

            if (client.keyExchange.keysExchanged()) {
                emitToWallet(EventType.MESSAGE, messageJSON)
            } else {
                Logger.log("MessageService:: Keys not exchanged, initiating key exchange and queueing request")
                queueJob { emitToWallet(EventType.MESSAGE, messageJSON) }
                initiateKeyExchange(client)
            }
        }
    }

    private fun deliverToDapp(sessionId: String, message: String) {
        val client = sessionRegistry.connectedOwnerUid(sessionId)?.let { clients[it] }
        if (client == null || !client.keyExchange.keysExchanged()) {
            Logger.log("MessageService:: no connected dapp for session $sessionId, dropping wallet message")
            return
        }
        sendToClient(client, MESSAGE, client.keyExchange.encrypt(message))
    }

    private fun sendToClient(client: DappClient, key: String, value: String) {
        val callback = client.callback ?: return
        val bundle = Bundle().apply { putString(key, value) }
        try {
            client.outbound.execute {
                try {
                    callback.onMessageReceived(bundle)
                } catch (e: Exception) {
                    Logger.error("MessageService:: failed to reach dapp uid=${client.uid}: ${e.message}")
                    workHandler.post { if (client.callback === callback) removeClient(client) }
                }
            }
        } catch (e: RejectedExecutionException) {
            // Keep the client so a stuck dapp keeps its single worker instead of getting a new one on reconnect.
            Logger.error("MessageService:: dapp uid=${client.uid} is not accepting messages, dropping message")
        }
    }

    private fun emitToWallet(eventType: EventType, data: String) {
        val walletConnected = isMetaMaskBoundServiceConnected || isMetaMaskReady
        if (!walletConnected || !CommunicationClient.emitToWallet(eventType.value, data)) {
            queueJob { emitToWallet(eventType, data) }
        }
    }

    private fun queueJob(job: () -> Unit) {
        Logger.log("MessageService:: Queue job")
        jobQueue.add(job)
    }

    private fun resumeQueuedJobs() {
        Logger.log("MessageService:: Resuming jobs")
        val jobs = jobQueue.toList()
        jobQueue.clear()
        jobs.forEach { it.invoke() }
    }

    private fun trackEvent(event: Event, id: String) {
        Analytics.trackEvent(event, mutableMapOf("id" to id))
    }

    private fun callerIdentity(uid: Int): String? {
        val packages = packageManager.getPackagesForUid(uid)?.sorted()
        if (packages.isNullOrEmpty()) {
            return null
        }
        return try {
            packages.joinToString(";") { "$it:${signingCertificateDigests(it)}" }
        } catch (e: PackageManager.NameNotFoundException) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun signingCertificateDigests(packageName: String): String {
        val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES)
                .signingInfo?.apkContentsSigners
        } else {
            packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES).signatures
        }
        val digest = MessageDigest.getInstance("SHA-256")
        return signatures.orEmpty()
            .map { signature -> digest.digest(signature.toByteArray()).joinToString("") { "%02x".format(it) } }
            .sorted()
            .joinToString(",")
    }
}
