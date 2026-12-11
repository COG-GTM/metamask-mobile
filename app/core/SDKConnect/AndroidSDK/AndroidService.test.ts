import { checkActiveAccountAndChainId } from '../../RPCMethods/RPCMethodMiddleware';
import handleCustomRpcCalls from '../handlers/handleCustomRpcCalls';
import AndroidService from './AndroidService';

const MOCK_ADDRESS = '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272';
const MOCK_CHANNEL_ID = 'channel1';

let mockOnMessageReceived: (message: string) => void;

jest.mock('./AndroidNativeSDKEventHandler', () =>
  jest.fn().mockImplementation(() => ({
    onMessageReceived: jest.fn((callback) => {
      mockOnMessageReceived = callback;
    }),
    onClientsConnected: jest.fn(),
    onClientsDisconnected: jest.fn(),
  })),
);
jest.mock('react-native', () => {
  const ReactNative = jest.requireActual('react-native');
  ReactNative.NativeModules.CommunicationClient = { sendMessage: jest.fn() };
  return ReactNative;
});
jest.mock('../../Engine', () => ({
  context: {
    KeyringController: { isUnlocked: jest.fn(() => true) },
    AccountsController: {
      getSelectedAccount: jest.fn(() => ({
        address: '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272',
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
jest.mock('../SDKConnect', () => ({
  SDKConnect: {
    getInstance: jest.fn(() => ({
      loadDappConnections: jest.fn().mockResolvedValue({}),
      bindAndroidSDK: jest.fn().mockResolvedValue(undefined),
    })),
  },
}));
jest.mock('../utils/wait.util', () => ({
  wait: jest.fn().mockResolvedValue(undefined),
  waitForAndroidServiceBinding: jest.fn().mockResolvedValue(undefined),
  waitForKeychainUnlocked: jest.fn().mockResolvedValue(true),
}));
jest.mock('../../RPCMethods/RPCMethodMiddleware', () => ({
  __esModule: true,
  default: jest.fn(),
  checkActiveAccountAndChainId: jest.fn(),
}));
jest.mock('../handlers/handleCustomRpcCalls', () => ({
  __esModule: true,
  default: jest.fn(({ rpc }) => Promise.resolve(rpc)),
}));
jest.mock('../../BackgroundBridge/BackgroundBridge');
jest.mock('./AndroidService/sendMessage', () => ({
  __esModule: true,
  default: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../utils/DevLogger');
jest.mock('../../../util/Logger', () => ({
  __esModule: true,
  default: { log: jest.fn(), error: jest.fn() },
}));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('AndroidService onMessageReceived account/chain check', () => {
  let service: AndroidService;
  let onMessage: jest.Mock;
  let sendMessageSpy: jest.SpyInstance;

  const receive = async (rpc: Record<string, unknown>) => {
    mockOnMessageReceived(
      JSON.stringify({ id: MOCK_CHANNEL_ID, message: JSON.stringify(rpc) }),
    );
    await flush();
    await flush();
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    service = new AndroidService();
    await flush();
    onMessage = jest.fn();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service.bridgeByClientId[MOCK_CHANNEL_ID] = { onMessage } as any;
    sendMessageSpy = jest
      .spyOn(service, 'sendMessage')
      .mockResolvedValue(undefined);
  });

  it('rejects a transaction when the account/chain check fails', async () => {
    (checkActiveAccountAndChainId as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('active chainId is different'), {
        code: -32602,
      }),
    );

    await receive({
      id: '1',
      jsonrpc: '2.0',
      method: 'eth_sendTransaction',
      params: [{ from: MOCK_ADDRESS, chainId: '0x89' }],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith(
      expect.objectContaining({
        address: MOCK_ADDRESS,
        chainId: '0x89',
        channelId: MOCK_CHANNEL_ID,
        isWalletConnect: false,
      }),
    );
    expect(handleCustomRpcCalls).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
    expect(sendMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          id: '1',
          error: { code: -32602, message: 'active chainId is different' },
        }),
      }),
      true,
    );
  });

  it('rejects a transaction without a from address', async () => {
    await receive({
      id: '1',
      jsonrpc: '2.0',
      method: 'eth_sendTransaction',
      params: [{ to: MOCK_ADDRESS }],
    });

    expect(onMessage).not.toHaveBeenCalled();
    expect(sendMessageSpy).toHaveBeenCalled();
  });

  it('checks every request in a metamask_batch', async () => {
    (checkActiveAccountAndChainId as jest.Mock)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('must provide a permitted address'));

    await receive({
      id: '1',
      jsonrpc: '2.0',
      method: 'metamask_batch',
      params: [
        { method: 'personal_sign', params: ['0x00', MOCK_ADDRESS] },
        { method: 'eth_signTypedData_v4', params: ['0xother', '{}'] },
      ],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ address: MOCK_ADDRESS }),
    );
    expect(checkActiveAccountAndChainId).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ address: '0xother' }),
    );
    expect(onMessage).not.toHaveBeenCalled();
  });

  it('processes a request when the account/chain check passes', async () => {
    await receive({
      id: '1',
      jsonrpc: '2.0',
      method: 'eth_sendTransaction',
      params: [{ from: MOCK_ADDRESS, chainId: '0x1' }],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith(
      expect.objectContaining({
        address: MOCK_ADDRESS,
        chainId: '0x1',
        channelId: MOCK_CHANNEL_ID,
      }),
    );
    expect(handleCustomRpcCalls).toHaveBeenCalled();
    expect(onMessage).toHaveBeenCalled();
    expect(sendMessageSpy).not.toHaveBeenCalled();
  });

  it('does not run the check for methods without an account', async () => {
    await receive({
      id: '1',
      jsonrpc: '2.0',
      method: 'eth_chainId',
      params: [],
    });

    expect(checkActiveAccountAndChainId).not.toHaveBeenCalled();
    expect(onMessage).toHaveBeenCalled();
  });
});
