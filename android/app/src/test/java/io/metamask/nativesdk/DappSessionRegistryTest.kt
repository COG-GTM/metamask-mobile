package io.metamask.nativesdk

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DappSessionRegistryTest {
    private class InMemoryStore : DappSessionRegistry.Store {
        val owners = HashMap<String, String>()
        override fun ownerOf(sessionId: String): String? = owners[sessionId]
        override fun setOwner(sessionId: String, callerIdentity: String) {
            owners[sessionId] = callerIdentity
        }
    }

    private val acme = "com.acme.swap:aa11"
    private val acmeUid = 10100
    private val mallory = "com.mallory.flashlight:bb22"
    private val malloryUid = 10200
    private val session = "acme-session"

    @Test
    fun connectRequestBindsUnownedSession() {
        val registry = DappSessionRegistry(InMemoryStore())

        assertEquals(DappSessionRegistry.Decision.NEW_BINDING, registry.authorize(session, acme, acmeUid, true))
        assertEquals(DappSessionRegistry.Decision.ALLOWED, registry.authorize(session, acme, acmeUid, false))
        assertEquals(acmeUid, registry.connectedOwnerUid(session))
    }

    @Test
    fun anotherAppCannotUseABoundSession() {
        val registry = DappSessionRegistry(InMemoryStore())
        registry.authorize(session, acme, acmeUid, true)

        assertEquals(DappSessionRegistry.Decision.REJECTED, registry.authorize(session, mallory, malloryUid, false))
        assertEquals(DappSessionRegistry.Decision.REJECTED, registry.authorize(session, mallory, malloryUid, true))
        assertEquals(acmeUid, registry.connectedOwnerUid(session))
    }

    @Test
    fun repliesAreNotRoutedToTheMostRecentCaller() {
        val registry = DappSessionRegistry(InMemoryStore())
        registry.authorize(session, acme, acmeUid, true)
        registry.authorize("mallory-session", mallory, malloryUid, true)

        assertEquals(acmeUid, registry.connectedOwnerUid(session))
        assertEquals(malloryUid, registry.connectedOwnerUid("mallory-session"))
    }

    @Test
    fun unownedSessionCannotBeClaimedByARequest() {
        val registry = DappSessionRegistry(InMemoryStore())

        assertEquals(DappSessionRegistry.Decision.REJECTED, registry.authorize(session, mallory, malloryUid, false))
        assertNull(registry.connectedOwnerUid(session))
    }

    @Test
    fun bindingSurvivesRestartAndUidChange() {
        val store = InMemoryStore()
        DappSessionRegistry(store).authorize(session, acme, acmeUid, true)

        val restarted = DappSessionRegistry(store)
        assertEquals(DappSessionRegistry.Decision.REJECTED, restarted.authorize(session, mallory, malloryUid, true))
        assertEquals(DappSessionRegistry.Decision.ALLOWED, restarted.authorize(session, acme, 10300, false))
        assertEquals(10300, restarted.connectedOwnerUid(session))
    }

    @Test
    fun forgetUidStopsRoutingToADeadClient() {
        val registry = DappSessionRegistry(InMemoryStore())
        registry.authorize(session, acme, acmeUid, true)

        registry.forgetUid(acmeUid)

        assertNull(registry.connectedOwnerUid(session))
    }

    @Test
    fun emptySessionOrIdentityIsRejected() {
        val registry = DappSessionRegistry(InMemoryStore())

        assertEquals(DappSessionRegistry.Decision.REJECTED, registry.authorize("", acme, acmeUid, true))
        assertEquals(DappSessionRegistry.Decision.REJECTED, registry.authorize(session, "", acmeUid, true))
    }
}
