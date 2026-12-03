import { AccountsController } from '@metamask/accounts-controller';
import { toChecksumHexAddress } from '@metamask/controller-utils';
import { KeyringController } from '@metamask/keyring-controller';
import { PermissionController } from '@metamask/permission-controller';
import { NavigationContainerRef } from '@react-navigation/native';
import { IWalletKit, WalletKit, WalletKitTypes } from '@reown/walletkit';
import { Core } from '@walletconnect/core';
import { SessionTypes } from '@walletconnect/types';
import { getSdkError } from '@walletconnect/utils';
import { Alert } from 'react-native';

import { strings } from '../../../locales/i18n';
import { updateWC2Metadata } from '../../../app/actions/sdk';
import { selectEvmChainId } from '../../selectors/networkController';
import { store } from '../../store';
import StorageWrapper from '../../store/storage-wrapper';
import Logger from '../../util/Logger';
import { prefixUrlWithProtocol } from '../../util/browser';
import { getPhishingTestResultAsync } from '../../util/phishingDetection';
import AppConstants from '../AppConstants';
import Engine from '../Engine';
import { getDefaultCaip25CaveatValue, getPermittedAccounts, updatePermittedChains } from '../Permissions';
import DevLogger from '../SDKConnect/utils/DevLogger';
import getAllUrlParams from '../SDKConnect/utils/getAllUrlParams.util';
import { wait, waitForKeychainUnlocked } from '../SDKConnect/utils/wait.util';
import extractApprovedAccounts from './extractApprovedAccounts';
import WalletConnect from './WalletConnect';
import {
  getHostname,
  getScopedPermissions,
  getUnverifiedWCPermissionOrigin,
  hideWCLoadingState,
  isUnverifiedWCPermissionOrigin,
  isWCOriginVerified,
  isWCVerifyRejected,
  parseWalletConnectUri,
  showWCLoadingState,
} from './wc-utils';

import { Caip25CaveatType, Caip25EndowmentPermissionName } from '@metamask/chain-agnostic-permission';
import WalletConnect2Session from './WalletConnect2Session';
import { CaipChainId } from '@metamask/utils';
const { PROJECT_ID } = AppConstants.WALLET_CONNECT;
export const isWC2Enabled =
  typeof PROJECT_ID === 'string' && PROJECT_ID?.length > 0;

export const ERROR_MESSAGES = {
  INVALID_CHAIN: 'Invalid chainId',
  MANUAL_DISCONNECT: 'Manual disconnect',
  USER_REJECT: 'User reject',
  AUTO_REMOVE: 'Automatic removal',
  INVALID_ID: 'Invalid Id',
  UNVERIFIED_ORIGIN: 'Origin rejected by WalletConnect Verify',
};

export class WC2Manager {
  private static instance: WC2Manager;
  private static _initialized = false;
  private navigation?: NavigationContainerRef;
  private web3Wallet: IWalletKit;
  private sessions: { [topic: string]: WalletConnect2Session };
  private deeplinkSessions: {
    [pairingTopic: string]: { redirectUrl?: string; origin: string };
  } = {};

