import React from 'react';
import renderWithProvider from '../../../util/test/renderWithProvider';
import DrawerView from './';

import { backgroundState } from '../../../util/test/initial-root-state';
import { MOCK_ACCOUNTS_CONTROLLER_STATE } from '../../../util/test/accountsControllerTestUtils';

import { act, fireEvent } from '@testing-library/react-native';
import Modal from 'react-native-modal';
import DeeplinkManager from '../../../core/DeeplinkManager/SharedDeeplinkManager';

jest.mock('react-native-share', () => ({
  open: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../core/ClipboardManager', () => ({
  setString: jest.fn(() => Promise.resolve()),
}));

const mockInitialState = {
  engine: {
    backgroundState: {
      ...backgroundState,
      AccountsController: MOCK_ACCOUNTS_CONTROLLER_STATE,
    },
  },
};

jest.mock('../../../core/DeeplinkManager/SharedDeeplinkManager', () => ({
  getPendingDeeplink: jest.fn(() => null),
  expireDeeplink: jest.fn(),
  parse: jest.fn(),
}));

jest.mock('../../../util/ENSUtils', () => ({
  ...jest.requireActual('../../../util/ENSUtils'),
  doENSReverseLookup: jest.fn(() => Promise.resolve(undefined)),
}));

const mockGetTotalEvmFiatAccountBalance = jest.fn(() => ({
  ethFiat: 0,
  tokenFiat: 0,
}));

jest.mock('../../../core/Engine', () => {
  const { MOCK_ACCOUNTS_CONTROLLER_STATE: mockAccountsControllerState } =
    jest.requireActual('../../../util/test/accountsControllerTestUtils');
  return {
    getTotalEvmFiatAccountBalance: () => mockGetTotalEvmFiatAccountBalance(),
    context: {
      KeyringController: {
        state: {
          keyrings: [],
        },
      },
      AccountsController: {
        ...mockAccountsControllerState,
        state: mockAccountsControllerState,
      },
    },
  };
});

