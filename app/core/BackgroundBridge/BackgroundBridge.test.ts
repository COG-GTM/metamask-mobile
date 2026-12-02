import getDefaultBridgeParams from '../SDKConnect/AndroidSDK/getDefaultBridgeParams';
import BackgroundBridge from './BackgroundBridge';
import Engine from '../Engine';
import { createEip1193MethodMiddleware } from '../RPCMethods/createEip1193MethodMiddleware';
import createEthAccountsMethodMiddleware from '../RPCMethods/createEthAccountsMethodMiddleware';
import { getPermittedAccounts } from '../Permissions';
import { getCaip25PermissionFromLegacyPermissions } from '../../util/permissions';
import { Messenger } from '@metamask/base-controller';
import AppConstants from '../AppConstants';

jest.mock('../../util/permissions', () => ({
  getCaip25PermissionFromLegacyPermissions: jest.fn(),
}));

jest.mock('../Permissions', () => ({
  ...jest.requireActual('../Permissions'),
  getPermittedAccounts: jest.fn(),
}));

jest.mock('../RPCMethods/createEip1193MethodMiddleware', () => ({
  ...jest.requireActual('../RPCMethods/createEip1193MethodMiddleware'),
  createEip1193MethodMiddleware: jest.fn(),
}));

jest.mock('@metamask/eth-query', () => () => ({
  sendAsync: jest.fn().mockResolvedValue(1),
}));

jest.mock('../../store', () => ({
  ...jest.requireActual('../../store'),
  store: {
    getState: () => ({
      inpageProvider: {
        networkId: '',
      },
      engine: {
        backgroundState: {
          NetworkController: {
            networksMetadata: { 1: { status: false } },
            selectedNetworkClientId: '1',
          },
        },
      },
    }),
  },
}));

jest.mock('../RPCMethods/createEthAccountsMethodMiddleware');

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
createEthAccountsMethodMiddleware;

jest.mock('@metamask/eth-json-rpc-filters');
jest.mock('@metamask/eth-json-rpc-filters/subscriptionManager', () => () => ({
  events: {
    on: jest.fn(),
  },
}));

function setupBackgroundBridge(url: string) {
  // Arrange
  const {
    AccountsController,
    PermissionController,
    SelectedNetworkController,
    NetworkController,
  } = Engine.context;

  (AccountsController.getSelectedAccount as jest.Mock).mockReturnValue({
    address: '0x0',
  });
  (PermissionController.getPermissions as jest.Mock).mockReturnValue({
    bind: jest.fn(),
  });
  (PermissionController.getPermissions as jest.Mock).mockReturnValue({
    bind: jest.fn(),
  });
  (PermissionController.hasPermissions as jest.Mock).mockReturnValue({
    bind: jest.fn(),
  });
  (
    NetworkController.getNetworkConfigurationByChainId as jest.Mock
  ).mockReturnValue({
    bind: jest.fn(),
  });
  (PermissionController.executeRestrictedMethod as jest.Mock).mockReturnValue({
    bind: jest.fn(),
  });
  (
    SelectedNetworkController.getProviderAndBlockTracker as jest.Mock
  ).mockReturnValue({
    provider: {},
  });
  (PermissionController.updateCaveat as jest.Mock).mockReturnValue(jest.fn());

  const defaultBridgeParams = getDefaultBridgeParams({
    originatorInfo: {
      url: 'string',
      title: 'title',
      platform: 'platform',
      dappId: '000',
    },
    clientId: 'clientId',
    connected: true,
  });

  // Act
  return new BackgroundBridge({
    webview: null,
    channelId: 'clientId',
    url,
    isRemoteConn: true,
    ...defaultBridgeParams,
  });
}