  private constructor(
    web3Wallet: IWalletKit,
    deeplinkSessions: {
      [topic: string]: { redirectUrl?: string; origin: string };
    },
    navigation: NavigationContainerRef,
    sessions: { [topic: string]: WalletConnect2Session } = {},
    permissionOrigins: Record<string, string> | null = {},
  ) {
    this.web3Wallet = web3Wallet;
    this.deeplinkSessions = deeplinkSessions;
    this.navigation = navigation;
    this.sessions = sessions;

    DevLogger.log(`WC2Manager::constructor()`, navigation);

    web3Wallet.on('session_proposal', this.onSessionProposal.bind(this));
    web3Wallet.on('session_request', this.onSessionRequest.bind(this));
    web3Wallet.on(
      'session_delete',
      async (event: WalletKitTypes.SessionDelete) => {
        const session =
          this.getSession(event.topic) || this.sessions[event.topic]?.session;
        if (session && deeplinkSessions[session?.pairingTopic]) {
          delete deeplinkSessions[session.pairingTopic];
          try {
            await StorageWrapper.setItem(
              AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
              JSON.stringify(this.deeplinkSessions),
            );
          } catch (err) {
            DevLogger.log(`WC2::session_delete failed to save deeplinks`, err);
          }
        }
        // Remove session from local list
        this.revokeUnverifiedPermissions(event.topic);
        this.sessions[event.topic]?.removeListeners();
        delete this.sessions[event.topic];
        try {
          await WC2Manager.setStoredPermissionOrigin(event.topic);
        } catch (err) {
          DevLogger.log(
            `WC2::session_delete failed to clear permission origin`,
            err,
          );
        }
      },
    );

    const accountsController = (
      Engine.context as {
        AccountsController: AccountsController;
      }
    ).AccountsController;

    const selectedInternalAccountChecksummedAddress = toChecksumHexAddress(
      accountsController.getSelectedAccount().address,
    );

    // TODO: Misleading variable name, this is not the chain ID. This should be updated to use the chain ID.
    const chainId = selectEvmChainId(store.getState());
    DevLogger.log(
      `[WC2Manager::constructor chainId=${chainId} type=${typeof chainId}`,
      this.navigation,
    );
    const permissionController = (
      Engine.context as {
        // TODO: Replace 'any' with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        PermissionController: PermissionController<any, any>;
      }
    ).PermissionController;

    const activeSessions = this.getSessions();

    if (activeSessions) {
      activeSessions.forEach(async (session) => {
        const sessionKey = session.topic;
        try {
          // Reuse the permission subject recorded at approval so a revoked
          // unverified session never falls back to its claimed hostname.
          // Sessions approved before this was recorded used the hostname.
          const unverifiedOrigin = getUnverifiedWCPermissionOrigin(
            session.pairingTopic,
          );
          // If the records can't be read, fail closed to the synthetic subject.
          const permissionOrigin = !permissionOrigins
            ? unverifiedOrigin
            : permissionOrigins[sessionKey] ??
              (permissionController.hasPermissions(unverifiedOrigin)
                ? unverifiedOrigin
                : getHostname(session.peer.metadata.url));

          this.sessions[sessionKey] = new WalletConnect2Session({
            web3Wallet,
            channelId: sessionKey,
            navigation: this.navigation,
            deeplink:
              typeof deeplinkSessions[session.pairingTopic] !== 'undefined',
            session,
            permissionOrigin,
          });

          // Find approvedAccounts for current sessions
          DevLogger.log(
            `WC2::init getPermittedAccounts for ${sessionKey} origin=${permissionOrigin}`,
            JSON.stringify(permissionController.state, null, 2),
          );
          const accountPermission = permissionController.getPermission(
            permissionOrigin,
            'eth_accounts',
          );

          DevLogger.log(
            `WC2::init accountPermission`,
            JSON.stringify(accountPermission, null, 2),
          );

          let approvedAccounts =
            getPermittedAccounts(permissionOrigin) ?? [];

          DevLogger.log(
            `WC2::init approvedAccounts id ${accountPermission?.id}`,
            approvedAccounts,
          );

          if (approvedAccounts?.length === 0) {
            DevLogger.log(
              `WC2::init fallback to parsing accountPermission`,
              accountPermission,
            );
            // FIXME: Why getPermitted accounts doesn't work???
            approvedAccounts = extractApprovedAccounts(accountPermission);
            DevLogger.log(`WC2::init approvedAccounts`, approvedAccounts);
          }

          const nChainId = parseInt(chainId, 16);
          DevLogger.log(
            `WC2::init updateSession session=${sessionKey} chainId=${chainId} nChainId=${nChainId} selectedAddress=${selectedInternalAccountChecksummedAddress}`,
            approvedAccounts,
          );
          await this.sessions[sessionKey].updateSession({
            chainId: nChainId,
            accounts: approvedAccounts,
          });
        } catch (err) {
          console.warn(`WC2::init can't update session ${sessionKey}`);
        }
      });
    }
  }

  protected static async initCore(projectId: string | undefined) {
    try {
      if (typeof projectId === 'string' && projectId.length > 0) {
        return new Core({
          projectId,
          logger: 'fatal',
        });
      }
      throw new Error('WC2::init Init Missing projectId');
    } catch (err) {
      console.warn(`WC2::init Init failed due to ${err}`);
      throw err;
    }
  }

