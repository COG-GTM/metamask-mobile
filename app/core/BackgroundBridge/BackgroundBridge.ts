/* eslint-disable import/no-commonjs, @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */
// eslint-disable-next-line @typescript-eslint/no-shadow
import URL from 'url-parse';
import {
  createSelectedNetworkMiddleware,
  METAMASK_DOMAIN,
  SelectedNetworkControllerMessenger,
} from '@metamask/selected-network-controller';
import EthQuery from '@metamask/eth-query';
import { JsonRpcEngine, JsonRpcMiddleware } from '@metamask/json-rpc-engine';
import MobilePortStream from '../MobilePortStream';
import { setupMultiplex } from '../../util/streams';
import {
  createOriginMiddleware,
  createLoggerMiddleware,
} from '../../util/middlewares';
import Engine from '../Engine';
import { createSanitizationMiddleware } from '../SanitizationMiddleware';
import Logger from '../../util/Logger';
import AppConstants from '../AppConstants';
import RemotePort from './RemotePort';
import WalletConnectPort from './WalletConnectPort';
import Port from './Port';
import { store } from '../../store';
///: BEGIN:ONLY_INCLUDE_IF(preinstalled-snaps,external-snaps)
import { rpcErrors } from '@metamask/rpc-errors';
import snapMethodMiddlewareBuilder from '../Snaps/SnapsMethodMiddleware';
import { SubjectType } from '@metamask/permission-controller';
///: END:ONLY_INCLUDE_IF

import { createEngineStream } from '@metamask/json-rpc-middleware-stream';
const createFilterMiddleware = require('@metamask/eth-json-rpc-filters');
const createSubscriptionManager = require('@metamask/eth-json-rpc-filters/subscriptionManager');
import { providerAsMiddleware } from '@metamask/eth-json-rpc-middleware';
const pump = require('pump');
// eslint-disable-next-line import/no-nodejs-modules
const EventEmitter = require('events').EventEmitter;
const { NOTIFICATION_NAMES } = AppConstants;
import DevLogger from '../SDKConnect/utils/DevLogger';
import { getPermittedAccounts } from '../Permissions';
import { NetworkStatus } from '@metamask/network-controller';
import { NETWORK_ID_LOADING } from '../redux/slices/inpageProvider';
import createUnsupportedMethodMiddleware from '../RPCMethods/createUnsupportedMethodMiddleware';
import createEthAccountsMethodMiddleware from '../RPCMethods/createEthAccountsMethodMiddleware';
import createTracingMiddleware from '../createTracingMiddleware';
import { createEip1193MethodMiddleware } from '../RPCMethods/createEip1193MethodMiddleware';
import { getCaip25PermissionFromLegacyPermissions } from '../../util/permissions';
import type { Hex, Json, JsonRpcParams } from '@metamask/utils';
// eslint-disable-next-line import/no-nodejs-modules
import type { Duplex } from 'stream';

interface ProviderNetworkState {
  chainId: Hex;
  networkVersion: string;
}

interface BackgroundBridgeState {
  isInitialized: boolean;
  isUnlocked: boolean;
  network: string;
  selectedAddress: string | undefined;
}

interface GetRpcMethodMiddlewareArgs {
  hostname: string;
  getProviderState(origin?: string): Promise<unknown>;
}

type GetRpcMethodMiddleware = (
  args: GetRpcMethodMiddlewareArgs,
) => JsonRpcMiddleware<JsonRpcParams, Json>;

export interface BackgroundBridgeOptions {
  webview?: { current: unknown } | null;
  url: string;
  // Method syntax so callers can pass middleware factories with richer parameter types.
  getRpcMethodMiddleware(
    args: GetRpcMethodMiddlewareArgs,
  ): JsonRpcMiddleware<JsonRpcParams, Json>;
  isMainFrame: boolean;
  isRemoteConn?: boolean;
  sendMessage?: (message: unknown) => unknown;
  isWalletConnect?: boolean;
  wcRequestActions?: ConstructorParameters<typeof WalletConnectPort>[0];
  getApprovedHosts?: (host: string) => unknown;
  remoteConnHost?: string;
  isMMSDK?: boolean;
  channelId?: string;
  // Passed by some callers but not read by BackgroundBridge.
  wcWalletConnector?: unknown;
}

