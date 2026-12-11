import { addTransaction } from '../../util/transaction-controller';
import { checkActiveAccountAndChainId } from '../RPCMethods/RPCMethodMiddleware';
import { flushPromises } from '../../util/test/utils';
import WalletConnect from './WalletConnect';

const mockDappUrl = 'https://metamask.io';
const mockApprovedAccount = '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272';
const mockOtherAccount = '0x0000000000000000000000000000000000000001';

const mockApprovedSessions: unknown[] = [];
// eslint-disable-next-line @typescript-eslint/ban-types
const mockHandlers: Record<string, Function> = {};
const mockConnector = {
  on: jest.fn((event: string, handler: () => void) => {
    mockHandlers[event] = handler;
  }),
  approveSession: (data: unknown) => {
    mockApprovedSessions.push(data);
  },
  updateSession: jest.fn(),
  approveRequest: jest.fn(),
  rejectRequest: jest.fn(),
  rejectSession: jest.fn(),
  killSession: jest.fn(),
  connected: true,
  session: {
    peerMeta: { url: mockDappUrl },
    accounts: [mockApprovedAccount],
    chainId: 1,
  },
};

jest.mock('@walletconnect/client', () =>
  jest.fn().mockImplementation(() => mockConnector),
);
jest.mock('../Engine', () => ({
  context: {
    KeyringController: { isUnlocked: jest.fn(() => true) },
    ApprovalController: { add: jest.fn().mockResolvedValue(undefined) },
    AccountsController: {
      getSelectedAccount: jest.fn(() => ({
        address: '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272',
      })),
    },
    NetworkController: {
      findNetworkClientIdByChainId: jest.fn(() => 'mainnet'),
    },
  },
}));
jest.mock('../BackgroundBridge/BackgroundBridge', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    hostname: 'metamask.io',
    onMessage: jest.fn(),
    onDisconnect: jest.fn(),
  })),
}));
jest.mock('../RPCMethods/RPCMethodMiddleware', () => ({
  __esModule: true,
  default: jest.fn(),
  ApprovalTypes: { WALLET_CONNECT: 'WALLET_CONNECT' },
  // Mirrors the real guard for WC v1: it checks permission-controller grants,
  // which v1 sessions never create, so it always rejects.
  checkActiveAccountAndChainId: jest
    .fn()
    .mockRejectedValue(new Error('no permitted accounts')),
}));
jest.mock('../../util/transaction-controller', () => ({
  addTransaction: jest.fn(),
}));
jest.mock('../../../app/lib/ppom/ppom-util', () => ({
  __esModule: true,
  default: { validateRequest: jest.fn() },
}));
jest.mock('../../store/storage-wrapper', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock('../../store', () => ({ store: { getState: jest.fn() } }));
jest.mock('../../selectors/networkController', () => ({
  selectEvmChainId: jest.fn(() => '0x1'),
}));
jest.mock('../../util/Logger');

describe('WalletConnect v1 eth_sendTransaction', () => {
  let requestId = 0;

  const sendTransaction = async (txParams: Record<string, unknown>) => {
    requestId += 1;
    await mockHandlers.call_request(null, {
      id: requestId,
      method: 'eth_sendTransaction',
      params: [{ to: mockOtherAccount, value: '0x0', ...txParams }],
    });
    await flushPromises();
    return requestId;
  };

  beforeAll(async () => {
    await WalletConnect.init();
    await WalletConnect.newSession('wc:uri@1', undefined, false, 'qr-code');
    await mockHandlers.session_request(null, {
      params: [{ peerMeta: { url: mockDappUrl } }],
    });
    await flushPromises();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (addTransaction as jest.Mock).mockResolvedValue({
      transactionMeta: { id: 'tx-id' },
      result: Promise.resolve('0xhash'),
    });
  });

  it('approves the v1 session with the selected account and chain id', () => {
    expect(mockApprovedSessions).toEqual([
      { chainId: 1, accounts: [mockApprovedAccount] },
    ]);
  });

  it('rejects a transaction from an account the session did not approve', async () => {
    const id = await sendTransaction({
      from: mockOtherAccount,
      chainId: '0x1',
    });

    expect(addTransaction).not.toHaveBeenCalled();
    expect(mockConnector.rejectRequest).toHaveBeenCalledWith(
      expect.objectContaining({ id }),
    );
  });

  it('rejects a transaction without a from address', async () => {
    const id = await sendTransaction({ chainId: '0x1' });

    expect(addTransaction).not.toHaveBeenCalled();
    expect(mockConnector.rejectRequest).toHaveBeenCalledWith(
      expect.objectContaining({ id }),
    );
  });

  it('rejects a transaction on a chain the session did not approve', async () => {
    const id = await sendTransaction({
      from: mockApprovedAccount,
      chainId: '0x89',
    });

    expect(addTransaction).not.toHaveBeenCalled();
    expect(mockConnector.rejectRequest).toHaveBeenCalledWith(
      expect.objectContaining({ id }),
    );
  });

  it.each([
    ['hex chain id', '0x1'],
    ['numeric chain id', 1],
    ['no chain id', undefined],
  ])(
    'submits a matching transaction with a %s and does not use permission grants',
    async (_, chainId) => {
      const id = await sendTransaction({
        from: mockApprovedAccount.toUpperCase().replace('0X', '0x'),
        chainId,
      });

      expect(checkActiveAccountAndChainId).not.toHaveBeenCalled();
      expect(addTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ from: expect.any(String) }),
        expect.objectContaining({ networkClientId: 'mainnet' }),
      );
      expect(mockConnector.approveRequest).toHaveBeenCalledWith({
        id,
        result: '0xhash',
      });
      expect(mockConnector.rejectRequest).not.toHaveBeenCalled();
    },
  );
});
