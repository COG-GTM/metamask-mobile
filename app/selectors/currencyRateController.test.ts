import {
  selectConversionRate,
  selectCurrentCurrency,
  selectCurrencyRates,
  selectConversionRateByChainId,
} from './currencyRateController';
import { isTestNet } from '../../app/util/networks';
import { CurrencyRateState } from '@metamask/assets-controllers';
import { RootState } from '../reducers';

jest.mock('../../app/util/networks', () => ({
  isTestNet: jest.fn(),
}));

describe('CurrencyRateController Selectors', () => {
  const mockCurrencyRateState = {
    currencyRates: {
      ETH: { conversionRate: 3000 },
      BTC: { conversionRate: 60000 },
    },
    currentCurrency: 'USD',
  };

  describe('selectConversionRate', () => {
    const mockChainId = '1';
    const mockTicker = 'ETH';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('returns undefined if on a testnet and fiat is disabled', () => {
      (isTestNet as jest.Mock).mockReturnValue(true);

      const result = selectConversionRate.resultFunc(
        mockCurrencyRateState as unknown as CurrencyRateState,
        mockChainId as `0x${string}`,
        mockTicker,
        false,
      );
      expect(result).toBeUndefined();
    });

    it('returns the conversion rate for a valid ticker', () => {
      (isTestNet as jest.Mock).mockReturnValue(false);

      const result = selectConversionRate.resultFunc(
        mockCurrencyRateState as unknown as CurrencyRateState,
        mockChainId as `0x${string}`,
        mockTicker,
        true,
      );
      expect(result).toBe(3000);
    });

    it('returns undefined if no ticker is provided', () => {
      (isTestNet as jest.Mock).mockReturnValue(false);

      const result = selectConversionRate.resultFunc(
        mockCurrencyRateState as unknown as CurrencyRateState,
        mockChainId as `0x${string}`,
        '',
        true,
      );
      expect(result).toBeUndefined();
    });
  });

  describe('selectConversionRateByChainId', () => {
    const mockChainId = '1';
    const mockNativeCurrency = 'ETH';

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('returns undefined if on a testnet and fiat is disabled', () => {
      (isTestNet as jest.Mock).mockReturnValue(true);

      const result = selectConversionRateByChainId.resultFunc(
        mockCurrencyRateState.currencyRates as unknown as CurrencyRateState['currencyRates'],
        mockChainId as `0x${string}`,
        false,
        mockNativeCurrency,
      );

      expect(result).toBeUndefined();
    });

    it('returns the conversion rate for the native currency of the chain id', () => {
      (isTestNet as jest.Mock).mockReturnValue(false);

      const result = selectConversionRateByChainId.resultFunc(
        mockCurrencyRateState.currencyRates as unknown as CurrencyRateState['currencyRates'],
        mockChainId as `0x${string}`,
        true,
        mockNativeCurrency,
      );

      expect(result).toBe(3000);
    });
  });

  describe('selectCurrentCurrency', () => {
    it('returns the current currency from the state', () => {
      const result = selectCurrentCurrency.resultFunc(
        mockCurrencyRateState as unknown as CurrencyRateState,
      );
      expect(result).toBe('USD');
    });

    it('returns undefined if current currency is not set', () => {
      const result = selectCurrentCurrency.resultFunc(
        {} as unknown as CurrencyRateState,
      );
      expect(result).toBeUndefined();
    });

    describe('memoization', () => {
      const buildState = (currencyRateState: unknown) =>
        ({
          engine: {
            backgroundState: {
              CurrencyRateController: currencyRateState,
            },
          },
        } as unknown as RootState);

      beforeEach(() => {
        selectCurrentCurrency.clearCache();
        selectCurrentCurrency.memoizedResultFunc.clearCache();
        selectCurrentCurrency.resetRecomputations();
      });

      it('does not recompute when the controller state reference is unchanged', () => {
        const controllerState = { ...mockCurrencyRateState };

        expect(selectCurrentCurrency(buildState(controllerState))).toBe('USD');
        expect(selectCurrentCurrency(buildState(controllerState))).toBe('USD');
        expect(selectCurrentCurrency.recomputations()).toBe(1);
      });

      it('returns the same primitive when only currencyRates change', () => {
        const first = selectCurrentCurrency(buildState(mockCurrencyRateState));
        const second = selectCurrentCurrency(
          buildState({
            ...mockCurrencyRateState,
            currencyRates: {
              ...mockCurrencyRateState.currencyRates,
              ETH: { conversionRate: 3100 },
            },
          } as unknown as CurrencyRateState),
        );

        expect(second).toBe('USD');
        expect(Object.is(first, second)).toBe(true);
      });

      it('returns the new currency when currentCurrency changes', () => {
        expect(selectCurrentCurrency(buildState(mockCurrencyRateState))).toBe(
          'USD',
        );
        expect(
          selectCurrentCurrency(
            buildState({
              ...mockCurrencyRateState,
              currentCurrency: 'EUR',
            } as unknown as CurrencyRateState),
          ),
        ).toBe('EUR');
      });

      it('checks the controller state by reference instead of deep equality', () => {
        selectCurrentCurrency(buildState(mockCurrencyRateState));
        selectCurrentCurrency(
          buildState({
            ...mockCurrencyRateState,
            currencyRates: { ...mockCurrencyRateState.currencyRates },
          } as unknown as CurrencyRateState),
        );

        expect(selectCurrentCurrency.recomputations()).toBe(2);
      });
    });
  });

  describe('selectCurrencyRates', () => {
    it('returns all conversion rates from the state', () => {
      const result = selectCurrencyRates.resultFunc(
        mockCurrencyRateState as unknown as CurrencyRateState,
      );
      expect(result).toStrictEqual(mockCurrencyRateState.currencyRates);
    });

    it('returns undefined if conversion rates are not set', () => {
      const result = selectCurrencyRates.resultFunc(
        {} as unknown as CurrencyRateState,
      );
      expect(result).toBeUndefined();
    });
  });
});