const legacyNetworkId = (): string => {
  const { networksMetadata, selectedNetworkClientId } =
    store.getState().engine.backgroundState.NetworkController;

  const { networkId } = store.getState().inpageProvider;

  return networksMetadata?.[selectedNetworkClientId].status !==
    NetworkStatus.Available
    ? NETWORK_ID_LOADING
    : networkId;
};

export class BackgroundBridge extends EventEmitter {
  url: string;
  hostname: string;
  remoteConnHost?: string;
  isMainFrame: boolean;
  isWalletConnect?: boolean;
  isMMSDK?: boolean;
  isRemoteConn?: boolean;
  _webviewRef: unknown;
  disconnected: boolean;
  getApprovedHosts?: (host: string) => unknown;
  channelId?: string;
  deprecatedNetworkVersions: Record<string, string | null>;
  createMiddleware: GetRpcMethodMiddleware;
  port: RemotePort | WalletConnectPort | Port;
  engine: JsonRpcEngine | null;
  lastChainIdSent: Hex;
  networkVersionSent: string;
  addressSent?: string;
  controllerUnsubscribers: (() => void)[];

  constructor({
    webview,
    url,
    getRpcMethodMiddleware,
    isMainFrame,
    isRemoteConn,
    sendMessage,
    isWalletConnect,
    wcRequestActions,
    getApprovedHosts,
    remoteConnHost,
    isMMSDK,
    channelId,
  }: BackgroundBridgeOptions) {
    super();
    this.url = url;
    // TODO - When WalletConnect and MMSDK uses the Permission System, URL does not apply in all conditions anymore since hosts may not originate from web. This will need to change!
    this.hostname = new URL(url).hostname;
    this.remoteConnHost = remoteConnHost;
    this.isMainFrame = isMainFrame;
    this.isWalletConnect = isWalletConnect;
    this.isMMSDK = isMMSDK;
    this.isRemoteConn = isRemoteConn;
    // eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- kept from the JS source to preserve behavior
    this._webviewRef = webview && webview.current;
    this.disconnected = false;
    this.getApprovedHosts = getApprovedHosts;
    this.channelId = channelId;
    this.deprecatedNetworkVersions = {};

    this.createMiddleware = getRpcMethodMiddleware;

    this.port = isRemoteConn
      ? new RemotePort(sendMessage as () => void)
      : this.isWalletConnect
      ? new WalletConnectPort(wcRequestActions)
      : new Port(this._webviewRef, isMainFrame);

    this.engine = null;

    const networkClientId = Engine.controllerMessenger.call(
      'SelectedNetworkController:getNetworkClientIdForDomain',
      this.hostname,
    );

    const networkClient = Engine.controllerMessenger.call(
      'NetworkController:getNetworkClientById',
      networkClientId,
    );

    this.lastChainIdSent = networkClient.configuration.chainId;

    this.networkVersionSent = parseInt(
      networkClient.configuration.chainId,
      16,
    ).toString();

    // This will only be used for WalletConnect for now
    this.addressSent =
      Engine.context.AccountsController.getSelectedAccount().address.toLowerCase();

    const portStream = new MobilePortStream(
      this.port as unknown as ConstructorParameters<typeof MobilePortStream>[0],
      url,
    );
    // setup multiplexing
    const mux = setupMultiplex(portStream as unknown as Duplex);
    // connect features
    this.setupProviderConnection(
      mux.createStream(
        isWalletConnect ? 'walletconnect-provider' : 'metamask-provider',
      ),
    );

    this.controllerUnsubscribers = [];
    const messenger = Engine.controllerMessenger;

    messenger.subscribe(
      AppConstants.NETWORK_STATE_CHANGE_EVENT,
      this.sendStateUpdate,
    );
    this.controllerUnsubscribers.push(() =>
      messenger.unsubscribe(
        AppConstants.NETWORK_STATE_CHANGE_EVENT,
        this.sendStateUpdate,
      ),
    );

    messenger.subscribe(
      'PreferencesController:stateChange',
      this.sendStateUpdate,
    );
    this.controllerUnsubscribers.push(() =>
      messenger.unsubscribe(
        'PreferencesController:stateChange',
        this.sendStateUpdate,
      ),
    );

    messenger.subscribe(
      'SelectedNetworkController:stateChange',
      this.sendStateUpdate,
    );
    this.controllerUnsubscribers.push(() =>
      messenger.unsubscribe(
        'SelectedNetworkController:stateChange',
        this.sendStateUpdate,
      ),
    );

    const onLock = this.onLock.bind(this);
    messenger.subscribe('KeyringController:lock', onLock);
    this.controllerUnsubscribers.push(() =>
      messenger.unsubscribe('KeyringController:lock', onLock),
    );

    const onUnlock = this.onUnlock.bind(this);
    messenger.subscribe('KeyringController:unlock', onUnlock);
    this.controllerUnsubscribers.push(() =>
      messenger.unsubscribe('KeyringController:unlock', onUnlock),
    );

    try {
      const pc = Engine.context.PermissionController;
      const permissionEvent = `${pc.name}:stateChange` as const;
      const onPermissionStateChange = (subjectWithPermission: unknown) => {
        DevLogger.log(
          `PermissionController:stateChange event`,
          subjectWithPermission,
        );
        // Inform dapp about updated permissions
        const selectedAddress = this.getState().selectedAddress;
        this.notifySelectedAddressChanged(selectedAddress);
      };
      messenger.subscribe(
        permissionEvent,
        onPermissionStateChange,
        (state) => state.subjects[this.channelId as string],
      );
      this.controllerUnsubscribers.push(() =>
        messenger.unsubscribe(permissionEvent, onPermissionStateChange),
      );
    } catch (err) {
      DevLogger.log(`Error in BackgroundBridge: ${err}`);
    }

    this.on('update', () => this.onStateUpdate());

    if (this.isRemoteConn) {
      const memState = this.getState();
      const selectedAddress = memState.selectedAddress;
      this.notifyChainChanged();
      this.notifySelectedAddressChanged(selectedAddress);
    }
  }

