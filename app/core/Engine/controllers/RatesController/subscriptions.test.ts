import { Messenger } from '@metamask/base-controller';
import {
  CurrencyRateState,
  RatesController,
  RatesControllerMessenger,
} from '@metamask/assets-controllers';
import { setupCurrencyRateSync } from './subscriptions';

jest.mock('../../../../util/Logger', () => ({ error: jest.fn() }));

type CurrencyRateStateChangeEvent = {
  type: 'CurrencyRateController:stateChange';
  payload: [CurrencyRateState, []];
};

const buildCurrencyRateState = (currentCurrency: string): CurrencyRateState =>
  ({
    currentCurrency,
    currencyRates: {},
  } as unknown as CurrencyRateState);

const flushPromises = async () => {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
};

const setup = (fiatCurrency = 'usd') => {
  const messenger = new Messenger<never, CurrencyRateStateChangeEvent>();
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
    state: { fiatCurrency },
    includeUsdRate: true,
    fetchMultiExchangeRate,
  });
  const setFiatCurrencySpy = jest.spyOn(ratesController, 'setFiatCurrency');

  setupCurrencyRateSync(
    messenger as unknown as Parameters<typeof setupCurrencyRateSync>[0],
    ratesController,
  );

  const publish = (currentCurrency: string) =>
    messenger.publish(
      'CurrencyRateController:stateChange',
      buildCurrencyRateState(currentCurrency),
      [],
    );

  return {
    fetchMultiExchangeRate,
    ratesController,
    setFiatCurrencySpy,
    publish,
  };
};

describe('setupCurrencyRateSync', () => {
  it('syncs the fiat currency and fetches rates when the currency changes', async () => {
    const {
      fetchMultiExchangeRate,
      ratesController,
      setFiatCurrencySpy,
      publish,
    } = setup('usd');

    publish('eur');
    await flushPromises();

    expect(setFiatCurrencySpy).toHaveBeenCalledWith('eur');
    expect(ratesController.state.fiatCurrency).toBe('eur');
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
  });

  it('does not refetch rates on state changes that keep the same currency', async () => {
    const { fetchMultiExchangeRate, setFiatCurrencySpy, publish } =
      setup('usd');

    publish('usd');
    publish('usd');
    await flushPromises();

    expect(setFiatCurrencySpy).not.toHaveBeenCalled();
    expect(fetchMultiExchangeRate).not.toHaveBeenCalled();
  });

  it('ignores an empty currency', async () => {
    const { setFiatCurrencySpy, publish } = setup('usd');

    publish('');
    await flushPromises();

    expect(setFiatCurrencySpy).not.toHaveBeenCalled();
  });
});
