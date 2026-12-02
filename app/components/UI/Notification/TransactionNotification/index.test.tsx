import React from 'react';
import { Provider } from 'react-redux';
import { createStore, AnyAction } from 'redux';
import { act, render } from '@testing-library/react-native';
import TransactionNotification from './';
import decodeTransaction from '../../TransactionElement/utils';
import { backgroundState } from '../../../../util/test/initial-root-state';

jest.mock('../../TransactionElement/utils', () => ({
  __esModule: true,
  default: jest.fn(),
}));
const mockBaseNotification = jest.fn();
jest.mock('../BaseNotification', () => (props: unknown) => {
  mockBaseNotification(props);
  return null;
});
jest.mock('react-native-elevated-view', () => {
  const { View } = jest.requireActual('react-native');
  return View;
});
jest.mock('../../TransactionElement/TransactionDetails', () => () => null);
jest.mock(
  '../../TransactionActionModal/TransactionActionContent',
  () => () => null,
);
jest.mock('../../ActionModal/ActionContent', () => () => null);

const mockDecodeTransaction = decodeTransaction as jest.Mock;

const NOTIFIED_TX_ID = 'notified-tx';

const notifiedTx = {
  id: NOTIFIED_TX_ID,
  status: 'submitted',
  chainId: '0x1',
  hash: '0xabc',
  txParams: {
    from: '0x0000000000000000000000000000000000000001',
    to: '0x0000000000000000000000000000000000000002',
    value: '0x1',
    gasPrice: '0x3b9aca00',
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type State = any;

const buildState = (
  transactions: unknown[],
  overrides: Record<string, unknown> = {},
): State => ({
  settings: { primaryCurrency: 'ETH', showFiatOnTestnets: true },
  collectibles: {},
  engine: {
    backgroundState: {
      ...backgroundState,
      TransactionController: {
        ...backgroundState.TransactionController,
        transactions,
      },
      ...overrides,
    },
  },
});

const renderNotification = (initialState: State) => {
  const store = createStore(
    (state: State, action: AnyAction) =>
      action.type === 'REPLACE_STATE' ? action.state : state,
    initialState,
  );
  const props = {
    currentNotification: {
      status: 'pending',
      transaction: { id: NOTIFIED_TX_ID },
    },
    notificationAnimated: { value: 0 },
    animatedTimingStart: jest.fn(),
    onClose: jest.fn(),
    isInBrowserView: false,
  };
  const utils = render(
    <Provider store={store}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <TransactionNotification {...(props as any)} />
    </Provider>,
  );
  const replaceState = async (state: State) => {
    await act(async () => {
      store.dispatch({ type: 'REPLACE_STATE', state });
    });
  };
  const rerenderWithNotification = async (txId: string) => {
    await act(async () => {
      utils.rerender(
        <Provider store={store}>
          <TransactionNotification
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {...({
              ...props,
              currentNotification: {
                ...props.currentNotification,
                transaction: { id: txId },
              },
            } as any)}
          />
        </Provider>,
      );
    });
  };
  return { ...utils, replaceState, rerenderWithNotification };
};

const flush = () => act(async () => undefined);

describe('TransactionNotification', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockDecodeTransaction.mockReset();
    mockBaseNotification.mockReset();
    mockDecodeTransaction.mockResolvedValue([
      { notificationKey: 'sent', actionKey: 'Sent' },
      {},
    ]);
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('decodes the notified transaction once on mount', async () => {
    renderNotification(buildState([notifiedTx]));
    await flush();

    expect(mockDecodeTransaction).toHaveBeenCalledTimes(1);
    expect(mockDecodeTransaction.mock.calls[0][0].tx).toBe(notifiedTx);
  });

  it('does not re-decode on store updates that leave the notified transaction unchanged', async () => {
    const { replaceState } = renderNotification(buildState([notifiedTx]));
    await flush();
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(1);

    // New transactions array (another tx was added) but the same notified tx object.
    const otherTx = { ...notifiedTx, id: 'other-tx', hash: '0xdef' };
    await replaceState(buildState([otherTx, notifiedTx]));

    // Balance polling update for an unrelated slice.
    await replaceState(
      buildState([otherTx, notifiedTx], {
        AccountTrackerController: {
          ...backgroundState.AccountTrackerController,
          accountsByChainId: {
            '0x1': {
              '0x0000000000000000000000000000000000000001': {
                balance: '0x123',
              },
            },
          },
        },
      }),
    );

    // swapsTransactions / smartTransactions fallbacks must stay referentially stable.
    await replaceState(buildState([otherTx, notifiedTx]));

    expect(mockDecodeTransaction).toHaveBeenCalledTimes(1);
  });

  it('re-decodes when the notified transaction object changes', async () => {
    const { replaceState } = renderNotification(buildState([notifiedTx]));
    await flush();

    const confirmedTx = { ...notifiedTx, status: 'confirmed' };
    await replaceState(buildState([confirmedTx]));

    expect(mockDecodeTransaction).toHaveBeenCalledTimes(2);
    expect(mockDecodeTransaction.mock.calls[1][0].tx).toBe(confirmedTx);
  });

  it('ignores a stale decode that resolves after a newer one', async () => {
    let resolveFirstDecode: (value: unknown) => void = () => undefined;
    mockDecodeTransaction
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstDecode = resolve;
          }),
      )
      .mockResolvedValueOnce([{ notificationKey: 'confirmed-title' }, {}]);

    const { replaceState } = renderNotification(buildState([notifiedTx]));
    await flush();

    const confirmedTx = { ...notifiedTx, status: 'confirmed' };
    await replaceState(buildState([confirmedTx]));
    await flush();

    await act(async () => {
      resolveFirstDecode([{ notificationKey: 'stale-title' }, {}]);
    });

    const { calls } = mockBaseNotification.mock;
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(2);
    expect(calls[calls.length - 1][0].data.title).toBe('confirmed-title');
  });

  it('applies an older decode that resolves while a newer one is pending', async () => {
    let resolveFirstDecode: (value: unknown) => void = () => undefined;
    mockDecodeTransaction
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstDecode = resolve;
          }),
      )
      .mockImplementationOnce(() => new Promise(() => undefined));

    const { replaceState } = renderNotification(buildState([notifiedTx]));
    await flush();

    const confirmedTx = { ...notifiedTx, status: 'confirmed' };
    await replaceState(buildState([confirmedTx]));
    await flush();

    await act(async () => {
      resolveFirstDecode([{ notificationKey: 'first-title' }, {}]);
    });

    const { calls } = mockBaseNotification.mock;
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(2);
    expect(calls[calls.length - 1][0].data.title).toBe('first-title');
  });

  it('drops a decode for a previous notification once the notification changes', async () => {
    let resolveFirstDecode: (value: unknown) => void = () => undefined;
    mockDecodeTransaction
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstDecode = resolve;
          }),
      )
      .mockImplementationOnce(() => new Promise(() => undefined));

    const secondTx = { ...notifiedTx, id: 'second-tx', hash: '0xdef' };
    const { rerenderWithNotification } = renderNotification(
      buildState([notifiedTx, secondTx]),
    );
    await flush();

    await rerenderWithNotification('second-tx');
    await flush();

    await act(async () => {
      resolveFirstDecode([{ notificationKey: 'first-title' }, {}]);
    });

    const { calls } = mockBaseNotification.mock;
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(2);
    expect(mockDecodeTransaction.mock.calls[1][0].tx).toBe(secondTx);
    expect(calls[calls.length - 1][0].data.title).not.toBe('first-title');
  });

  it('drops a decode for a previous notification when the new transaction is not in the store', async () => {
    let resolveFirstDecode: (value: unknown) => void = () => undefined;
    mockDecodeTransaction.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirstDecode = resolve;
        }),
    );

    const { rerenderWithNotification } = renderNotification(
      buildState([notifiedTx]),
    );
    await flush();

    await rerenderWithNotification('missing-tx');
    await flush();

    await act(async () => {
      resolveFirstDecode([{ notificationKey: 'first-title' }, {}]);
    });

    const { calls } = mockBaseNotification.mock;
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(1);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[calls.length - 1][0].data.title).not.toBe('first-title');
  });

  it('re-decodes when smart transactions for the chain change', async () => {
    const { replaceState } = renderNotification(buildState([notifiedTx]));
    await flush();
    expect(mockDecodeTransaction).toHaveBeenCalledTimes(1);

    // decodeSwapsTx looks up the stx by tx hash to find swap metadata keyed by stx uuid.
    await replaceState(
      buildState([notifiedTx], {
        SmartTransactionsController: {
          ...backgroundState.SmartTransactionsController,
          smartTransactionsState: {
            ...backgroundState.SmartTransactionsController
              .smartTransactionsState,
            smartTransactions: {
              '0x1': [{ uuid: 'stx-uuid', txHash: notifiedTx.hash }],
            },
          },
        },
      }),
    );

    expect(mockDecodeTransaction).toHaveBeenCalledTimes(2);
  });

  it('does not decode when the notified transaction is not in the store', async () => {
    renderNotification(buildState([]));
    await flush();

    expect(mockDecodeTransaction).not.toHaveBeenCalled();
  });
});
