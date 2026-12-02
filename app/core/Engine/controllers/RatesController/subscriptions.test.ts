import { Messenger } from '@metamask/base-controller';
import type {
  CurrencyRateState,
  RatesController,
} from '@metamask/assets-controllers';
import Logger from '../../../../util/Logger';
import { RATES_STALE_AFTER_MS, setupCurrencyRateSync } from './subscriptions';

jest.mock('../../../../util/Logger', () => ({
  error: jest.fn(),
}));

const buildCurrencyRateState = (
  overrides: Partial<CurrencyRateState> = {},
): CurrencyRateState => ({
  currentCurrency: 'usd',
  currencyRates: {
    ETH: {
      conversionDate: 1,
      conversionRate: 2000,
      usdConversionRate: 2000,
    },
  },
  ...overrides,
});

// testSetup pins Date.now to 123; stale-rate tests need a clock past RATES_STALE_AFTER_MS.
const withClock = (now: number) => {
  const originalNow = Date.now;
  Date.now = jest.fn(() => now);
  return () => {
    Date.now = originalNow;
  };
};

const freshRates = () => ({
  btc: { conversionDate: Date.now(), conversionRate: 1 },
  sol: { conversionDate: Date.now(), conversionRate: 1 },
});

const setup = (fiatCurrency = 'usd', rates: object = freshRates()) => {
  const messenger = new Messenger<
    never,
    {
      type: 'CurrencyRateController:stateChange';
      payload: [CurrencyRateState, []];
    }
  >();
  const ratesController = {
    state: { fiatCurrency, rates },
    setFiatCurrency: jest.fn(async (currency: string) => {
      ratesController.state.fiatCurrency = currency;
    }),
  };
  setupCurrencyRateSync(
    messenger.getRestricted({
      name: 'RatesController',
      allowedActions: [],
      allowedEvents: ['CurrencyRateController:stateChange'],
    }) as unknown as Parameters<typeof setupCurrencyRateSync>[0],
    ratesController as unknown as RatesController,
  );
  const publish = (state: CurrencyRateState) =>
    messenger.publish('CurrencyRateController:stateChange', state, []);
  return { ratesController, publish };
};

describe('setupCurrencyRateSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not call setFiatCurrency when currentCurrency is unchanged', () => {
    const { ratesController, publish } = setup('usd');

    publish(buildCurrencyRateState());
    publish(
      buildCurrencyRateState({
        currencyRates: {
          ETH: {
            conversionDate: 2,
            conversionRate: 2100,
            usdConversionRate: 2100,
          },
        },
      }),
    );

    expect(ratesController.setFiatCurrency).not.toHaveBeenCalled();
  });

  it('calls setFiatCurrency once when currentCurrency changes', async () => {
    const { ratesController, publish } = setup('usd');

    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    await Promise.resolve();
    publish(
      buildCurrencyRateState({
        currentCurrency: 'eur',
        currencyRates: {},
      }),
    );

    expect(ratesController.setFiatCurrency).toHaveBeenCalledTimes(1);
    expect(ratesController.setFiatCurrency).toHaveBeenCalledWith('eur');
  });

  it('ignores an empty currentCurrency', () => {
    const { ratesController, publish } = setup('usd');

    publish(buildCurrencyRateState({ currentCurrency: '' }));

    expect(ratesController.setFiatCurrency).not.toHaveBeenCalled();
  });

  it('logs when setFiatCurrency rejects', async () => {
    const { ratesController, publish } = setup('usd');
    const error = new Error('network');
    ratesController.setFiatCurrency.mockRejectedValueOnce(error);

    publish(buildCurrencyRateState({ currentCurrency: 'gbp' }));
    await new Promise(process.nextTick);

    expect(Logger.error).toHaveBeenCalledWith(
      error,
      'RatesController: Failed to sync fiat currency with CurrencyRateController',
    );
  });

  it('retries a failed currency switch on the next update', async () => {
    const { ratesController, publish } = setup('usd');
    ratesController.setFiatCurrency.mockRejectedValueOnce(new Error('network'));

    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    await new Promise(process.nextTick);
    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    await new Promise(process.nextTick);
    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));

    expect(ratesController.setFiatCurrency.mock.calls).toEqual([
      ['eur'],
      ['eur'],
    ]);
  });

  it('refreshes when currentCurrency is unchanged but rates are stale', () => {
    const now = 10 * RATES_STALE_AFTER_MS;
    const restoreClock = withClock(now);
    const { ratesController, publish } = setup('usd', {
      btc: {
        conversionDate: now - RATES_STALE_AFTER_MS - 1,
        conversionRate: 1,
      },
    });

    publish(buildCurrencyRateState());
    restoreClock();

    expect(ratesController.setFiatCurrency).toHaveBeenCalledTimes(1);
    expect(ratesController.setFiatCurrency).toHaveBeenCalledWith('usd');
  });

  it('syncs a switch back to the original currency before the first switch lands', async () => {
    const { ratesController, publish } = setup('usd');
    const pending: (() => void)[] = [];
    ratesController.setFiatCurrency.mockImplementation(
      (currency: string) =>
        new Promise<void>((resolve) => {
          pending.push(() => {
            ratesController.state.fiatCurrency = currency;
            resolve();
          });
        }),
    );

    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    publish(buildCurrencyRateState({ currentCurrency: 'usd' }));
    pending.forEach((land) => land());
    await Promise.resolve();

    expect(ratesController.setFiatCurrency.mock.calls).toEqual([
      ['eur'],
      ['usd'],
    ]);
    expect(ratesController.state.fiatCurrency).toBe('usd');
  });
});