  public static async init({
    navigation,
    sessions = {},
  }: {
    navigation: NavigationContainerRef;
    sessions?: { [topic: string]: WalletConnect2Session };
  }) {
    if (!navigation) {
      console.warn(`WC2::init missing navigation --- SKIP INIT`);
      return;
    }

    if (this.instance || this._initialized) {
      DevLogger.log(`WC2::init already initialized`);
      // already initialized
      return this.instance;
    }
    // Keep at the beginning to prevent double instance from react strict double rendering
    this._initialized = true;

    await wait(1000); // add delay to let the keyringController to be initialized

    // Wait for keychain to be unlocked before initializing WalletConnect
    const keyringController = (
      Engine.context as { KeyringController: KeyringController }
    ).KeyringController;
    await waitForKeychainUnlocked({
      keyringController,
      context: 'WalletConnectV2::init',
    });
    const currentRouteName = navigation.getCurrentRoute()?.name;

    const chainId = parseInt(selectEvmChainId(store.getState()), 16);

    DevLogger.log(
      `WalletConnectV2::init() chainId=${chainId} currentRouteName=${currentRouteName}`,
    );

    const core = await WC2Manager.initCore(PROJECT_ID);

    let web3Wallet;
    // Extract chainId from controller
    const options: WalletKitTypes.Options = {
      core,
      metadata: AppConstants.WALLET_CONNECT.METADATA,
    };

    try {
      web3Wallet = await WalletKit.init(options);
    } catch (err) {
      DevLogger.log(`WC2::init() failed to init -- Try again`, err);
      // TODO Sometime needs to init twice --- not sure why...
      web3Wallet = await WalletKit.init(options);
    }

    let deeplinkSessions = {};
    try {
      const unparsedDeeplinkSessions = await StorageWrapper.getItem(
        AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
      );

      if (unparsedDeeplinkSessions) {
        deeplinkSessions = JSON.parse(unparsedDeeplinkSessions);
      }
    } catch (err) {
      console.warn(`WC2@init() Failed to parse storage values`);
    }

    const permissionOrigins = await WC2Manager.getStoredPermissionOrigins();

    try {
      // Add delay before returning instance
      await wait(1000);
      this.instance = new WC2Manager(
        web3Wallet,
        deeplinkSessions,
        navigation,
        sessions,
        permissionOrigins,
      );
    } catch (error) {
      Logger.error(error as Error, `WC2@init() failed to create instance`);
    }

    return this.instance;
  }