  onUnlock() {
    // TODO UNSUBSCRIBE EVENT INSTEAD
    if (this.disconnected) return;

    if (this.isRemoteConn) {
      // Not sending the lock event in case of a remote connection as this is handled correctly already by the SDK
      // In case we want to send, use  new structure
      /*const memState = this.getState();
      const selectedAddress = memState.selectedAddress;

      this.sendNotification({
        method: NOTIFICATION_NAMES.unlockStateChanged,
        params: {
          isUnlocked: true,
          accounts: [selectedAddress],
        },
      });*/
      return;
    }

    this.sendNotification({
      method: NOTIFICATION_NAMES.unlockStateChanged,
      params: true,
    });
  }

  onLock() {
    // TODO UNSUBSCRIBE EVENT INSTEAD
    if (this.disconnected) return;

    if (this.isRemoteConn) {
      // Not sending the lock event in case of a remote connection as this is handled correctly already by the SDK
      // In case we want to send, use  new structure
      /*this.sendNotification({
        method: NOTIFICATION_NAMES.unlockStateChanged,
        params: {
          isUnlocked: false,
        },
      });*/
      return;
    }

    this.sendNotification({
      method: NOTIFICATION_NAMES.unlockStateChanged,
      params: false,
    });
  }

  async getProviderNetworkState(
    origin: string = METAMASK_DOMAIN,
  ): Promise<ProviderNetworkState> {
    const networkClientId = Engine.controllerMessenger.call(
      'SelectedNetworkController:getNetworkClientIdForDomain',
      origin,
    );

    const networkClient = Engine.controllerMessenger.call(
      'NetworkController:getNetworkClientById',
      networkClientId,
    );

    const { chainId } = networkClient.configuration;

    let networkVersion = this.deprecatedNetworkVersions[networkClientId];
    if (!networkVersion) {
      const ethQuery = new EthQuery(networkClient.provider);
      networkVersion = await new Promise<string | null>((resolve) => {
        ethQuery.sendAsync({ method: 'net_version' }, (error, result) => {
          if (error) {
            console.error(error);
            resolve(null);
          } else {
            resolve(result as string);
          }
        });
      });
      this.deprecatedNetworkVersions[networkClientId] = networkVersion;
    }

    return {
      chainId,
      networkVersion: networkVersion ?? 'loading',
    };
  }

