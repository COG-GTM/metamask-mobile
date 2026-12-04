/* eslint-disable import/no-namespace */
import * as AddressUtilsModule from '../../../util/address';
import * as NetworksUtilsModule from '../../../util/networks';
import * as TransactionsUtilsModule from '../../../util/transactions';
import Engine from '../../Engine';
import NotificationManager from '../../NotificationManager';
import approveTransaction from './approveTransaction';
import { addTransaction } from '../../../util/transaction-controller';
import { createMockInternalAccount } from '../../../util/test/accountsControllerTestUtils';

const MOCK_SENDER_ADDRESS = '0xMockSenderAddress';
const MOCK_NETWORK_CLIENT_ID = 'mockNetworkClientId';
const MOCK_TARGET_ADDRESS = '0xTargetAddress';

const MOCK_INTERNAL_ACCOUNT = createMockInternalAccount(
  MOCK_SENDER_ADDRESS,
  'Account 1',
);

jest.mock('../../../util/networks');
jest.mock('../../../util/transactions');
jest.mock('../../../util/address');
jest.mock('../../Engine', () => ({
  context: {
    NetworkController: {
      setProviderType: jest.fn(),
      findNetworkClientIdByChainId: jest.fn(),
      state: { selectedNetworkClientId: 'selectedNetworkClientId' },
    },
    PreferencesController: {
      state: { selectedAddress: MOCK_SENDER_ADDRESS },
    },
    TransactionController: {
      addTransaction: jest.fn(),
    },
    AccountsController: {
      internalAccounts: MOCK_INTERNAL_ACCOUNT,
      getSelectedAccount: jest.fn(() => MOCK_INTERNAL_ACCOUNT),
    },
  },
}));
jest.mock('../../NotificationManager');
jest.mock('../../../../locales/i18n', () => ({
  strings: jest.fn().mockImplementation((key) => key),
}));
jest.mock('../../../util/transaction-controller', () => ({
  __esModule: true,
  addTransaction: jest.fn(),
}));

const mockEthUrl = {
  parameters: { uint256: '123', address: '0xMockAddress' },
  target_address: MOCK_TARGET_ADDRESS,
  chain_id: '1',
};
const mockDeeplinkManager = {
  navigation: {
    navigate: jest.fn(),
  },
};

const mockOrigin = 'testOrigin';

