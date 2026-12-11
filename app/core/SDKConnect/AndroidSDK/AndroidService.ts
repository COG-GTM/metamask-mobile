import { NetworkController } from '@metamask/network-controller';
import { EventEmitter2 } from 'eventemitter2';
import { NativeModules } from 'react-native';
import Engine from '../../Engine';
import { RPCQueueManager } from '../RPCQueueManager';

import {
  EventType,
  MessageType,
  OriginatorInfo,
} from '@metamask/sdk-communication-layer';
import Logger from '../../../util/Logger';
import AppConstants from '../../AppConstants';

import {
  wait,
  waitForAndroidServiceBinding,
  waitForKeychainUnlocked,
} from '../utils/wait.util';

import BackgroundBridge from '../../BackgroundBridge/BackgroundBridge';
import { SDKConnect } from '../SDKConnect';

import { KeyringController } from '@metamask/keyring-controller';

import { PermissionController } from '@metamask/permission-controller';
import { PROTOCOLS } from '../../../constants/deeplinks';
import BatchRPCManager from '../BatchRPCManager';
import {
  DEFAULT_SESSION_TIMEOUT_MS,
  RPC_METHODS,
} from '../SDKConnectConstants';
import { checkActiveAccountAndChainId } from '../../RPCMethods/RPCMethodMiddleware';
import { rpcErrors } from '@metamask/rpc-errors';
import { validateOriginThrottling } from '../../RPCMethods/spam';
import { store } from '../../../store';
import { resemblesAddress } from '../../../util/address';
import handleCustomRpcCalls from '../handlers/handleCustomRpcCalls';
import DevLogger from '../utils/DevLogger';
import AndroidSDKEventHandler from './AndroidNativeSDKEventHandler';
import sendMessage from './AndroidService/sendMessage';
import { DappClient, DappConnections } from './dapp-sdk-types';
import getDefaultBridgeParams from './getDefaultBridgeParams';
import { AccountsController } from '@metamask/accounts-controller';
import { toChecksumHexAddress } from '@metamask/controller-utils';
import Routes from '../../../constants/navigation/Routes';
import {
  Caip25CaveatType,
  Caip25EndowmentPermissionName,
} from '@metamask/chain-agnostic-permission';
import { getDefaultCaip25CaveatValue } from '../../Permissions';

export default class AndroidService extends EventEmitter2 {
  public communicationClient = NativeModules.CommunicationClient;
  public connections: DappConnections = {};
  public rpcQueueManager = new RPCQueueManager();
  public bridgeByClientId: { [clientId: string]: BackgroundBridge } = {};
  public eventHandler: AndroidSDKEventHandler;
  public batchRPCManager: BatchRPCManager = new BatchRPCManager('android');
  // To keep track in order to get the associated bridge to handle batch rpc calls
  public currentClientId?: string;

  constructor() {
    super();

    this.eventHandler = new AndroidSDKEventHandler();
    this.setupEventListeners()
      .then(() => {
        DevLogger.log(
          `AndroidService::constructor event listeners setup completed`,
        );
        //
      })
      .catch((err) => {
        Logger.log(err, `AndroidService:: error setting up event listeners`);
      });
  }

  private async setupEventListeners(): Promise<void> {
    try {
      // Wait for keychain to be unlocked before handling rpc calls.
      const keyringController = (
        Engine.context as { KeyringController: KeyringController }
      ).KeyringController;
      await waitForKeychainUnlocked({
        keyringController,
        context: 'AndroidService::setupEventListener',
      });

      DevLogger.log(`AndroidService::setupEventListeners loading connections`);
      const rawConnections =
        await SDKConnect.getInstance().loadDappConnections();

      if (rawConnections) {
        Object.values(rawConnections).forEach((connection) => {
          DevLogger.log(
            `AndroidService::setupEventListeners recover client: ${connection.id}`,
          );
          this.connections[connection.id] = {
            connected: false,
            clientId: connection.id,
            originatorInfo: connection.originatorInfo as OriginatorInfo,
            validUntil: connection.validUntil,
          };
        });
      } else {
        DevLogger.log(
          `AndroidService::setupEventListeners no previous connections found`,
        );
      }
    } catch (err) {
      console.error(`AndroidService::setupEventListeners error`, err);
    }

    this.restorePreviousConnections();

    this.setupOnClientsConnectedListener();
    this.setupOnMessageReceivedListener();

    // Bind native module to client
    await SDKConnect.getInstance().bindAndroidSDK();
  }