  async notifyChainChanged(params?: ProviderNetworkState) {
    DevLogger.log(`notifyChainChanged: `, params);
    this.sendNotification({
      method: NOTIFICATION_NAMES.chainChanged,
      params: params ?? (await this.getProviderNetworkState(this.hostname)),
    });
  }

  async notifySelectedAddressChanged(selectedAddress?: string) {
    try {
      let approvedAccounts: string[] = [];
      DevLogger.log(
        `notifySelectedAddressChanged: ${selectedAddress} channelId=${this.channelId} wc=${this.isWalletConnect} url=${this.url}`,
      );
      if (this.isWalletConnect) {
        approvedAccounts = getPermittedAccounts(this.url);
      } else {
        approvedAccounts = getPermittedAccounts(
          this.channelId ?? this.hostname,
        );
      }
      // Check if selectedAddress is approved
      // A missing address throws here and is logged by the catch below.
      const found = approvedAccounts
        .map((addr) => addr.toLowerCase())
        .includes((selectedAddress as string).toLowerCase());

      if (found) {
        // Set selectedAddress as first value in array
        approvedAccounts = [
          selectedAddress as string,
          ...approvedAccounts.filter(
            (addr) =>
              addr.toLowerCase() !== (selectedAddress as string).toLowerCase(),
          ),
        ];

        DevLogger.log(
          `notifySelectedAddressChanged url: ${this.url} hostname: ${this.hostname}: ${selectedAddress}`,
          approvedAccounts,
        );
        this.sendNotification({
          method: NOTIFICATION_NAMES.accountsChanged,
          params: approvedAccounts,
        });
      } else {
        DevLogger.log(
          `notifySelectedAddressChanged: selectedAddress ${selectedAddress} not found in approvedAccounts`,
          approvedAccounts,
        );
      }
    } catch (err) {
      console.error(`notifySelectedAddressChanged: ${err}`);
    }
  }

  async onStateUpdate(memState?: BackgroundBridgeState) {
    if (!memState) {
      memState = this.getState();
    }
    const publicState = await this.getProviderNetworkState(this.hostname);

    // Check if update already sent
    if (
      this.lastChainIdSent !== publicState.chainId ||
      (this.networkVersionSent !== publicState.networkVersion &&
        publicState.networkVersion !== NETWORK_ID_LOADING)
    ) {
      this.lastChainIdSent = publicState.chainId;
      this.networkVersionSent = publicState.networkVersion;
      await this.notifyChainChanged(publicState);
    }
    // ONLY NEEDED FOR WC FOR NOW, THE BROWSER HANDLES THIS NOTIFICATION BY ITSELF
    if (this.isWalletConnect || this.isRemoteConn) {
      if (
        this.addressSent?.toLowerCase() !==
        memState.selectedAddress?.toLowerCase()
      ) {
        this.addressSent = memState.selectedAddress;
        this.notifySelectedAddressChanged(memState.selectedAddress);
      }
    }
  }

  isUnlocked() {
    return Engine.context.KeyringController.isUnlocked();
  }

  async getProviderState(origin: string) {
    return {
      isUnlocked: this.isUnlocked(),
      ...(await this.getProviderNetworkState(origin)),
    };
  }