describe('DrawerView - Extended Coverage', () => {
  const navigationMock = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    replace: jest.fn(),
    dangerouslyGetState: jest.fn(() => ({ routes: [{ name: 'Home' }] })),
  };
  const metricsMock = {
    trackEvent: jest.fn(),
    createEventBuilder: jest.fn(() => ({
      addProperties: jest.fn(() => ({
        build: jest.fn(() => ({})),
      })),
      build: jest.fn(() => ({})),
    })),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = {
    navigation: navigationMock,
    providerConfig: {
      type: 'mainnet',
      ticker: 'ETH',
      rpcUrl: 'https://rpc.example.com',
    },
    accounts: {},
    selectedInternalAccount: {
      address: '0x123',
      metadata: { name: 'Account 1' },
    },
    currentCurrency: 'USD',
    keyrings: [],
    toggleNetworkModal: jest.fn(),
    showAlert: jest.fn(),
    networkModalVisible: false,
    newAssetTransaction: jest.fn(),
    passwordSet: true,
    wizard: {},
    ticker: 'ETH',
    networkConfigurations: {},
    tokens: [],
    tokenBalances: {},
    collectibles: [],
    seedphraseBackedUp: true,
    currentRoute: 'Home',
    switchedNetwork: {},
    protectWalletModalVisible: jest.fn(),
    onboardNetworkAction: jest.fn(),
    networkSwitched: jest.fn(),
    infoNetworkModalVisible: false,
    toggleInfoNetworkModal: jest.fn(),
    onCloseDrawer: jest.fn(),
    metrics: metricsMock,
    chainId: '1',
  };

  it('renders correctly (snapshot)', () => {
    const { toJSON } = renderWithProvider(
      <DrawerView navigation={{ goBack: () => null }} />,
      {
        state: mockInitialState,
      },
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('handles onSend correctly', async () => {
    const { getByTestId } = renderWithProvider(<DrawerView {...props} />, {
      state: mockInitialState,
    });
    const sendButton = getByTestId('drawer-send-button');
    fireEvent.press(sendButton);
    expect(navigationMock.navigate).toHaveBeenCalledWith('SendFlowView');
  });

  it('calls openAccountSelector and tracks the event', () => {
    const { getByTestId } = renderWithProvider(<DrawerView {...props} />, {
      state: mockInitialState,
    });
    const identicon = getByTestId('navbar-account-identicon');
    fireEvent.press(identicon);
    expect(navigationMock.navigate).toHaveBeenCalled();
  });

  it('handles onReceive correctly', () => {
    const { getByTestId } = renderWithProvider(<DrawerView {...props} />, {
      state: mockInitialState,
    });
    const receiveButton = getByTestId('drawer-receive-button');
    fireEvent.press(receiveButton);
    expect(navigationMock.navigate).toHaveBeenCalledWith('QRTabSwitcher', {
      disableTabber: true,
      initialScreen: 1,
    });
  });

  describe('when hidden (isVisible=false)', () => {
    beforeEach(() => {
      mockGetTotalEvmFiatAccountBalance.mockClear();
    });

    const buildState = (user: {
      passwordSet: boolean;
      seedphraseBackedUp: boolean;
    }) => ({
      ...mockInitialState,
      user,
    });

    it('does not render the drawer panel or compute the fiat balance', () => {
      const { getByTestId, queryByTestId } = renderWithProvider(
        <DrawerView {...props} isVisible={false} />,
        {
          state: buildState({ passwordSet: true, seedphraseBackedUp: true }),
        },
      );
      expect(getByTestId('drawer-screen')).toBeTruthy();
      expect(queryByTestId('drawer-send-button')).toBeNull();
      expect(queryByTestId('navbar-account-identicon')).toBeNull();
      expect(mockGetTotalEvmFiatAccountBalance).not.toHaveBeenCalled();
    });

    it('computes the fiat balance when the protect-wallet check needs it', () => {
      renderWithProvider(<DrawerView {...props} isVisible={false} />, {
        state: buildState({ passwordSet: true, seedphraseBackedUp: false }),
      });
      expect(mockGetTotalEvmFiatAccountBalance).toHaveBeenCalledTimes(1);
    });

    it('still shows the protect wallet modal when the wallet holds funds', async () => {
      mockGetTotalEvmFiatAccountBalance.mockReturnValue({
        ethFiat: 10,
        tokenFiat: 0,
      });
      const { rerender, UNSAFE_getAllByType } = renderWithProvider(
        <DrawerView {...props} isVisible={false} />,
        {
          state: buildState({ passwordSet: true, seedphraseBackedUp: false }),
        },
      );
      const getProtectModal = () =>
        UNSAFE_getAllByType(
          Modal as unknown as React.ComponentType<{
            isVisible?: boolean;
            animationInTiming?: number;
          }>,
        ).find((modal) => modal.props.animationInTiming === 600);
      expect(getProtectModal()?.props.isVisible).toBeFalsy();

      rerender(<DrawerView {...props} isVisible={false} chainId="0x1" />);

      expect(getProtectModal()?.props.isVisible).toBe(true);

      const getPendingDeeplink = jest.mocked(
        DeeplinkManager.getPendingDeeplink,
      );
      await act(async () => undefined);
      getPendingDeeplink.mockClear();
      rerender(<DrawerView {...props} isVisible chainId="0x1" />);
      rerender(<DrawerView {...props} isVisible={false} chainId="0x1" />);
      await act(async () => undefined);

      expect(getProtectModal()?.props.isVisible).toBe(true);
      // componentDidUpdate (protect-wallet impression, deeplinks) skips visibility-only updates
      expect(getPendingDeeplink).not.toHaveBeenCalled();
      mockGetTotalEvmFiatAccountBalance.mockReturnValue({
        ethFiat: 0,
        tokenFiat: 0,
      });
    });

    it('renders the drawer panel and fiat balance again once visible', () => {
      const { rerender, queryByTestId, getByTestId } = renderWithProvider(
        <DrawerView {...props} isVisible={false} />,
        {
          state: buildState({ passwordSet: true, seedphraseBackedUp: true }),
        },
      );
      expect(queryByTestId('drawer-send-button')).toBeNull();
      rerender(<DrawerView {...props} isVisible />);
      expect(getByTestId('drawer-send-button')).toBeTruthy();
      expect(mockGetTotalEvmFiatAccountBalance).toHaveBeenCalled();
    });
  });
});