describe('setupCurrencyRateSync with a real RatesController', () => {
  const setupReal = (rates?: RatesController['state']['rates']) => {
    const { RatesController: RealRatesController } = jest.requireActual(
      '@metamask/assets-controllers',
    );
    const messenger = new Messenger<
      never,
      | {
          type: 'CurrencyRateController:stateChange';
          payload: [CurrencyRateState, []];
        }
      | { type: 'RatesController:stateChange'; payload: [unknown, []] }
    >();
    const fetchMultiExchangeRate = jest.fn(async () => ({
      btc: { usd: 1, eur: 1 },
      sol: { usd: 1, eur: 1 },
    }));
    const ratesController: RatesController = new RealRatesController({
      messenger: messenger.getRestricted({
        name: 'RatesController',
        allowedActions: [],
        allowedEvents: [],
      }),
      state: {
        fiatCurrency: 'usd',
        rates: rates ?? {
          btc: { conversionDate: Date.now(), conversionRate: 1 },
          sol: { conversionDate: Date.now(), conversionRate: 1 },
        },
      },
      fetchMultiExchangeRate,
    });
    const ratesStateChange = jest.fn();
    messenger.subscribe('RatesController:stateChange', ratesStateChange);
    setupCurrencyRateSync(
      messenger.getRestricted({
        name: 'RatesController',
        allowedActions: [],
        allowedEvents: ['CurrencyRateController:stateChange'],
      }) as unknown as Parameters<typeof setupCurrencyRateSync>[0],
      ratesController,
    );
    const publish = (state: CurrencyRateState) =>
      messenger.publish('CurrencyRateController:stateChange', state, []);
    return {
      ratesController,
      fetchMultiExchangeRate,
      ratesStateChange,
      publish,
    };
  };

  it('does not fetch rates or write state on rate-only CurrencyRateController updates', async () => {
    const { fetchMultiExchangeRate, ratesStateChange, publish } = setupReal();

    for (let i = 0; i < 5; i++) {
      publish(
        buildCurrencyRateState({
          currencyRates: {
            ETH: {
              conversionDate: i,
              conversionRate: 2000 + i,
              usdConversionRate: 2000 + i,
            },
          },
        }),
      );
    }
    await new Promise(process.nextTick);

    expect(fetchMultiExchangeRate).not.toHaveBeenCalled();
    expect(ratesStateChange).not.toHaveBeenCalled();
  });

  it('switches fiat currency and refetches once when currentCurrency changes', async () => {
    const { ratesController, fetchMultiExchangeRate, publish } = setupReal();

    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    publish(buildCurrencyRateState({ currentCurrency: 'eur' }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(ratesController.state.fiatCurrency).toBe('eur');
    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
    expect(fetchMultiExchangeRate).toHaveBeenCalledWith(
      'eur',
      expect.any(Array),
      undefined,
    );
  });

  it('refetches on CurrencyRateController updates while rates are stale (offline start)', async () => {
    const restoreClock = withClock(10 * RATES_STALE_AFTER_MS);
    const { ratesController, fetchMultiExchangeRate, publish } = setupReal({
      btc: { conversionDate: 0, conversionRate: 0 },
      sol: { conversionDate: 0, conversionRate: 0 },
    });

    publish(buildCurrencyRateState());
    await new Promise((resolve) => setTimeout(resolve, 0));
    publish(buildCurrencyRateState());
    await new Promise((resolve) => setTimeout(resolve, 0));

    restoreClock();

    expect(fetchMultiExchangeRate).toHaveBeenCalledTimes(1);
    expect(ratesController.state.rates.btc.conversionDate).toBeGreaterThan(0);
  });
});
