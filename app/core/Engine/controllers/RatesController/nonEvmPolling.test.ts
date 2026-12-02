import { Messenger } from '@metamask/base-controller';
import {
  RatesController,
  RatesControllerMessenger,
} from '@metamask/assets-controllers';
import type {
  AccountsControllerState,
  AccountsControllerChangeEvent,
} from '@metamask/accounts-controller';
import type { InternalAccount } from '@metamask/keyring-internal-api';
import {
  createMockInternalAccount,
  MOCK_ACCOUNT_BIP122_P2WPKH,
  MOCK_ADDRESS_1,
  MOCK_SOLANA_ACCOUNT,
} from '../../../../util/test/accountsControllerTestUtils';
import type { BaseControllerMessenger } from '../../types';
import { hasNonEvmAccount, setupNonEvmRatesPolling } from './nonEvmPolling';

jest.mock('../../../../util/Logger', () => ({ error: jest.fn() }));

const POLL_INTERVAL = 180_000;
const evmAccount = createMockInternalAccount(MOCK_ADDRESS_1, 'Account 1');

const buildAccountsState = (
  accounts: InternalAccount[],
): AccountsControllerState => ({
  internalAccounts: {
    accounts: Object.fromEntries(accounts.map((a) => [a.id, a])),
    selectedAccount: accounts[0]?.id ?? '',
  },
});

const flushPromises = async () => {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
};

const setup = (initialAccounts: InternalAccount[]) => {
  const messenger = new Messenger<never, AccountsControllerChangeEvent>();
  let accountsState = buildAccountsState(initialAccounts);
  messenger.registerInitialEventPayload({
    eventType: 'AccountsController:stateChange',
    getPayload: () => [accountsState, []],
  });

  const fetchMultiExchangeRate = jest.fn().mockResolvedValue({
    btc: { usd: 1 },
    sol: { usd: 1 },
  });
  const ratesController = new RatesController({
    messenger: new Messenger().getRestricted({
      name: 'RatesController',
      allowedActions: [],
      allowedEvents: [],
    }) as unknown as RatesControllerMessenger,
    state: {},
    includeUsdRate: true,
    interval: POLL_INTERVAL,
    fetchMultiExchangeRate,
  });
  const startSpy = jest.spyOn(ratesController, 'start');
  const stopSpy = jest.spyOn(ratesController, 'stop');

  setupNonEvmRatesPolling(
    messenger as unknown as BaseControllerMessenger,
    ratesController,
    accountsState,
  );

  const setAccounts = (accounts: InternalAccount[]) => {
    accountsState = buildAccountsState(accounts);
    messenger.publish('AccountsController:stateChange', accountsState, []);
  };

  return {
    fetchMultiExchangeRate,
    ratesController,
    setAccounts,
    startSpy,
    stopSpy,
  };
};

describe('hasNonEvmAccount', () => {
  it('returns false for an empty list', () => {
    expect(hasNonEvmAccount([])).toBe(false);
  });

  it('returns false when all accounts are EVM accounts', () => {
    expect(hasNonEvmAccount([evmAccount])).toBe(false);
  });

  it.each([
    ['Bitcoin', MOCK_ACCOUNT_BIP122_P2WPKH],
    ['Solana', MOCK_SOLANA_ACCOUNT],
  ])('returns true when a %s account exists', (_, account) => {
    expect(hasNonEvmAccount([evmAccount, account])).toBe(true);
  });
});

describe('setupNonEvmRatesPolling', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not start polling or fetch rates when only EVM accounts exist', async () => {
    const { fetchMultiExchangeRate, startSpy } = setup([evmAccount]);
    await flushPromises();

    jest.advanceTimersByTime(POLL_INTERVAL * 10);
    await flushPromises();

    expect(startSpy).not.toHaveBeenCalled();
    expect(fetchMultiExchangeRate).not.toHaveBeenCalled();
  });

  it('starts polling immediately when a non-EVM account already exists', async () => {
    const { fetchMultiExchangeRate, startSpy } = setup([
      evmAccount,
      MOCK_SOLANA_ACCOUNT,
    ]);
    await flushPromises();

    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(POLL_INTERVAL);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(2);
  });

  it('starts polling when a non-EVM account is added and stops when it is removed', async () => {
    const { fetchMultiExchangeRate, setAccounts, startSpy, stopSpy } = setup([
      evmAccount,
    ]);
    await flushPromises();
    expect(fetchMultiExchangeRate).not.toHaveBeenCalled();

    setAccounts([evmAccount, MOCK_ACCOUNT_BIP122_P2WPKH]);
    await flushPromises();
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);

    setAccounts([evmAccount]);
    await flushPromises();
    expect(stopSpy).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(POLL_INTERVAL * 10);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
  });

  it('ignores account state changes that do not change non-EVM presence', async () => {
    const { setAccounts, startSpy, stopSpy } = setup([evmAccount]);
    await flushPromises();

    setAccounts([
      evmAccount,
      createMockInternalAccount(
        '0xC4966c0D659D99699BFD7EB54D8fafEE40e4a756',
        'Account 2',
      ),
    ]);
    await flushPromises();

    expect(startSpy).not.toHaveBeenCalled();
    expect(stopSpy).not.toHaveBeenCalled();
  });

  it('does not leave polling running when the non-EVM account is removed while the first fetch is in flight', async () => {
    const { fetchMultiExchangeRate, setAccounts } = setup([evmAccount]);
    let resolveFetch: (value: unknown) => void = () => undefined;
    fetchMultiExchangeRate.mockImplementationOnce(
      () => new Promise((resolve) => (resolveFetch = resolve)),
    );

    setAccounts([evmAccount, MOCK_SOLANA_ACCOUNT]);
    await flushPromises();
    setAccounts([evmAccount]);
    resolveFetch({ sol: { usd: 1 } });
    await flushPromises();

    jest.advanceTimersByTime(POLL_INTERVAL * 10);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
  });

  it('skips superseded restarts when non-EVM presence toggles during the first fetch', async () => {
    const { fetchMultiExchangeRate, setAccounts } = setup([evmAccount]);
    let resolveFetch: (value: unknown) => void = () => undefined;
    fetchMultiExchangeRate.mockImplementationOnce(
      () => new Promise((resolve) => (resolveFetch = resolve)),
    );

    setAccounts([evmAccount, MOCK_SOLANA_ACCOUNT]);
    await flushPromises();
    setAccounts([evmAccount]);
    setAccounts([evmAccount, MOCK_SOLANA_ACCOUNT]);
    setAccounts([evmAccount]);
    resolveFetch({ sol: { usd: 1 } });
    await flushPromises();

    jest.advanceTimersByTime(POLL_INTERVAL * 10);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
  });

  it('retries starting polling when the first fetch fails', async () => {
    const { fetchMultiExchangeRate, setAccounts } = setup([evmAccount]);
    fetchMultiExchangeRate.mockRejectedValueOnce(new Error('offline'));

    setAccounts([evmAccount, MOCK_SOLANA_ACCOUNT]);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(POLL_INTERVAL);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(POLL_INTERVAL);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(3);
  });

  it('does not retry a failed start after the last non-EVM account is removed', async () => {
    const { fetchMultiExchangeRate, setAccounts } = setup([evmAccount]);
    fetchMultiExchangeRate.mockRejectedValueOnce(new Error('offline'));

    setAccounts([evmAccount, MOCK_SOLANA_ACCOUNT]);
    await flushPromises();
    setAccounts([evmAccount]);
    await flushPromises();

    jest.advanceTimersByTime(POLL_INTERVAL * 10);
    await flushPromises();
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
  });
});
