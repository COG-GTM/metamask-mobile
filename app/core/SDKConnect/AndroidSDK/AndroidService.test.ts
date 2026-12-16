import { Caip25EndowmentPermissionName } from '@metamask/chain-agnostic-permission';
import Engine from '../../Engine';
import { SDKConnect } from '../SDKConnect';
import { store } from '../../../store';
import { removeDappConnection } from '../../../actions/sdk';
import AndroidService from './AndroidService';
import mockSendMessage from './AndroidService/sendMessage';

const mockOnClientsConnected = jest.fn();
const mockOnMessageReceived = jest.fn();
const mockBridgeOnMessage = jest.fn();
const mockBackgroundBridge = jest.fn();

jest.mock('./AndroidNativeSDKEventHandler', () =>
  jest.fn().mockImplementation(() => ({
    onClientsConnected: mockOnClientsConnected,
    onMessageReceived: mockOnMessageReceived,
  })),
);
jest.mock('../../BackgroundBridge/BackgroundBridge', () =>
  jest.fn().mockImplementation((...args: unknown[]) => {
    mockBackgroundBridge(...args);
    return { onMessage: mockBridgeOnMessage, onDisconnect: jest.fn() };
  }),
);
jest.mock('./getDefaultBridgeParams', () => jest.fn(() => ({})));
jest.mock('./AndroidService/sendMessage', () =>
  jest.fn().mockResolvedValue(undefined),
);
jest.mock('../handlers/handleCustomRpcCalls', () =>
  jest.fn(async ({ rpc }) => rpc),
);
jest.mock('../utils/wait.util', () => ({
  wait: jest.fn().mockResolvedValue(undefined),
  waitForAndroidServiceBinding: jest.fn().mockResolvedValue(undefined),
  waitForKeychainUnlocked: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../utils/DevLogger');
jest.mock('../../../util/Logger');
jest.mock('../../Permissions', () => ({
  getDefaultCaip25CaveatValue: jest.fn(() => ({})),
}));
jest.mock('../../../store', () => ({
  store: { dispatch: jest.fn() },
}));
jest.mock('../SDKConnect', () => ({
  SDKConnect: { getInstance: jest.fn() },
}));
jest.mock('../../Engine', () => ({
  context: {
    KeyringController: {},
    PermissionController: {
      hasPermission: jest.fn(),
      requestPermissions: jest.fn(),
    },
    AccountsController: {
      getSelectedAccount: jest.fn(() => ({
        address: '0x0000000000000000000000000000000000000001',
      })),
    },
    NetworkController: {
      state: { selectedNetworkClientId: 'mainnet' },
      getNetworkClientById: jest.fn(() => ({
        configuration: { chainId: '0x1' },
      })),
    },
  },
}));

const VALID_ID = '3f2c1d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
const originatorInfo = { url: 'https://dapp.example', title: 'Dapp' };

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const mockPermissionController = (
  Engine.context as unknown as {
    PermissionController: {
      hasPermission: jest.Mock;
      requestPermissions: jest.Mock;
    };
  }
).PermissionController;

describe('AndroidService', () => {
  let sdkState: { dappConnections: Record<string, unknown> };
  let mockAddDappConnection: jest.Mock;
  let savedConnections: Record<string, unknown>;

  const createService = async () => {
    const service = new AndroidService();
    await flush();
    await flush();
    return service;
  };

  const clientsConnected = async (clientId: string) => {
    const handler = mockOnClientsConnected.mock.calls[0][0];
    await handler(JSON.stringify({ clientId, originatorInfo }));
    await flush();
    await flush();
  };

  const messageReceived = async (id: string) => {
    const handler = mockOnMessageReceived.mock.calls[0][0];
    handler(
      JSON.stringify({
        id,
        message: JSON.stringify({
          id: '1',
          jsonrpc: '2.0',
          method: 'eth_accounts',
          params: [],
        }),
      }),
    );
    await flush();
    await flush();
  };

  beforeEach(() => {
    jest.clearAllMocks();
    savedConnections = {};
    sdkState = { dappConnections: {} };
    mockAddDappConnection = jest.fn(async (connection: { id: string }) => {
      sdkState.dappConnections[connection.id] = connection;
    });
    (SDKConnect.getInstance as jest.Mock).mockReturnValue({
      state: sdkState,
      loadDappConnections: jest.fn(async () => savedConnections),
      bindAndroidSDK: jest.fn().mockResolvedValue(undefined),
      addDappConnection: mockAddDappConnection,
    });
  });

  describe('clients_connected', () => {
    it.each(['app.acmeswap.example', 'MetaMask Mobile', 'not-a-uuid'])(
      'ignores non-UUID client id %s',
      async (clientId) => {
        await createService();
        await clientsConnected(clientId);

        expect(
          mockPermissionController.requestPermissions,
        ).not.toHaveBeenCalled();
        expect(mockAddDappConnection).not.toHaveBeenCalled();
        expect(mockBackgroundBridge).not.toHaveBeenCalled();
      },
    );

    it('does not save the client before the user approves', async () => {
      let approve: (value?: unknown) => void = () => undefined;
      mockPermissionController.requestPermissions.mockReturnValue(
        new Promise((resolve) => {
          approve = resolve;
        }),
      );
      const service = await createService();
      const persistedConnections = sdkState.dappConnections;
      await clientsConnected(VALID_ID);

      expect(mockPermissionController.requestPermissions).toHaveBeenCalled();
      expect(mockAddDappConnection).not.toHaveBeenCalled();
      expect(store.dispatch).not.toHaveBeenCalled();
      expect(persistedConnections[VALID_ID]).toBeUndefined();
      expect(sdkState.dappConnections[VALID_ID]).toEqual(
        expect.objectContaining({ originatorInfo }),
      );

      approve();
      await flush();

      expect(mockAddDappConnection).toHaveBeenCalledTimes(1);
      expect(mockAddDappConnection).toHaveBeenCalledWith(
        expect.objectContaining({ id: VALID_ID }),
      );
      expect(service.bridgeByClientId[VALID_ID]).toBeDefined();
    });

    it('forgets the client when the user rejects', async () => {
      mockPermissionController.requestPermissions.mockRejectedValue(
        new Error('User rejected'),
      );
      const service = await createService();
      await clientsConnected(VALID_ID);

      expect(mockAddDappConnection).not.toHaveBeenCalled();
      expect(service.connections[VALID_ID]).toBeUndefined();
      expect(service.bridgeByClientId[VALID_ID]).toBeUndefined();
      expect(sdkState.dappConnections[VALID_ID]).toBeUndefined();
      expect(store.dispatch).toHaveBeenCalledWith(
        removeDappConnection(VALID_ID),
      );
    });
  });

  describe('restoring saved connections', () => {
    it('does not rebuild a bridge for a saved client without permission', async () => {
      savedConnections = {
        [VALID_ID]: { id: VALID_ID, originatorInfo },
        'MetaMask Mobile': { id: 'MetaMask Mobile', originatorInfo },
      };
      sdkState.dappConnections = { ...savedConnections };
      mockPermissionController.hasPermission.mockReturnValue(false);

      const service = await createService();

      expect(mockBackgroundBridge).not.toHaveBeenCalled();
      expect(service.bridgeByClientId).toEqual({});
      expect(service.connections).toEqual({});
      expect(sdkState.dappConnections).toEqual({});
      expect(store.dispatch).toHaveBeenCalledWith(
        removeDappConnection(VALID_ID),
      );
      expect(store.dispatch).toHaveBeenCalledWith(
        removeDappConnection('MetaMask Mobile'),
      );
    });

    it('rebuilds the bridge for a saved client that has permission', async () => {
      savedConnections = { [VALID_ID]: { id: VALID_ID, originatorInfo } };
      mockPermissionController.hasPermission.mockReturnValue(true);

      const service = await createService();

      expect(mockPermissionController.hasPermission).toHaveBeenCalledWith(
        VALID_ID,
        Caip25EndowmentPermissionName,
      );
      expect(service.bridgeByClientId[VALID_ID]).toBeDefined();
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('a rejected client has no bridge after restart', async () => {
      mockPermissionController.requestPermissions.mockRejectedValue(
        new Error('User rejected'),
      );
      await createService();
      await clientsConnected(VALID_ID);

      savedConnections = { ...sdkState.dappConnections };
      mockOnClientsConnected.mockClear();
      mockOnMessageReceived.mockClear();
      mockPermissionController.hasPermission.mockReturnValue(false);
      const restarted = await createService();

      expect(restarted.bridgeByClientId[VALID_ID]).toBeUndefined();

      await messageReceived(VALID_ID);
      expect(mockBridgeOnMessage).not.toHaveBeenCalled();
      expect(restarted.connections[VALID_ID]).toBeUndefined();
    });
  });

  describe('message', () => {
    it('keeps pending approval metadata when a message arrives before approval', async () => {
      mockPermissionController.requestPermissions.mockReturnValue(
        new Promise(() => undefined),
      );
      const service = await createService();
      service.communicationClient = { sendMessage: jest.fn() };
      await clientsConnected(VALID_ID);
      await messageReceived(VALID_ID);

      expect(sdkState.dappConnections[VALID_ID]).toEqual(
        expect.objectContaining({ originatorInfo }),
      );
      expect(store.dispatch).not.toHaveBeenCalled();
      expect(mockPermissionController.requestPermissions).toHaveBeenCalledTimes(
        1,
      );
    });

    it('answers an unknown client with an error instead of prompting', async () => {
      const service = await createService();
      service.communicationClient = { sendMessage: jest.fn() };
      await messageReceived(VALID_ID);

      expect(
        mockPermissionController.requestPermissions,
      ).not.toHaveBeenCalled();
      expect(mockBackgroundBridge).not.toHaveBeenCalled();
      // Bypasses AndroidService.sendMessage, so another client's batch RPCs are untouched.
      expect(mockSendMessage).not.toHaveBeenCalled();
      expect(
        JSON.parse(service.communicationClient.sendMessage.mock.calls[0][0]),
      ).toEqual(
        expect.objectContaining({
          data: expect.objectContaining({
            id: '1',
            error: expect.objectContaining({ code: 4100 }),
          }),
        }),
      );
      expect(service.connections[VALID_ID]).toBeUndefined();
    });

    it.each(['app.acmeswap.example', 'MetaMask Mobile'])(
      'drops messages for non-UUID client id %s',
      async (id) => {
        const service = await createService();
        await messageReceived(id);

        expect(
          mockPermissionController.requestPermissions,
        ).not.toHaveBeenCalled();
        expect(mockBackgroundBridge).not.toHaveBeenCalled();
        expect(mockBridgeOnMessage).not.toHaveBeenCalled();
        expect(service.connections[id]).toBeUndefined();
      },
    );
  });
});