  sendStateUpdate = () => {
    this.emit('update');
  };

  onMessage = (msg: Record<string, unknown>) => {
    this.port.emit('message', { name: msg.name, data: msg.data });
  };

  unsubscribeFromControllers() {
    const unsubscribers = this.controllerUnsubscribers;
    this.controllerUnsubscribers = [];
    unsubscribers.forEach((unsubscribe) => {
      try {
        unsubscribe();
      } catch (err) {
        DevLogger.log(`Error unsubscribing BackgroundBridge: ${err}`);
      }
    });
  }

  onDisconnect = () => {
    if (this.disconnected) return;
    this.disconnected = true;
    this.unsubscribeFromControllers();

    this.port.emit('disconnect', { name: this.port.name, data: null });
  };

  /**
   * A method for serving our ethereum provider over a given stream.
   * @param {*} outStream - The stream to provide over.
   */
  setupProviderConnection(outStream: Duplex) {
    this.engine = this.setupProviderEngine();

    // setup connection
    const providerStream = createEngineStream({ engine: this.engine });

    pump(outStream, providerStream, outStream, (err?: Error) => {
      // handle any middleware cleanup
      (this.engine as JsonRpcEngine).destroy();
      if (err) Logger.log('Error with provider stream conn', err);
    });
  }