describe('BackgroundBridge', () => {
  beforeEach(() => jest.clearAllMocks());
  describe('constructor', () => {
    const { KeyringController, PermissionController } = Engine.context;

    it('creates Eip1193MethodMiddleware with expected hooks', async () => {
      const url = 'https:www.mock.io';
      const origin = new URL(url).hostname;
      const bridge = setupBackgroundBridge(url);
      const eip1193MethodMiddlewareHooks = (
        createEip1193MethodMiddleware as jest.Mock
      ).mock.calls[0][0];

      // Assert getAccounts
      eip1193MethodMiddlewareHooks.getAccounts();
      expect(getPermittedAccounts).toHaveBeenCalledWith(bridge.channelId);

      // Assert getCaip25PermissionFromLegacyPermissionsForOrigin
      const requestedPermissions = { somePermission: true };
      eip1193MethodMiddlewareHooks.getCaip25PermissionFromLegacyPermissionsForOrigin(
        requestedPermissions,
      );
      expect(getCaip25PermissionFromLegacyPermissions).toHaveBeenCalledWith(
        origin,
        requestedPermissions,
      );

      // Assert getPermissionsForOrigin
      eip1193MethodMiddlewareHooks.getPermissionsForOrigin();
      expect(PermissionController.getPermissions).toHaveBeenCalledWith(origin);

      // Assert requestPermissionsForOrigin
      eip1193MethodMiddlewareHooks.requestPermissionsForOrigin(
        requestedPermissions,
      );
      expect(PermissionController.requestPermissions).toHaveBeenCalledWith(
        { origin },
        requestedPermissions,
      );

      // Assert revokePermissionsForOrigin
      const permissionKeys = ['a', 'b'];
      eip1193MethodMiddlewareHooks.revokePermissionsForOrigin(permissionKeys);
      expect(PermissionController.revokePermissions).toHaveBeenCalledWith({
        [origin]: permissionKeys,
      });

      // Assert updateCaveat
      const caveatType = 'testCaveat';
      const caveatValue = { someValue: true };
      eip1193MethodMiddlewareHooks.updateCaveat(caveatType, caveatValue);
      expect(PermissionController.updateCaveat).toHaveBeenCalledWith(
        origin,
        caveatType,
        caveatValue,
      );

      // Assert getUnlockPromise
      // when already unlocked
      (KeyringController.isUnlocked as jest.Mock).mockReturnValueOnce(true);
      const unlockPromise1 = eip1193MethodMiddlewareHooks.getUnlockPromise();
      await expect(unlockPromise1).resolves.toBeUndefined();
      expect(KeyringController.isUnlocked).toHaveBeenCalled();

      // when needs to be unlocked
      (KeyringController.isUnlocked as jest.Mock).mockReturnValueOnce(false);
      eip1193MethodMiddlewareHooks.getUnlockPromise();
      expect(Engine.controllerMessenger.subscribeOnceIf).toHaveBeenCalledWith(
        'KeyringController:unlock',
        expect.any(Function),
        expect.any(Function),
      );
    });

    it('creates EthAccountsMethodMiddleware with expected hooks', async () => {
      const url = 'https:www.mock.io';
      const bridge = setupBackgroundBridge(url);
      const ethAccountsMethodMiddlewareHooks = (
        createEthAccountsMethodMiddleware as jest.Mock
      ).mock.calls[0][0];

      // Assert getAccounts
      ethAccountsMethodMiddlewareHooks.getAccounts();
      expect(getPermittedAccounts).toHaveBeenCalledWith(bridge.channelId);
    });
  });

  describe('controller messenger subscriptions', () => {
    interface LooseMessenger {
      subscribe: (...args: unknown[]) => void;
      unsubscribe: (...args: unknown[]) => void;
    }
    const controllerMessenger =
      Engine.controllerMessenger as unknown as LooseMessenger;
    const originalSubscribe = controllerMessenger.subscribe;
    const originalUnsubscribe = controllerMessenger.unsubscribe;

    afterEach(() => {
      controllerMessenger.subscribe = originalSubscribe;
      controllerMessenger.unsubscribe = originalUnsubscribe;
      jest.restoreAllMocks();
    });

    it('unsubscribes every handler it subscribed when disconnected', () => {
      const subscribe = jest.fn();
      const unsubscribe = jest.fn();
      controllerMessenger.subscribe = subscribe;
      controllerMessenger.unsubscribe = unsubscribe;
      const bridge = setupBackgroundBridge('https://www.mock.io');
      bridge.port.emit = jest.fn();

      const subscribed = subscribe.mock.calls.map(([eventType, handler]) => [
        eventType,
        handler,
      ]);
      expect(subscribed.map(([eventType]) => eventType)).toEqual([
        AppConstants.NETWORK_STATE_CHANGE_EVENT,
        'PreferencesController:stateChange',
        'SelectedNetworkController:stateChange',
        'KeyringController:lock',
        'KeyringController:unlock',
        `${Engine.context.PermissionController.name}:stateChange`,
      ]);
      expect(unsubscribe).not.toHaveBeenCalled();

      bridge.onDisconnect();

      expect(unsubscribe.mock.calls).toEqual(subscribed);
      expect(bridge.port.emit).toHaveBeenCalledWith('disconnect', {
        name: bridge.port.name,
        data: null,
      });
    });

    it('ignores repeated disconnects', () => {
      const unsubscribe = jest.fn();
      controllerMessenger.subscribe = jest.fn();
      controllerMessenger.unsubscribe = unsubscribe;
      const bridge = setupBackgroundBridge('https://www.mock.io');
      bridge.port.emit = jest.fn();

      bridge.onDisconnect();
      bridge.onDisconnect();

      expect(unsubscribe).toHaveBeenCalledTimes(6);
      expect(bridge.port.emit).toHaveBeenCalledTimes(1);
    });

    it('stops reacting to controller events after disconnect', () => {
      const messenger = new Messenger();
      const looseMessenger = messenger as unknown as LooseMessenger & {
        publish: (...args: unknown[]) => void;
      };
      controllerMessenger.subscribe = looseMessenger.subscribe.bind(messenger);
      controllerMessenger.unsubscribe =
        looseMessenger.unsubscribe.bind(messenger);
      const onLock = jest.spyOn(BackgroundBridge.prototype, 'onLock');
      const onUnlock = jest.spyOn(BackgroundBridge.prototype, 'onUnlock');
      const permissionEvent = `${Engine.context.PermissionController.name}:stateChange`;
      const bridge = setupBackgroundBridge('https://www.mock.io');
      bridge.port.emit = jest.fn();
      const notifySelectedAddressChanged = jest
        .spyOn(bridge, 'notifySelectedAddressChanged')
        .mockResolvedValue(undefined);
      jest.spyOn(bridge, 'getState').mockReturnValue({
        isInitialized: true,
        isUnlocked: true,
        network: '1',
        selectedAddress: '0x0',
      });
      const emit = jest.spyOn(bridge, 'emit');
      const publishAll = (n: number) => {
        looseMessenger.publish(AppConstants.NETWORK_STATE_CHANGE_EVENT, {});
        looseMessenger.publish('PreferencesController:stateChange', {});
        looseMessenger.publish('SelectedNetworkController:stateChange', {});
        looseMessenger.publish('KeyringController:lock');
        looseMessenger.publish('KeyringController:unlock');
        looseMessenger.publish(
          permissionEvent,
          { subjects: { [bridge.channelId as string]: { n } } },
          [],
        );
      };
      const updateCount = () =>
        emit.mock.calls.filter(([event]) => event === 'update').length;

      publishAll(1);
      expect(updateCount()).toBe(3);
      expect(onLock).toHaveBeenCalledTimes(1);
      expect(onUnlock).toHaveBeenCalledTimes(1);
      expect(notifySelectedAddressChanged).toHaveBeenCalledTimes(1);

      bridge.onDisconnect();
      emit.mockClear();
      publishAll(2);

      expect(updateCount()).toBe(0);
      expect(onLock).toHaveBeenCalledTimes(1);
      expect(onUnlock).toHaveBeenCalledTimes(1);
      expect(notifySelectedAddressChanged).toHaveBeenCalledTimes(1);
    });
  });
});
