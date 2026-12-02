import {
  RatesController,
  CurrencyRateState,
  CurrencyRateController,
  CurrencyRateControllerEvents,
} from '@metamask/assets-controllers';
import Logger from '../../../../util/Logger';
import { RestrictedMessenger } from '@metamask/base-controller';

// FIXME: This messenger type is not exported on `@metamask/assets-controllers`, so declare it here for now:
type CurrencyRateControllerMessenger = RestrictedMessenger<
  CurrencyRateController['name'],
  never,
  CurrencyRateControllerEvents,
  never,
  CurrencyRateControllerEvents['type']
>;

// Two RatesController poll intervals (180 s each); fresher rates mean its own polling is working.
export const RATES_STALE_AFTER_MS = 2 * 180_000;

/**
 * Checks whether RatesController fetched any rate within the last
 * {@link RATES_STALE_AFTER_MS}, using the newest `conversionDate` across all
 * tracked cryptocurrencies (all are refreshed together by one fetch).
 * @param ratesController - The RatesController instance to inspect
 * @returns `true` if the newest rate is younger than `RATES_STALE_AFTER_MS`
 */
const hasFreshRates = (ratesController: RatesController): boolean => {
  const latest = Math.max(
    0,
    ...Object.values(ratesController.state.rates ?? {}).map(
      (rate) => rate?.conversionDate ?? 0,
    ),
  );
  return Date.now() - latest < RATES_STALE_AFTER_MS;
};

/**
 * Sets up subscription to sync CurrencyRateController changes with RatesController.
 * `setFiatCurrency` always writes state and fetches rates, so it is only called
 * when `currentCurrency` differs from the last requested fiat currency, or when
 * the RatesController rates are stale (e.g. its own polling never started).
 * @param controllerMessenger - The main controller messenger
 * @param ratesController - The RatesController instance to sync with
 */
export const setupCurrencyRateSync = (
  controllerMessenger: CurrencyRateControllerMessenger,
  ratesController: RatesController,
): void => {
  let requestedFiatCurrency: string | undefined =
    ratesController.state.fiatCurrency;
  controllerMessenger.subscribe(
    'CurrencyRateController:stateChange',
    ({ currentCurrency }: CurrencyRateState) => {
      if (
        !currentCurrency ||
        (currentCurrency === requestedFiatCurrency &&
          hasFreshRates(ratesController))
      ) {
        return;
      }
      requestedFiatCurrency = currentCurrency;
      ratesController.setFiatCurrency(currentCurrency).catch((error) => {
        // Retry on the next update; the rates may still be in the old currency.
        if (requestedFiatCurrency === currentCurrency) {
          requestedFiatCurrency = undefined;
        }
        Logger.error(
          error as Error,
          'RatesController: Failed to sync fiat currency with CurrencyRateController',
        );
      });
    },
  );
};
