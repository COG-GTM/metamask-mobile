import React from 'react';
import type { ParamListBase } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { InteractionManager } from 'react-native';
import { act } from '@testing-library/react-native';
import { TransactionType } from '@metamask/transaction-controller';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import { MOCK_ACCOUNTS_CONTROLLER_STATE } from '../../../util/test/accountsControllerTestUtils';
import { updateBgState } from '../../../core/redux/slices/engine';
import { sortTransactions } from '../../../util/activity';
import Asset from './';

const MOCK_FROM = '0xC4966c0D659D99699BFD7EB54D8fafEE40e4a756';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockEngineState: Record<string, any> = {};

jest.mock('../../../core/Engine', () => ({
  context: {
    KeyringController: {
      state: { keyrings: [] },
    },
  },
  controllerMessenger: { subscribe: jest.fn() },
  get state() {
    return mockEngineState;
  },
}));

jest.mock('../../../util/activity', () => {
  const actual = jest.requireActual('../../../util/activity');
  return {
    ...actual,
    sortTransactions: jest.fn(actual.sortTransactions),
  };
});

const mockTransactionsProps = jest.fn();
jest.mock('../../UI/Transactions', () => (props: unknown) => {
  mockTransactionsProps(props);
  return null;
});

jest.mock('@metamask/swaps-controller/', () => ({
  ...jest.requireActual('@metamask/swaps-controller/'),
  swapsUtils: {
    ...jest.requireActual('@metamask/swaps-controller/').swapsUtils,
    fetchSwapsFeatureFlags: jest.fn().mockResolvedValue(null),
  },
}));

const mockSwapsTransactions = {};

const buildTx = (id: string, time: number, hash: string) => ({
  id,
  time,
  hash,
  txParams: {
    from: MOCK_FROM,
    to: '0x0000000000000000000000000000000000000000',
  },
  status: 'confirmed',
  chainId: '0x1',
  networkID: '0x1',
  type: TransactionType.simpleSend,
});

const buildState = (transactions: unknown[]) => ({
  swaps: { '0x1': { isLive: true }, hasOnboarded: false, isLive: true },
  fiatOrders: { networks: [] },
  inpageProvider: { networkId: '0x1' },
  engine: {
    backgroundState: {
      ...backgroundState,
      AccountsController: MOCK_ACCOUNTS_CONTROLLER_STATE,
      CurrencyRateController: {
        ...backgroundState.CurrencyRateController,
        currentCurrency: 'usd',
      },
      TransactionController: {
        transactions,
        swapsTransactions: mockSwapsTransactions,
      },
    },
  },
});

let pendingInteractions: (() => void)[] = [];

const mockNavigation = {
  setOptions: jest.fn(),
} as Partial<
  StackNavigationProp<ParamListBase>
> as StackNavigationProp<ParamListBase>;

const renderAsset = (transactions: unknown[]) => {
  pendingInteractions = [];
  const result = renderWithProvider(
    <Asset
      navigation={mockNavigation}
      route={{
        params: {
          symbol: 'ETH',
          address: '',
          isETH: true,
          chainId: '0x1',
        },
      }}
    />,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { state: buildState(transactions) as any },
  );
  act(() => {
    pendingInteractions.forEach((callback) => callback());
  });
  return result;
};

const lastTransactionsProps = () =>
  mockTransactionsProps.mock.calls[
    mockTransactionsProps.mock.calls.length - 1
  ][0];

const updateControllerState = (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  store: { dispatch: (action: any) => void },
  key: string,
  value: unknown,
) => {
  mockEngineState[key] = value;
  act(() => {
    store.dispatch(updateBgState({ key }));
  });
};

describe('Asset transaction normalization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(InteractionManager, 'runAfterInteractions')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .mockImplementation((callback: any) => {
        pendingInteractions.push(callback);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return { cancel: jest.fn() } as any;
      });
  });

  it('does not re-normalize transactions on currency and exchange-rate updates', () => {
    const { store } = renderAsset([buildTx('a', 2, '0xa')]);
    expect(lastTransactionsProps().transactions).toHaveLength(1);
    const normalizationsAfterMount =
      jest.mocked(sortTransactions).mock.calls.length;

    updateControllerState(store, 'CurrencyRateController', {
      ...backgroundState.CurrencyRateController,
      currentCurrency: 'eur',
      currencyRates: {
        ETH: {
          conversionDate: 1,
          conversionRate: 1234,
          usdConversionRate: null,
        },
      },
    });

    expect(lastTransactionsProps().currentCurrency).toBe('eur');
    expect(lastTransactionsProps().conversionRate).toBe(1234);
    expect(sortTransactions).toHaveBeenCalledTimes(normalizationsAfterMount);
    expect(lastTransactionsProps().transactions).toHaveLength(1);
  });

  it('restores its account-import divider flags on currency-only updates', () => {
    const { store } = renderAsset([buildTx('a', 2, '0xa')]);
    const normalizationsAfterMount =
      jest.mocked(sortTransactions).mock.calls.length;
    const [tx] = lastTransactionsProps().transactions;
    expect(tx.insertImportTime).toBe(true);

    tx.insertImportTime = false;
    updateControllerState(store, 'CurrencyRateController', {
      ...backgroundState.CurrencyRateController,
      currentCurrency: 'eur',
    });

    expect(tx.insertImportTime).toBe(true);
    expect(sortTransactions).toHaveBeenCalledTimes(normalizationsAfterMount);
  });

  it('re-normalizes when the transactions change', () => {
    const { store } = renderAsset([buildTx('a', 2, '0xa')]);
    const normalizationsAfterMount =
      jest.mocked(sortTransactions).mock.calls.length;

    updateControllerState(store, 'TransactionController', {
      transactions: [buildTx('a', 2, '0xa'), buildTx('b', 3, '0xb')],
      swapsTransactions: mockSwapsTransactions,
    });

    expect(jest.mocked(sortTransactions).mock.calls.length).toBeGreaterThan(
      normalizationsAfterMount,
    );
    expect(
      lastTransactionsProps().transactions.map((tx: { id: string }) => tx.id),
    ).toEqual(['b', 'a']);
  });

  it('keeps only the first transaction per id after sorting', () => {
    renderAsset([
      buildTx('a', 1, '0xold'),
      buildTx('b', 2, '0xb'),
      buildTx('a', 3, '0xnew'),
    ]);

    expect(
      lastTransactionsProps().transactions.map(
        (tx: { id: string; hash: string }) => `${tx.id}:${tx.hash}`,
      ),
    ).toEqual(['a:0xnew', 'b:0xb']);
  });
});