  public getConnections() {
    DevLogger.log(
      `AndroidService::getConnections`,
      JSON.stringify(this.connections, null, 2),
    );
    return Object.values(this.connections).filter(
      (connection) => connection?.clientId?.length > 0,
    );
  }

  private setupOnClientsConnectedListener() {
    this.eventHandler.onClientsConnected(async (sClientInfo: string) => {
      const clientInfo: DappClient = JSON.parse(sClientInfo);

      DevLogger.log(`AndroidService::clients_connected`, clientInfo);
      if (this.connections?.[clientInfo.clientId]) {
        // Skip existing client -- bridge has been setup
        Logger.log(
          `AndroidService::clients_connected - existing client, sending ready`,
        );

        // Update connected state
        this.connections[clientInfo.clientId] = {
          ...this.connections[clientInfo.clientId],
          connected: true,
        };

        this.sendMessage(
          {
            type: MessageType.READY,
            data: {
              id: clientInfo?.clientId,
            },
          },
          false,
        ).catch((err) => {
          Logger.log(
            `AndroidService::clients_connected - error sending ready message to client ${clientInfo.clientId}`,
            err,
          );
        });
        return;
      }

      await SDKConnect.getInstance().addDappConnection({
        id: clientInfo.clientId,
        lastAuthorized: Date.now(),
        origin: AppConstants.MM_SDK.ANDROID_SDK,
        originatorInfo: clientInfo.originatorInfo,
        otherPublicKey: '',
        validUntil: Date.now() + DEFAULT_SESSION_TIMEOUT_MS,
      });

      const handleEventAsync = async () => {
        const keyringController = (
          Engine.context as { KeyringController: KeyringController }
        ).KeyringController;

        await waitForKeychainUnlocked({
          keyringController,
          context: 'AndroidService::setupOnClientsConnectedListener',
        });

        try {
          if (!this.connections?.[clientInfo.clientId]) {
            DevLogger.log(
              `AndroidService::clients_connected - new client ${clientInfo.clientId}}`,
              this.connections,
            );
            // Ask for account permissions
            await this.checkPermission({
              originatorInfo: clientInfo.originatorInfo,
              channelId: clientInfo.clientId,
            });

            this.setupBridge(clientInfo);
            // Save session to SDKConnect
            // Save to local connections
            this.connections[clientInfo.clientId] = {
              connected: true,
              clientId: clientInfo.clientId,
              originatorInfo: clientInfo.originatorInfo,
              validUntil: clientInfo.validUntil,
            };
            await SDKConnect.getInstance().addDappConnection({
              id: clientInfo.clientId,
              lastAuthorized: Date.now(),
              origin: AppConstants.MM_SDK.ANDROID_SDK,
              originatorInfo: clientInfo.originatorInfo,
              otherPublicKey: '',
              validUntil: Date.now() + DEFAULT_SESSION_TIMEOUT_MS,
            });
          }

          this.sendMessage(
            {
              type: MessageType.READY,
              data: {
                id: clientInfo?.clientId,
              },
            },
            false,
          ).catch((err) => {
            Logger.log(
              err,
              `AndroidService::clients_connected error sending READY message to client`,
            );
          });
        } catch (error) {
          Logger.log(
            error,
            `AndroidService::clients_connected sending jsonrpc error to client - connection rejected`,
          );
          this.sendMessage({
            data: {
              error,
              jsonrpc: '2.0',
            },
            name: 'metamask-provider',
          }).catch((err) => {
            Logger.log(
              err,
              `AndroidService::clients_connected error failed sending jsonrpc error to client`,
            );
          });
          SDKConnect.getInstance().state.navigation?.navigate(
            Routes.MODAL.ROOT_MODAL_FLOW,
            {
              screen: Routes.SHEET.RETURN_TO_DAPP_MODAL,
            },
          );
          return;
        }

        this.emit(EventType.CLIENTS_CONNECTED);
      };

      handleEventAsync().catch((err) => {
        Logger.log(
          err,
          `AndroidService::clients_connected error handling event`,
        );
      });
    });
  }

  private async checkPermission({
    channelId,
  }: {
    originatorInfo: OriginatorInfo;
    channelId: string;
  }): Promise<unknown> {
    const permissionsController = (
      Engine.context as {
        // TODO: Replace "any" with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        PermissionController: PermissionController<any, any>;
      }
    ).PermissionController;

    return permissionsController.requestPermissions(
      { origin: channelId },
      {
        [Caip25EndowmentPermissionName]: {
          caveats: [
            {
              type: Caip25CaveatType,
              value: getDefaultCaip25CaveatValue(),
            },
          ],
        },
      },
    );
  }

