import RNWalletConnect from '@walletconnect/client';
import Engine from '../Engine';
import { ApprovalTypes } from '../../core/RPCMethods/RPCMethodMiddleware';
import { flushPromises } from '../../util/test/utils';

const mockDappHost = 'metamask.io';
const mockDappUrl = `https://${mockDappHost}`;
const mockAutoSign = false;
const mockRedirectUrl = `${mockDappUrl}/redirect`;
const mockDappOrigin = 'origin';
const mockRandomId = '139404b0-1dd2-11b2-b040-cb962b38df0e';
const mockSelectedAddress = '0xc4955c0d639d99699bfd7ec54d9fafee40e4d272';
const mockSessionRequest = {
  params: [
    {
      peerMeta: {
        url: mockDappUrl,
      },
    },
  ],
};
jest.mock('@walletconnect/client');
jest.mock('../Engine', () => ({
  context: {
    KeyringController: {
      isUnlocked: jest.fn().mockReturnValueOnce(true),
    },
    ApprovalController: {
      add: jest.fn(),
    },
    AccountsController: {
      getSelectedAccount: jest.fn(() => ({ address: mockSelectedAddress })),
    },
    NetworkController: {
      findNetworkClientIdByChainId: jest.fn(),
    },
  },
}));
jest.mock('../RPCMethods/RPCMethodMiddleware', () => ({
  ...jest.requireActual('../RPCMethods/RPCMethodMiddleware'),
  checkActiveAccountAndChainId: jest.fn(),
}));
jest.mock('../../util/transaction-controller', () => ({
  addTransaction: jest.fn(),
}));
jest.mock('../NativeModules', () => ({
  Minimizer: { goBack: jest.fn() },
}));
const MockEngine = jest.mocked(Engine);
jest.mock('uuid', () => ({
  v1: jest.fn(() => mockRandomId),
}));

describe('WalletConnect', () => {
  const walletConnectorSessionRequestCallbackMock = jest
    .fn()
    .mockImplementationOnce((_, callback) => {
      callback(null, mockSessionRequest);
    });
  const walletConnectorRejectSessionMock = jest.fn();

  jest
    .spyOn(RNWalletConnect.prototype, 'on')
    .mockImplementation(walletConnectorSessionRequestCallbackMock);
  jest
    .spyOn(RNWalletConnect.prototype, 'rejectSession')
    .mockImplementation(walletConnectorRejectSessionMock);

  afterEach(() => {
    // Reset WalletConnect
    jest.resetModules();
  });

  it('should add new approval when new wallet connect session requested', async () => {
    // eslint-disable-next-line
    const WalletConnect = require('./WalletConnect').default;
    const expectedApprovalRequest = {
      id: mockRandomId,
      origin: mockDappHost,
      requestData: {
        autosign: mockAutoSign,
        peerMeta: {
          url: mockDappUrl,
        },
        redirectUrl: mockRedirectUrl,
        requestOriginatedFrom: mockDappOrigin,
      },
      type: ApprovalTypes.WALLET_CONNECT,
    };

    const spyApprovalControllerAdd = jest.spyOn(
      Engine.context.ApprovalController,
      'add',
    );

    // Initialize WalletConnect
    await WalletConnect.init();

    // WalletConnect.newSession will reproduce the same behavior as the DeeplinkHandler
    // See app/core/DeeplinkManager.js, then walletConnectorSessionRequestCallbackMock will be picked up immediately
    await WalletConnect.newSession(
      'URI',
      mockRedirectUrl,
      mockAutoSign,
      'origin',
    );

    await flushPromises();

    expect(spyApprovalControllerAdd).toHaveBeenCalled();
    expect(spyApprovalControllerAdd).toHaveBeenCalledWith(
      expectedApprovalRequest,
    );
  });
  it('should call rejectSession when user rejects wallet connect session', async () => {
    // eslint-disable-next-line
    const WalletConnect = require('./WalletConnect').default;
    MockEngine.context.ApprovalController.add.mockRejectedValueOnce(
      new Error('Test error'),
    );

    await WalletConnect.init();
    await WalletConnect.newSession(
      'URI',
      mockRedirectUrl,
      mockAutoSign,
      'origin',
    );

    await flushPromises();

    expect(walletConnectorRejectSessionMock).toHaveBeenCalled();
  });
});

describe('WalletConnect v1 eth_sendTransaction', () => {
  it('does not add the transaction when the account/chain check rejects', async () => {
    jest.resetModules();
    /* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */
    const FreshRNWalletConnect = require('@walletconnect/client').default;
    const FreshEngine = require('../Engine');
    const {
      checkActiveAccountAndChainId,
    } = require('../RPCMethods/RPCMethodMiddleware');
    const { addTransaction } = require('../../util/transaction-controller');
    const WalletConnect = require('./WalletConnect').default;
    /* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */

    const handlers: Record<
      string,
      (error: unknown, payload: unknown) => Promise<void>
    > = {};
    jest
      .spyOn(FreshRNWalletConnect.prototype, 'on')
      .mockImplementation((...args: unknown[]) => {
        const [event, callback] = args as [
          string,
          (error: unknown, payload: unknown) => Promise<void>,
        ];
        handlers[event] = callback;
      });
    const rejectRequestMock = jest
      .spyOn(FreshRNWalletConnect.prototype, 'rejectRequest')
      .mockImplementation(() => undefined);
    const guardError = new Error(
      'Invalid parameters: active chainId is different than the one provided.',
    );
    checkActiveAccountAndChainId.mockImplementationOnce(() => {
      const rejection = Promise.reject(guardError);
      // Keep an un-awaited rejection from crashing the test runner so the
      // assertions below report the missing await instead.
      rejection.catch(() => undefined);
      return rejection;
    });

    await WalletConnect.newSession('URI', undefined, false, 'origin');
    const [connector] = WalletConnect.connectors();
    Object.defineProperty(connector.walletConnector, 'session', {
      value: { peerMeta: { url: mockDappUrl } },
    });
    connector.backgroundBridge = { hostname: mockDappHost };

    await handlers.call_request(null, {
      id: 1,
      method: 'eth_sendTransaction',
      params: [
        { from: mockSelectedAddress, to: mockSelectedAddress, chainId: '0x89' },
      ],
    });

    expect(checkActiveAccountAndChainId).toHaveBeenCalledWith(
      expect.objectContaining({
        address: mockSelectedAddress,
        chainId: '0x89',
        isWalletConnect: true,
      }),
    );
    expect(
      FreshEngine.context.NetworkController.findNetworkClientIdByChainId,
    ).not.toHaveBeenCalled();
    expect(addTransaction).not.toHaveBeenCalled();
    expect(rejectRequestMock).toHaveBeenCalledWith({
      id: 1,
      error: guardError,
    });
  });
});