describe('approveTransaction', () => {
  const spyGetNetworkTypeById = jest.spyOn(
    NetworksUtilsModule,
    'getNetworkTypeById',
  );

  const spyGenerateApproveData = jest.spyOn(
    TransactionsUtilsModule,
    'generateApprovalData',
  );

  const spySetProviderType = jest.spyOn(
    Engine.context.NetworkController,
    'setProviderType',
  );

  const spyFindNetworkClientIdByChainId = jest.spyOn(
    Engine.context.NetworkController,
    'findNetworkClientIdByChainId',
  );

  const spyAddTransaction = addTransaction as jest.Mock;

  const spyGetAddress = jest.spyOn(AddressUtilsModule, 'getAddress');

  const spyShowSimpleNotification = jest.spyOn(
    NotificationManager,
    'showSimpleNotification',
  );

  beforeEach(() => {
    jest.clearAllMocks();

    spyGetNetworkTypeById.mockReturnValue('fakeNetworkType');
    spyGenerateApproveData.mockReturnValue('fakeApproveData');
    spyFindNetworkClientIdByChainId.mockReturnValue(MOCK_NETWORK_CLIENT_ID);
    spyGetAddress.mockResolvedValue('0xMockAddress');
  });

  it('does not switch the globally selected network', async () => {
    await approveTransaction({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spySetProviderType).not.toHaveBeenCalled();
    expect(spyGetNetworkTypeById).not.toHaveBeenCalled();
  });

  it('resolves the network client for the requested chain id', async () => {
    await approveTransaction({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyFindNetworkClientIdByChainId).toHaveBeenCalledWith('0x1');
  });

  it('uses the selected network client when no chain id is provided', async () => {
    await approveTransaction({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: { ...mockEthUrl, chain_id: undefined } as any,
      origin: mockOrigin,
    });

    expect(spyFindNetworkClientIdByChainId).not.toHaveBeenCalled();
    expect(spyAddTransaction).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ networkClientId: 'selectedNetworkClientId' }),
    );
  });

  it('calls generateApprovalData with the correct parameters', async () => {
    spyGetAddress.mockResolvedValue('0xMockAddress');

    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyGenerateApproveData).toHaveBeenCalledWith({
      spender: '0xMockAddress',
      value: '7b',
    });
  });

  it('should call addTransaction with the correct parameters', async () => {
    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyAddTransaction).toHaveBeenCalledWith(
      {
        to: MOCK_TARGET_ADDRESS,
        from: MOCK_SENDER_ADDRESS,
        value: '0x0',
        data: 'fakeApproveData',
      },
      {
        deviceConfirmedOn: 'metamask_mobile',
        networkClientId: MOCK_NETWORK_CLIENT_ID,
        origin: mockOrigin,
      },
    );
  });

  it('should call getAddress with the correct parameters', async () => {
    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyGetAddress).toHaveBeenCalledWith(
      mockEthUrl.parameters?.address as string,
      mockEthUrl.chain_id,
    );
  });

  it('should call showSimpleNotification with the correct parameters if the spender address is invalid', async () => {
    spyGetAddress.mockResolvedValue('');

    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyShowSimpleNotification).toHaveBeenCalledWith({
      status: 'simple_notification_rejected',
      duration: 5000,
      title: 'transaction.invalid_recipient',
      description: 'transaction.invalid_recipient_description',
    });
  });

  it('should call navigate with the correct parameters if the spender address is invalid', async () => {
    spyGetAddress.mockResolvedValue('');

    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(mockDeeplinkManager.navigation.navigate).toHaveBeenCalledWith(
      'WalletView',
    );
  });

  it('should not call showSimpleNotification if the spender address is valid', async () => {
    spyGetAddress.mockResolvedValue('0xMockAddress');

    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyShowSimpleNotification).not.toHaveBeenCalled();
  });

  it('should not call navigate if the spender address is valid', async () => {
    spyGetAddress.mockResolvedValue('0xMockAddress');

    await approveTransaction({
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(mockDeeplinkManager.navigation.navigate).not.toHaveBeenCalled();
  });

  it('should throw an error if the uint256 parameter is not a number', async () => {
    const mockEthUrlWithInvalidUint256 = {
      ...mockEthUrl,
      parameters: { uint256: 'invalidUint256', address: '0xMockAddress' },
    };

    await expect(
      approveTransaction({
        // TODO: Replace "any" with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        deeplinkManager: mockDeeplinkManager as any,
        // TODO: Replace "any" with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ethUrl: mockEthUrlWithInvalidUint256 as any,
        origin: mockOrigin,
      }),
    ).rejects.toThrow('The parameter uint256 should be a number');
  });

  it('should throw an error if the uint256 parameter is not an integer', async () => {
    const mockEthUrlWithInvalidUint256 = {
      ...mockEthUrl,
      parameters: { uint256: '1.23', address: '0xMockAddress' },
    };

    await expect(
      approveTransaction({
        // TODO: Replace "any" with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        deeplinkManager: mockDeeplinkManager as any,
        // TODO: Replace "any" with type
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ethUrl: mockEthUrlWithInvalidUint256 as any,
        origin: mockOrigin,
      }),
    ).rejects.toThrow('The parameter uint256 should be an integer');
  });

  it('rejects without switching network or adding a transaction for an unknown chain id', async () => {
    spyFindNetworkClientIdByChainId.mockImplementation(() => {
      throw new Error('Invalid chain ID "0x539"');
    });

    await expect(
      approveTransaction({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        deeplinkManager: mockDeeplinkManager as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ethUrl: { ...mockEthUrl, chain_id: '1337' } as any,
        origin: mockOrigin,
      }),
    ).rejects.toThrow('Invalid chain ID');

    expect(spySetProviderType).not.toHaveBeenCalled();
    expect(spyAddTransaction).not.toHaveBeenCalled();
  });

  it('does not add a transaction if the spender address is invalid', async () => {
    spyGetAddress.mockResolvedValue('');

    await approveTransaction({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      deeplinkManager: mockDeeplinkManager as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ethUrl: mockEthUrl as any,
      origin: mockOrigin,
    });

    expect(spyGenerateApproveData).not.toHaveBeenCalled();
    expect(spyAddTransaction).not.toHaveBeenCalled();
    expect(spySetProviderType).not.toHaveBeenCalled();
  });
});