  private setupOnMessageReceivedListener() {
    this.eventHandler.onMessageReceived((jsonMessage: string) => {
      const handleEventAsync = async () => {
        let parsedMsg: {
          id: string;
          message: string;
        };

        DevLogger.log(`AndroidService::onMessageReceived`, jsonMessage);
        try {
          await wait(200); // Extra wait to make sure ui is ready

          await waitForAndroidServiceBinding();
          const keyringController = (
            Engine.context as { KeyringController: KeyringController }
          ).KeyringController;
          await waitForKeychainUnlocked({
            keyringController,
            context: 'AndroidService::setupOnMessageReceivedListener',
          });
        } catch (error) {
          Logger.log(error, `AndroidService::onMessageReceived error`);
        }

        let sessionId: string,
          message: string,
          // TODO: Replace "any" with type
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          data: { id: string; jsonrpc: string; method: string; params: any };
        try {
          parsedMsg = JSON.parse(jsonMessage); // handle message and redirect to corresponding bridge
          sessionId = parsedMsg.id;
          message = parsedMsg.message;
          data = JSON.parse(message);

          // Update connected state
          this.connections[sessionId] = {
            ...this.connections[sessionId],
            connected: true,
          };
        } catch (error) {
          Logger.log(
            error,
            `AndroidService::onMessageReceived invalid json param`,
          );
          this.sendMessage({
            data: {
              error,
              jsonrpc: '2.0',
            },
            name: 'metamask-provider',
          }).catch((err) => {
            Logger.log(
              err,
              `AndroidService::onMessageReceived error sending jsonrpc error message to client ${sessionId}`,
            );
          });
          return;
        }

        let bridge = this.bridgeByClientId[sessionId];

        if (!bridge) {
          console.warn(
            `AndroidService:: Bridge not found for client`,
            `sessionId=${sessionId} data.id=${data.id}`,
          );

          try {
            // Ask users permissions again - it probably means the channel was removed
            await this.checkPermission({
              originatorInfo: this.connections[sessionId]?.originatorInfo ?? {},
              channelId: sessionId,
            });

            // Create new bridge
            this.setupBridge(this.connections[sessionId]);
            bridge = this.bridgeByClientId[sessionId];
          } catch (err) {
            Logger.log(
              err,
              `AndroidService::onMessageReceived error checking permissions`,
            );
            return;
          }
        }

        const accountsController = (
          Engine.context as {
            AccountsController: AccountsController;
          }
        ).AccountsController;

        const selectedInternalAccountChecksummedAddress = toChecksumHexAddress(
          accountsController.getSelectedAccount().address,
        );

        const networkController = (
          Engine.context as {
            NetworkController: NetworkController;
          }
        ).NetworkController;

        const {
          configuration: { chainId },
        } = networkController.getNetworkClientById(
          networkController.state?.selectedNetworkClientId,
        );

        try {
          await this.checkRequestAccountAndChainId({
            rpc: data,
            channelId: sessionId,
          });
        } catch (error) {
          Logger.log(
            error,
            `AndroidService::onMessageReceived account/chain check failed`,
          );
          this.sendMessage(
            {
              data: {
                id: data.id,
                error: {
                  code: (error as { code?: number })?.code ?? -32602,
                  message:
                    (error as Error)?.message ??
                    'Invalid account or chain for this request.',
                },
                jsonrpc: '2.0',
              },
              name: 'metamask-provider',
            },
            true,
          ).catch((err) => {
            Logger.log(
              err,
              `AndroidService::onMessageReceived error sending jsonrpc error message to client ${sessionId}`,
            );
          });
          return;
        }

        this.currentClientId = sessionId;

        // Handle custom rpc method
        const processedRpc = await handleCustomRpcCalls({
          batchRPCManager: this.batchRPCManager,
          selectedChainId: chainId,
          selectedAddress: selectedInternalAccountChecksummedAddress,
          rpc: { id: data.id, method: data.method, params: data.params },
        });

        DevLogger.log(
          `AndroidService::onMessageReceived processedRpc`,
          processedRpc,
        );
        this.rpcQueueManager.add({
          id: processedRpc?.id ?? data.id,
          method: processedRpc?.method ?? data.method,
        });
        bridge.onMessage({ name: 'metamask-provider', data: processedRpc });
      };
      handleEventAsync().catch((err) => {
        Logger.log(
          err,
          `AndroidService::onMessageReceived error handling event`,
        );
      });
    });
  }

