import Engine from '../../Engine';
import SDKConnect from '../SDKConnect';
import AndroidService from './AndroidService';

jest.mock('../../Engine', () => ({
  context: {
    KeyringController: {},
    PermissionController: { requestPermissions: jest.fn() },
  },
}));
jest.mock('../SDKConnect');
jest.mock('../../BackgroundBridge/BackgroundBridge');
jest.mock('../utils/DevLogger');
jest.mock('../../../util/Logger');
jest.mock('./AndroidNativeSDKEventHandler');
jest.mock('../utils/wait.util', () => ({
  ...jest.requireActual('../utils/wait.util'),
  // Keep the constructor's async setup pending so tests drive listeners directly.
  waitForKeychainUnlocked: jest.fn(() => new Promise(() => undefined)),
}));

const VALID_CLIENT_ID = '8f5b6b8e-3c1a-4f7e-9d2b-6a1c0e4b7d93';
const ALIASING_CLIENT_IDS = ['MetaMask Mobile', 'app.uniswap.org'];

describe('AndroidService', () => {
  const mockRequestPermissions = Engine.context.PermissionController
    .requestPermissions as jest.Mock;
  const mockAddDappConnection = jest.fn();
  let service: AndroidService;

  // TODO: Replace "any" with type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const asAny = (s: AndroidService) => s as any;

  beforeEach(() => {
    jest.clearAllMocks();
    (SDKConnect.getInstance as jest.Mock).mockReturnValue({
      addDappConnection: mockAddDappConnection,
    });
    service = new AndroidService();
  });

  describe('checkPermission', () => {
    it('requests permissions for a UUID client id', async () => {
      mockRequestPermissions.mockResolvedValue([{}]);

      await asAny(service).checkPermission({
        originatorInfo: {},
        channelId: VALID_CLIENT_ID,
      });

      expect(mockRequestPermissions).toHaveBeenCalledWith(
        { origin: VALID_CLIENT_ID },
        expect.any(Object),
      );
    });

    it.each(ALIASING_CLIENT_IDS)(
      'rejects a non-UUID client id (%s) without requesting permissions',
      async (channelId) => {
        await expect(
          asAny(service).checkPermission({ originatorInfo: {}, channelId }),
        ).rejects.toThrow('invalid channelId');

        expect(mockRequestPermissions).not.toHaveBeenCalled();
      },
    );
  });

  describe('clients_connected', () => {
    it.each(ALIASING_CLIENT_IDS)(
      'ignores a non-UUID client id (%s)',
      async (clientId) => {
        let onClientsConnected: (clientInfo: string) => Promise<void> = () =>
          Promise.resolve();
        service.eventHandler.onClientsConnected = jest.fn((cb) => {
          onClientsConnected = cb as typeof onClientsConnected;
          // TODO: Replace "any" with type
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        }) as any;
        asAny(service).setupOnClientsConnectedListener();

        await onClientsConnected(
          JSON.stringify({ clientId, originatorInfo: { title: 'x' } }),
        );

        expect(mockAddDappConnection).not.toHaveBeenCalled();
        expect(service.connections[clientId]).toBeUndefined();
      },
    );
  });
});