  /**
   * A method for creating a provider that is safely restricted for the requesting domain.
   **/
  setupProviderEngine() {
    const origin = (this.isMMSDK ? this.channelId : this.hostname) as string;
    // setup json rpc engine stack
    const engine = new JsonRpcEngine();

    const { KeyringController, PermissionController } = Engine.context;

    // If the origin is not in the selectedNetworkController's `domains` state
    // when the provider engine is created, the selectedNetworkController will
    // fetch the globally selected networkClient from the networkController and wrap
    // it in a proxy which can be switched to use its own state if/when the origin
    // is added to the `domains` state
    const proxyClient =
      Engine.context.SelectedNetworkController.getProviderAndBlockTracker(
        origin,
      );

    // create filter polyfill middleware
    const filterMiddleware = createFilterMiddleware(proxyClient);

    // create subscription polyfill middleware
    const subscriptionManager = createSubscriptionManager(proxyClient);
    subscriptionManager.events.on('notification', (message: unknown) =>
      engine.emit('notification', message),
    );

    // metadata
    engine.push(createOriginMiddleware({ origin }));
    engine.push(
      createSelectedNetworkMiddleware(
        Engine.controllerMessenger as unknown as SelectedNetworkControllerMessenger,
      ),
    );
    engine.push(createLoggerMiddleware({ origin }));
    // filter and subscription polyfills
    engine.push(filterMiddleware);
    engine.push(subscriptionManager.middleware);

    // Handle unsupported RPC Methods
    engine.push(createUnsupportedMethodMiddleware());

    // Unrestricted/permissionless RPC method implementations.
    engine.push(
      createEip1193MethodMiddleware({
        // Permission-related
        getAccounts: (
          ...args: Parameters<typeof getPermittedAccounts> extends [
            string,
            ...infer Rest,
          ]
            ? Rest
            : never
        ) =>
          getPermittedAccounts(
            this.isMMSDK ? (this.channelId as string) : origin,
            ...args,
          ),
        getCaip25PermissionFromLegacyPermissionsForOrigin: (
          requestedPermissions?: Parameters<
            typeof getCaip25PermissionFromLegacyPermissions
          >[1],
        ) =>
          getCaip25PermissionFromLegacyPermissions(
            origin,
            requestedPermissions,
          ),
        getPermissionsForOrigin: PermissionController.getPermissions.bind(
          PermissionController,
          origin,
        ),
        requestPermissionsForOrigin: (
          requestedPermissions: Parameters<
            typeof PermissionController.requestPermissions
          >[1],
        ) =>
          PermissionController.requestPermissions(
            { origin },
            requestedPermissions,
          ),
        revokePermissionsForOrigin: (permissionKeys: string[]) => {
          try {
            PermissionController.revokePermissions({
              [origin]: permissionKeys as [string, ...string[]],
            });
          } catch (e) {
            // we dont want to handle errors here because
            // the revokePermissions api method should just
            // return `null` if the permissions were not
            // successfully revoked or if the permissions
            // for the origin do not exist
          }
        },
        // network configuration-related
        updateCaveat: PermissionController.updateCaveat.bind(
          PermissionController,
          origin,
        ),
        getUnlockPromise: () => {
          if (KeyringController.isUnlocked()) {
            return Promise.resolve();
          }
          return new Promise<void>((resolve) => {
            Engine.controllerMessenger.subscribeOnceIf(
              'KeyringController:unlock',
              resolve as () => void,
              () => true,
            );
          });
        },
      }),
    );

    // Legacy RPC methods that need to be implemented ahead of the permission middleware
    engine.push(
      createEthAccountsMethodMiddleware({
        getAccounts: (
          ...args: Parameters<typeof getPermittedAccounts> extends [
            string,
            ...infer Rest,
          ]
            ? Rest
            : never
        ) =>
          getPermittedAccounts(
            this.isMMSDK ? (this.channelId as string) : origin,
            ...args,
          ),
      }),
    );

    // Sentry tracing middleware
    engine.push(createTracingMiddleware());

    ///: BEGIN:ONLY_INCLUDE_IF(preinstalled-snaps,external-snaps)
    // These Snaps RPC methods are disabled in WalletConnect and SDK for now
    if (this.isMMSDK || this.isWalletConnect) {
      engine.push((req, _res, next, end) => {
        if (['wallet_snap'].includes(req.method)) {
          return end(
            rpcErrors.methodNotFound({ data: { method: req.method } }),
          );
        }
        return next();
      });
    }
    ///: END:ONLY_INCLUDE_IF

    // Append PermissionController middleware
    engine.push(
      Engine.context.PermissionController.createPermissionMiddleware({
        // FIXME: This condition exists so that both WC and SDK are compatible with the permission middleware.
        // This is not a long term solution. BackgroundBridge should be not contain hardcoded logic pertaining to WC, SDK, or browser.
        origin: (this.isMMSDK ? this.channelId : origin) as string,
      }),
    );

    ///: BEGIN:ONLY_INCLUDE_IF(preinstalled-snaps,external-snaps)
    // The Snaps middleware is disabled in WalletConnect and SDK for now.
    if (!this.isMMSDK && !this.isWalletConnect) {
      engine.push(
        snapMethodMiddlewareBuilder(
          Engine.context,
          Engine.controllerMessenger,
          this.url,
          // We assume that origins connecting through the BackgroundBridge are websites
          SubjectType.Website,
        ),
      );
    }
    ///: END:ONLY_INCLUDE_IF

    // user-facing RPC methods
    engine.push(
      this.createMiddleware({
        hostname: this.hostname,
        getProviderState: this.getProviderState.bind(this),
      }),
    );

    engine.push(createSanitizationMiddleware());

    // forward to metamask primary provider
    engine.push(providerAsMiddleware(proxyClient.provider));
    return engine;
  }

  sendNotification(payload: unknown) {
    DevLogger.log(`BackgroundBridge::sendNotification: `, payload);
    // eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- kept from the JS source to preserve behavior
    this.engine && this.engine.emit('notification', payload);
  }

  /**
   * The metamask-state of the various controllers, made available to the UI
   *
   * TODO: Use controller state instead of flattened state for better auditability
   *
   * @returns {Object} status
   */
  getState(): BackgroundBridgeState {
    const vault = Engine.context.KeyringController.state.vault;
    const {
      PreferencesController: { selectedAddress },
    } = Engine.datamodel.state;
    return {
      isInitialized: !!vault,
      isUnlocked: true,
      network: legacyNetworkId(),
      selectedAddress,
    };
  }
}

export default BackgroundBridge;