  public static async getInstance(): Promise<WC2Manager> {
    let waitCount = 1;
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        if (this.instance) {
          if (waitCount % 10 === 0) {
            DevLogger.log(
              `WalletConnectV2::getInstance() slow waitCount=${waitCount}`,
            );
          }
          clearInterval(interval);
          resolve(this.instance);
        }
        waitCount += 1;
      }, 100);
    });
  }

  public getSessions(): SessionTypes.Struct[] {
    return Object.values(this.web3Wallet.getActiveSessions() || {});
  }

  public getSession(topic: string): SessionTypes.Struct | undefined {
    return this.getSessions().find((session) => session.topic === topic);
  }

  public async removeSession(session: SessionTypes.Struct) {
    try {
      // Use disconnectSession directly
      await this.web3Wallet.disconnectSession({
        topic: session.topic,
        reason: getSdkError('USER_DISCONNECTED'),
      });

      // Remove session from local list
      this.revokeUnverifiedPermissions(session.topic);
      this.sessions[session.topic]?.removeListeners();
      delete this.sessions[session.topic];
      await WC2Manager.setStoredPermissionOrigin(session.topic);

      // Remove associated permissions
      const permissionsController = (
        Engine.context as {
          // TODO: Replace 'any' with type
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          PermissionController: PermissionController<any, any>;
        }
      ).PermissionController;
      DevLogger.log(
        `WC2::removeSession revokeAllPermissions for ${session.topic}`,
        permissionsController.state,
      );
      permissionsController.revokeAllPermissions(session.topic);
    } catch (err) {
      DevLogger.log(`WC2::removeSession error while disconnecting`, err);
    }
  }

  /** Permission subject of each live session, keyed by session topic. */
  private getSessionPermissionOrigins(): Record<string, string> {
    return Object.fromEntries(
      Object.entries(this.sessions).map(([topic, session]) => [
        topic,
        session.getPermissionOrigin(),
      ]),
    );
  }

  /**
   * Revokes the synthetic permission grant of an unverified session. The grant is
   * kept while another session on the same pairing still uses it.
   *
   * @param topic - WalletConnect session topic.
   */
  private revokeUnverifiedPermissions(topic: string) {
    const permissionOrigin = this.sessions[topic]?.getPermissionOrigin();
    if (permissionOrigin) {
      this.revokeUnusedUnverifiedGrant(permissionOrigin, topic);
    }
  }

  /**
   * Revokes a synthetic grant unless a live session other than `exceptTopic`
   * still uses it (sessions on the same pairing share the grant).
   *
   * @param permissionOrigin - Permission subject to revoke.
   * @param exceptTopic - Session topic to ignore when checking for other users.
   */
  private revokeUnusedUnverifiedGrant(
    permissionOrigin: string,
    exceptTopic?: string,
  ) {
    if (!isUnverifiedWCPermissionOrigin(permissionOrigin)) {
      return;
    }
    const isShared = Object.entries(this.sessions).some(
      ([otherTopic, other]) =>
        otherTopic !== exceptTopic &&
        other.getPermissionOrigin() === permissionOrigin,
    );
    if (isShared) return;
    const permissionsController = (
      Engine.context as {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        PermissionController: PermissionController<any, any>;
      }
    ).PermissionController;
    try {
      if (permissionsController.hasPermissions(permissionOrigin)) {
        permissionsController.revokeAllPermissions(permissionOrigin);
      }
    } catch (err) {
      DevLogger.log(`WC2::revokeUnverifiedPermissions failed`, err);
    }
  }

  public async removeAll() {
    this.deeplinkSessions = {};
    const actives = this.web3Wallet.getActiveSessions() || {};
    Object.values(actives).forEach(async (session) => {
      this.web3Wallet
        .disconnectSession({
          topic: session.topic,
          reason: { code: 1, message: ERROR_MESSAGES.MANUAL_DISCONNECT },
        })
        .catch((err) => {
          console.warn(`Can't remove active session ${session.topic}`, err);
        });
    });

    // Clear local sessions
    Object.keys(this.sessions).forEach((topic) => {
      this.revokeUnverifiedPermissions(topic);
      delete this.sessions[topic];
    });
    this.sessions = {};

    await StorageWrapper.setItem(
      AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
      JSON.stringify(this.deeplinkSessions),
    );
    await StorageWrapper.setItem(
      AppConstants.WALLET_CONNECT.PERMISSION_ORIGINS,
      JSON.stringify({}),
    );
  }

  private static permissionOriginWrites: Promise<void> = Promise.resolve();

  /**
   * Runs the phishing scan on a dApp's self-reported url. Unverified sessions
   * reach the connect screen under a synthetic origin, so its own scan never
   * sees the claimed url.
   *
   * @param url - Self-reported dApp url.
   * @returns True when the url is flagged as unsafe.
   */
  private static async isPhishingUrl(url: string): Promise<boolean> {
    if (!url) return false;
    try {
      // Scan the claimed hostname over https, as the connect screen does for
      // verified dApps; the scanner ignores non-web and unusual schemes.
      const hostname = getHostname(url);
      if (!hostname) return false;
      const { result } = await getPhishingTestResultAsync(
        prefixUrlWithProtocol(hostname),
      );
      return result;
    } catch (err) {
      DevLogger.log(`WC2::isPhishingUrl scan failed for ${url}`, err);
      return false;
    }
  }

  /**
   * Reads the persisted map of session topic to permission subject.
   * Returns an empty map when nothing is stored or the value is unreadable.
   */
  private static async getStoredPermissionOrigins(): Promise<Record<
    string,
    string
  > | null> {
    try {
      const stored = await StorageWrapper.getItem(
        AppConstants.WALLET_CONNECT.PERMISSION_ORIGINS,
      );
      return stored ? JSON.parse(stored) : {};
    } catch (err) {
      DevLogger.log(`WC2::getStoredPermissionOrigins failed to parse`, err);
      return null;
    }
  }

  /**
   * Records a session's permission subject, or clears it when
   * `permissionOrigin` is omitted.
   *
   * @param topic - WalletConnect session topic.
   * @param permissionOrigin - Permission subject the session was approved under.
   */
  private static setStoredPermissionOrigin(
    topic: string,
    permissionOrigin?: string,
  ): Promise<void> {
    // Serialize read-modify-write updates so concurrent calls can't drop entries.
    const write = WC2Manager.permissionOriginWrites.then(async () => {
      // Rebuild an unreadable map from the live sessions, which were restored
      // fail-closed, so one corrupt record can't block every later write.
      const stored = await WC2Manager.getStoredPermissionOrigins();
      const origins =
        stored ?? WC2Manager.instance?.getSessionPermissionOrigins();
      if (!origins) {
        throw new Error('WalletConnect permission origins are unreadable');
      }
      if (permissionOrigin) {
        origins[topic] = permissionOrigin;
      } else if (topic in origins) {
        delete origins[topic];
      } else if (stored) {
        return;
      }
      await StorageWrapper.setItem(
        AppConstants.WALLET_CONNECT.PERMISSION_ORIGINS,
        JSON.stringify(origins),
      );
    });
    WC2Manager.permissionOriginWrites = write.catch(() => undefined);
    return write;
  }

  public async removePendings() {
    const pending = this.web3Wallet.getPendingSessionProposals() || {};
    Object.values(pending).forEach(async (session) => {
      this.web3Wallet
        .rejectSession({
          id: session.id,
          reason: { code: 1, message: ERROR_MESSAGES.AUTO_REMOVE },
        })
        .catch((err) => {
          console.warn(`Can't remove pending session ${session.id}`, err);
        });
    });

    const requests = this.web3Wallet.getPendingSessionRequests() || [];
    requests.forEach(async (request) => {
      try {
        await this.web3Wallet.respondSessionRequest({
          topic: request.topic,
          response: {
            id: request.id,
            jsonrpc: '2.0',
            error: { code: 1, message: ERROR_MESSAGES.INVALID_ID },
          },
        });
      } catch (err) {
        console.warn(`Can't remove request ${request.id}`, err);
      }
    });
  }

  async onSessionProposal(proposal: WalletKitTypes.SessionProposal) {
    //  Open session proposal modal for confirmation / rejection
    const { id, params } = proposal;

    const pairingTopic = proposal.params.pairingTopic;
    DevLogger.log(
      `WC2::session_proposal id=${id} pairingTopic=${pairingTopic}`,
      params,
    );

    const permissionsController = (
      Engine.context as {
        // TODO: Replace 'any' with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        PermissionController: PermissionController<any, any>;
      }
    ).PermissionController;

    const { proposer } = params;
    const { metadata } = proposer;
    const url = metadata.url ?? '';
    const name = metadata.description ?? '';
    const icons = metadata.icons;
    const icon = icons?.[0] ?? '';
    const { verifyContext } = proposal;

    // Only trust the self-reported dApp url when WalletConnect Verify confirmed it.
    // Otherwise key permissions by a WalletConnect-specific subject so the dApp
    // cannot impersonate, or share permissions with, the website it claims to be.
    const isVerified = isWCOriginVerified({ verifyContext, url });

    const isBlocked =
      isWCVerifyRejected(verifyContext) ||
      (!isVerified && (await WC2Manager.isPhishingUrl(url)));

    hideWCLoadingState({ navigation: this.navigation });

    if (isBlocked) {
      DevLogger.log(
        `WC2::session_proposal rejected by WalletConnect Verify or phishing detection url=${url}`,
        verifyContext?.verified,
      );
      try {
        await this.web3Wallet.rejectSession({
          id: proposal.id,
          reason: getSdkError('USER_REJECTED'),
        });
      } catch (err) {
        console.warn(`WC2::session_proposal can't reject session ${id}`, err);
      }
      Alert.alert(
        strings('walletconnect_sessions.connection_blocked_title'),
        strings('walletconnect_sessions.connection_blocked_desc'),
      );
      return;
    }

    const hostname = isVerified
      ? getHostname(url)
      : getUnverifiedWCPermissionOrigin(pairingTopic);
    const origin = isVerified ? url : `https://${hostname}`;

    DevLogger.log(
      `WC2::session_proposal metadata url=${url} verified=${isVerified} permission origin=${hostname}`,
    );

    // Save Connection info to redux store to be retrieved in ui.
    store.dispatch(updateWC2Metadata({ url, name, icon, id: `${id}` }));

    // Get the current chain ID to include in permissions
    const walletChainIdHex = selectEvmChainId(store.getState());
    const walletChainIdDecimal = parseInt(walletChainIdHex, 16);

    try {
      // Create a modified CAIP-25 caveat value that includes the current chain
      const caveatValue = getDefaultCaip25CaveatValue();

      // Important: Use hostname as the origin for permission request to ensure consistency
      DevLogger.log(`WC2::session_proposal requestPermissions for hostname`, {
        hostname,
        caveatValue,
      });

      // Request permissions via the permissions controller
      await permissionsController.requestPermissions(
        { origin: hostname },
        {
          [Caip25EndowmentPermissionName]: {
            caveats: [
              {
                type: Caip25CaveatType,
                value: caveatValue,
              },
            ],
          },
        },
      );

      // Add a small delay to ensure permission is fully recorded
      await new Promise(resolve => setTimeout(resolve, 500));

      // Explicitly add the current chain to permissions
      try {
        const hexChainId = `0x${walletChainIdDecimal.toString(16)}` as `0x${string}`;
        DevLogger.log(`WC2::session_proposal ensuring chain ${hexChainId} is permitted for ${hostname}`);

        updatePermittedChains(hostname, [hexChainId]);
        DevLogger.log(`WC2::session_proposal chain permission added successfully`);
      } catch (err) {
        DevLogger.log(`WC2::session_proposal error adding chain permission`, err);
      }
    } catch (err) {
      DevLogger.log(`WC2::session_proposal requestPermissions error`, {
        err,
      });
      await this.web3Wallet.rejectSession({
        id: proposal.id,
        reason: getSdkError('USER_REJECTED_METHODS'),
      });
      return;
    }

    try {
      // Use the hostname for consistent permissions
      const approvedAccounts = getPermittedAccounts(hostname);

      DevLogger.log(`WC2::session_proposal getScopedPermissions`, {
        hostname,
        approvedAccounts,
        walletChainIdHex,
        walletChainIdDecimal,
      });

      // Use getScopedPermissions to get properly formatted namespaces
      const namespaces = await getScopedPermissions({ origin });

      DevLogger.log(`WC2::session_proposal namespaces`, namespaces);

      const activeSession = await this.web3Wallet.approveSession({
        id: proposal.id,
        namespaces,
      });

      const deeplink = !!this.deeplinkSessions[activeSession.pairingTopic];
      const session = new WalletConnect2Session({
        session: activeSession,
        channelId: `${proposal.id}`,
        deeplink,
        web3Wallet: this.web3Wallet,
        navigation: this.navigation,
        permissionOrigin: hostname,
      });

      this.sessions[activeSession.topic] = session;

      try {
        await WC2Manager.setStoredPermissionOrigin(
          activeSession.topic,
          hostname,
        );
      } catch (err) {
        DevLogger.log(
          `WC2::session_proposal failed to store permission origin`,
          err,
        );
        // Without the record a restart would restore this unverified session
        // under its claimed hostname, so end it now instead.
        if (!isVerified) {
          this.revokeUnverifiedPermissions(activeSession.topic);
          session.removeListeners();
          delete this.sessions[activeSession.topic];
          await this.web3Wallet
            .disconnectSession({
              topic: activeSession.topic,
              reason: getSdkError('USER_DISCONNECTED'),
            })
            .catch((disconnectErr) =>
              DevLogger.log(
                `WC2::session_proposal failed to disconnect session`,
                disconnectErr,
              ),
            );
          return;
        }
      }

      DevLogger.log(`WC2::session_proposal updateSession`, {
        chainId: walletChainIdDecimal,
        accounts: approvedAccounts,
      });

      // Immediately notify dapp of wallet's active chain
      await session.updateSession({
        chainId: walletChainIdDecimal,
        accounts: approvedAccounts,
      });

      // Check if the chain is in the approved chains list before emitting event
      const caipChainId = `eip155:${walletChainIdDecimal}` as CaipChainId;
      const approvedChains = namespaces?.eip155?.chains || [];

      DevLogger.log(`WC2::session_proposal emitSessionEvent`, {
        topic: activeSession.topic,
        event: {
          name: 'chainChanged',
          data: walletChainIdHex,
        },
        chainId: caipChainId,
        approvedChains,
      });

      await this.web3Wallet.emitSessionEvent({
        topic: activeSession.topic,
        event: {
          name: 'chainChanged',
          data: walletChainIdHex,
        },
        chainId: caipChainId,
      });

      if (deeplink) {
        session.redirect('onSessionProposal');
      }
    } catch (err) {
      console.error(`invalid wallet status`, err);
      if (!isVerified) {
        // WalletKit may have saved the session before failing. Without a
        // record it would restore under its claimed hostname, so end it.
        const actives = this.web3Wallet.getActiveSessions() || {};
        Object.values(actives)
          .filter(
            (active) =>
              active.pairingTopic === pairingTopic && !this.sessions[active.topic],
          )
          .forEach((active) =>
            this.web3Wallet
              .disconnectSession({
                topic: active.topic,
                reason: getSdkError('USER_DISCONNECTED'),
              })
              .catch((disconnectErr) =>
                DevLogger.log(
                  `WC2::session_proposal failed to disconnect session`,
                  disconnectErr,
                ),
              ),
          );
        this.revokeUnusedUnverifiedGrant(hostname);
      }
    } finally {
      store.dispatch(
        updateWC2Metadata({
          url: '',
          name: '',
          icon: '',
          id: '',
        }),
      );
    }
  }

  private async onSessionRequest(requestEvent: WalletKitTypes.SessionRequest) {
    const keyringController = (
      Engine.context as { KeyringController: KeyringController }
    ).KeyringController;
    await waitForKeychainUnlocked({
      keyringController,
      context: 'WalletConnectV2::onSessionRequest',
    });

    try {
      const session = this.sessions[requestEvent.topic];

      if (!session) {
        console.warn(`WC2 invalid session topic ${requestEvent.topic}`);
        await this.web3Wallet.respondSessionRequest({
          topic: requestEvent.topic,
          response: {
            id: requestEvent.id,
            jsonrpc: '2.0',
            error: { code: 1, message: ERROR_MESSAGES.INVALID_ID },
          },
        });

        return;
      }

      await session.handleRequest(requestEvent);
    } catch (err) {
      console.error(
        `WC2::onSessionRequest() Error while handling request`,
        err,
      );
    }
  }

  public isWalletConnect(origin: string) {
    const sessions = this.getSessions();
    return sessions.some((session) => session.peer.metadata.url === origin);
  }

  public async connect({
    wcUri,
    redirectUrl,
    origin,
  }: {
    wcUri: string;
    redirectUrl?: string;
    origin: string; // deeplink or qrcode
  }) {
    try {
      Logger.log(
        `WC2Manager::connect ${wcUri} origin=${origin} redirectUrl=${redirectUrl} navigation=${this.navigation !== undefined
        }`,
      );
      const params = parseWalletConnectUri(wcUri);
      const isDeepLink = origin === AppConstants.DEEPLINKS.ORIGIN_DEEPLINK;

      const rawParams = getAllUrlParams(wcUri);
      // First check if the url continas sessionTopic, meaning it is only here from an existing connection (so we don't need to create pairing)
      if (rawParams.sessionTopic) {
        const { sessionTopic } = rawParams;
        const session = this.sessions[sessionTopic];
        if (session) {
          session.setDeeplink(true);

          if (!session.isHandlingRequest()) {
            showWCLoadingState({ navigation: this.navigation });
          }
          return;
        }

        // If the session is not found, we need to create a new session
        // but this should never happen?
        console.warn(
          `WC2Manager::connect session not found for sessionTopic=${sessionTopic}`,
        );
      }

      if (params.version === 1) {
        await WalletConnect.newSession(wcUri, redirectUrl, false, origin);
      } else if (params.version === 2) {
        // check if already connected
        const activeSession = this.getSessions().find(
          (session) =>
            session.topic === params.topic ||
            session.pairingTopic === params.topic,
        );
        if (activeSession) {
          this.sessions[activeSession.topic]?.setDeeplink(isDeepLink);
          return;
        }

        // cleanup uri before pairing.
        const cleanUri = wcUri.startsWith('wc://')
          ? wcUri.replace('wc://', 'wc:')
          : wcUri;
        showWCLoadingState({ navigation: this.navigation });

        const paired = await this.web3Wallet.core.pairing.pair({
          uri: cleanUri,
        });
        if (isDeepLink) {
          DevLogger.log(
            `WC2::connect deeplink paired=${paired.topic} show loading modal`,
          );
          this.deeplinkSessions[paired.topic] = {
            redirectUrl,
            origin,
          };
          // keep list of deeplinked origin
          await StorageWrapper.setItem(
            AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
            JSON.stringify(this.deeplinkSessions),
          );
        }
      } else {
        console.warn(`Invalid wallet connect uri`, wcUri);
      }
    } catch (err) {
      console.error(`Failed to connect uri=${wcUri}`, err);
    }
  }
}

export default WC2Manager;
