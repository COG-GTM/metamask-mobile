import { rpcErrors } from '@metamask/rpc-errors';
import AndroidService from './AndroidService';
import sendMessage from './AndroidService/sendMessage';
import handleCustomRpcCalls from '../handlers/handleCustomRpcCalls';
import { checkActiveAccountAndChainId } from '../../RPCMethods/RPCMethodMiddleware';
import BackgroundBridge from '../../BackgroundBridge/BackgroundBridge';
import { DappClient } from './dapp-sdk-types';
import { flushPromises } from '../../../util/test/utils';

const MOCK_ADDRESS = '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272';
const MOCK_CLIENT_ID = 'client-1';
let mockOnMessageReceived: (message: string) => void;

jest.mock('./AndroidNativeSDKEventHandler', () =>
  jest.fn().mockImplementation(() => ({
    onMessageReceived: (callback: (message: string) => void) => {
      mockOnMessageReceived = callback;
    },
    onClientsConnected: jest.fn(),
    onClientsDisconnected: jest.fn(),
  })),
);
jest.mock('../SDKConnect', () => ({
  SDKConnect: {
    getInstance: () => ({
      loadDappConnections: jest.fn().mockResolvedValue(null),
      bindAndroidSDK: jest.fn().mockResolvedValue(undefined),
    }),
  },
}));
jest.mock('../utils/wait.util', () => ({
  wait: jest.fn().mockResolvedValue(undefined),
  waitForAndroidServiceBinding: jest.fn().mockResolvedValue(undefined),
  waitForKeychainUnlocked: jest.fn().mockResolvedValue(true),
}));
jest.mock('../../Engine', () => ({
  context: {
    KeyringController: { isUnlocked: () => true },
    AccountsController: {
      getSelectedAccount: () => ({ address: MOCK_ADDRESS }),
    },
    NetworkController: {
      state: { selectedNetworkClientId: 'mainnet' },
      getNetworkClientById: () => ({ configuration: { chainId: '0x1' } }),
    },
  },
}));
jest.mock('../../RPCMethods/RPCMethodMiddleware', () => ({
  checkActiveAccountAndChainId: jest.fn(),
}));
jest.mock('../../Permissions', () => ({
  getDefaultCaip25CaveatValue: jest.fn(),
}));
jest.mock('../../BackgroundBridge/BackgroundBridge');
jest.mock('./getDefaultBridgeParams', () => jest.fn(() => ({})));
jest.mock('./AndroidService/sendMessage', () =>
  jest.fn().mockResolvedValue(undefined),
);
jest.mock('../handlers/handleCustomRpcCalls', () =>
  jest.fn(async ({ rpc }) => rpc),
);
jest.mock('../utils/DevLogger');
jest.mock('../../../util/Logger');

describe('AndroidService onMessageReceived account/chain guard', () => {
  const mockBridge = { onMessage: jest.fn() };
  let service: AndroidService;

  const receiveRpc = async (rpc: { method: string; params: unknown[] }) => {
    mockOnMessageReceived(
      JSON.stringify({
        id: MOCK_CLIENT_ID,
        message: JSON.stringify({ id: '1', jsonrpc: '2.0', ...rpc }),
      }),
    );
    await flushPromises();
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    service = new AndroidService();
    await flushPromises();
    service.connections[MOCK_CLIENT_ID] = {
      clientId: MOCK_CLIENT_ID,
      connected: true,
      originatorInfo: { url: 'https://dapp.test', title: 'Dapp' },
      validUntil: Date.now() + 100000,
    } as unknown as DappClient;
    service.bridgeByClientId[MOCK_CLIENT_ID] =
      mockBridge as unknown as BackgroundBridge;
  });

  it('rejects eth_sendTransaction without forwarding it when the account/chain check fails', async () => {
    (checkActiveAccountAndChainId as jest.Mock).mockRejectedValueOnce(
      rpcErrors.invalidParams({
        message:
          'Invalid parameters: active chainId is different than the one provided.',
      }),
    );

    await receiveRpc({
      method: 'eth_sendTransaction',
      params: [{ from: MOCK_ADDRESS, to: MOCK_ADDRESS, chainId: '0x89' }],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith({
      address: MOCK_ADDRESS,
      chainId: '0x89',
      channelId: MOCK_CLIENT_ID,
      hostname: 'https://dapp.test',
      isWalletConnect: false,
    });
    expect(sendMessage).toHaveBeenCalledWith(
      service,
      {
        data: {
          id: '1',
          error: {
            code: -32602,
            message:
              'Invalid parameters: active chainId is different than the one provided.',
          },
          jsonrpc: '2.0',
        },
        name: 'metamask-provider',
      },
      undefined,
    );
    expect(handleCustomRpcCalls).not.toHaveBeenCalled();
    expect(mockBridge.onMessage).not.toHaveBeenCalled();
  });

  it('rejects personal_sign from a non-permitted account', async () => {
    (checkActiveAccountAndChainId as jest.Mock).mockRejectedValueOnce(
      rpcErrors.invalidParams({
        message:
          'Invalid parameters: must provide a permitted Ethereum address.',
      }),
    );

    await receiveRpc({
      method: 'personal_sign',
      params: ['0x68656c6c6f', MOCK_ADDRESS],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith(
      expect.objectContaining({ address: MOCK_ADDRESS }),
    );
    expect(mockBridge.onMessage).not.toHaveBeenCalled();
  });

  it('forwards the request to the bridge when the account/chain check passes', async () => {
    (checkActiveAccountAndChainId as jest.Mock).mockResolvedValueOnce(
      undefined,
    );

    await receiveRpc({
      method: 'eth_sendTransaction',
      params: [{ from: MOCK_ADDRESS, to: MOCK_ADDRESS, chainId: '0x1' }],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalled();
    expect(mockBridge.onMessage).toHaveBeenCalledWith({
      name: 'metamask-provider',
      data: expect.objectContaining({ id: '1', method: 'eth_sendTransaction' }),
    });
  });

  it('normalizes the chain id casing before running the check', async () => {
    (checkActiveAccountAndChainId as jest.Mock).mockResolvedValueOnce(
      undefined,
    );

    await receiveRpc({
      method: 'eth_sendTransaction',
      params: [{ from: MOCK_ADDRESS, to: MOCK_ADDRESS, chainId: '0xA' }],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith(
      expect.objectContaining({ chainId: '0xa' }),
    );
    expect(mockBridge.onMessage).toHaveBeenCalled();
  });

  it('does not run the check for methods without an account', async () => {
    await receiveRpc({ method: 'eth_chainId', params: [] });

    expect(checkActiveAccountAndChainId).not.toHaveBeenCalled();
    expect(mockBridge.onMessage).toHaveBeenCalled();
  });
});
