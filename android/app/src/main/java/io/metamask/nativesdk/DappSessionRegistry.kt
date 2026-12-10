package io.metamask.nativesdk

/**
 * Binds each SDK session id to the identity (packages + signing certificates) of the app
 * that opened it, so no other app can send requests under that session or receive its replies.
 */
class DappSessionRegistry(private val store: Store) {
    interface Store {
        fun ownerOf(sessionId: String): String?
        fun setOwner(sessionId: String, callerIdentity: String)
    }

    enum class Decision { ALLOWED, NEW_BINDING, REJECTED }

    private val connectedOwnerUid = HashMap<String, Int>()

    /**
     * An unbound session can only be claimed by a connect request (one carrying originatorInfo),
     * so the wallet asks the user to approve the new owner.
     */
    @Synchronized
    fun authorize(sessionId: String, callerIdentity: String, callerUid: Int, isConnectRequest: Boolean): Decision {
        if (sessionId.isEmpty() || callerIdentity.isEmpty()) {
            return Decision.REJECTED
        }

        val decision = when (store.ownerOf(sessionId)) {
            callerIdentity -> Decision.ALLOWED
            null -> if (isConnectRequest) Decision.NEW_BINDING else Decision.REJECTED
            else -> Decision.REJECTED
        }

        if (decision == Decision.NEW_BINDING) {
            store.setOwner(sessionId, callerIdentity)
        }
        if (decision != Decision.REJECTED) {
            connectedOwnerUid[sessionId] = callerUid
        }
        return decision
    }

    @Synchronized
    fun connectedOwnerUid(sessionId: String): Int? = connectedOwnerUid[sessionId]

    @Synchronized
    fun forgetUid(uid: Int) {
        connectedOwnerUid.values.removeAll { it == uid }
    }
}