  private async checkRequestAccountAndChainId({
    rpc,
    channelId,
  }: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rpc: { method: string; params?: any };
    channelId: string;
  }) {
    // handleCustomRpcCalls matches the batch method case-insensitively.
    const rpcs =
      rpc.method?.toLowerCase?.() === RPC_METHODS.METAMASK_BATCH &&
      Array.isArray(rpc.params)
        ? rpc.params
        : [rpc];

    // Later calls in a batch run after an earlier switch/add chain call, so
    // their chain is checked downstream when they are executed.
    let isChainSwitchPending = false;

    for (const { id, method, params } of rpcs) {
      const args = params ?? [];
      let address: string | undefined;
      let chainId: number | undefined;
      switch (method) {
        // Later calls in a batch may sign with an account this call grants,
        // so they are checked downstream when they are executed.
        case RPC_METHODS.WALLET_REQUESTPERMISSIONS:
        case RPC_METHODS.ETH_REQUESTACCOUNTS:
          return;
        case RPC_METHODS.WALLET_SWITCHETHEREUMCHAIN:
        case RPC_METHODS.WALLET_ADDETHEREUMCHAIN:
          isChainSwitchPending = true;
          continue;
        case RPC_METHODS.ETH_SENDTRANSACTION: {
          address = args[0]?.from;
          const requestedChainId = args[0]?.chainId;
          // Same normalization as the eth_sendTransaction handler.
          chainId =
            typeof requestedChainId === 'number' || !requestedChainId
              ? requestedChainId
              : parseInt(requestedChainId, 16);
          if (!address) {
            throw rpcErrors.invalidParams({
              message: `Invalid parameters: must provide an Ethereum address.`,
            });
          }
          break;
        }
        case RPC_METHODS.PERSONAL_SIGN:
          // personal_sign also accepts [address, message], like its handler.
          address =
            resemblesAddress(args[0]) && !resemblesAddress(args[1])
              ? args[0]
              : args[1];
          break;
        case RPC_METHODS.ETH_SIGNTYPEDEATA:
          address = args[1];
          break;
        case RPC_METHODS.ETH_SIGNTYPEDEATAV3:
        case RPC_METHODS.ETH_SIGNTYPEDEATAV4:
          address = args[0];
          break;
        default:
          continue;
      }

      // Run the spam filter first so a blocked dapp cannot trigger the
      // account/chain alert below.
      validateOriginThrottling({
        req: { id, method, params, jsonrpc: '2.0', origin: channelId },
        store,
      });
      await checkActiveAccountAndChainId({
        address,
        chainId: isChainSwitchPending ? undefined : chainId,
        channelId,
        hostname: channelId,
        isWalletConnect: false,
      });
    }
  }

  private restorePreviousConnections() {
    if (Object.keys(this.connections ?? {}).length) {
      Object.values(this.connections).forEach((clientInfo) => {
        try {
          this.setupBridge(clientInfo);
          this.sendMessage(
            {
              type: MessageType.READY,
              data: {
                id: clientInfo?.clientId,
              },
            },
            false,
          ).catch((err) => {
            Logger.log(
              err,
              `AndroidService:: error sending jsonrpc error to client ${clientInfo.clientId}`,
            );
          });
        } catch (error) {
          Logger.log(
            error,
            `AndroidService:: error setting up bridge for client ${clientInfo.clientId}`,
          );
        }
      });
    }
  }

  private setupBridge(clientInfo: DappClient) {
    DevLogger.log(
      `AndroidService::setupBridge for id=${clientInfo.clientId} exists=${!!this
        .bridgeByClientId[clientInfo.clientId]}}`,
    );

    if (this.bridgeByClientId[clientInfo.clientId]) {
      return;
    }

    const defaultBridgeParams = getDefaultBridgeParams(clientInfo);

    const bridge = new BackgroundBridge({
      webview: null,
      channelId: clientInfo.clientId,
      isMMSDK: true,
      url: PROTOCOLS.METAMASK + '://' + AppConstants.MM_SDK.SDK_REMOTE_ORIGIN,
      isRemoteConn: true,
      sendMessage: this.sendMessage.bind(this),
      ...defaultBridgeParams,
    });

    this.bridgeByClientId[clientInfo.clientId] = bridge;
  }

  async removeConnection(channelId: string) {
    try {
      if (this.connections[channelId]) {
        DevLogger.log(
          `AndroidService::remove client ${channelId} exists --- remove bridge`,
        );
        delete this.bridgeByClientId[channelId];
      }
      delete this.connections[channelId];
    } catch (err) {
      Logger.log(err, `AndroidService::remove error`);
    }
  }

  // TODO: Replace "any" with type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async sendMessage(message: any, forceRedirect?: boolean) {
    return sendMessage(this, message, forceRedirect);
  }
}
