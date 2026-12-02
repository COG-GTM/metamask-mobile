/* eslint-disable import/prefer-default-export */
import { createSelector } from 'reselect';
import { TokenRatesControllerState } from '@metamask/assets-controllers';
import { RootState } from '../reducers';
import { selectEvmChainId } from './networkController';
import { Hex } from '@metamask/utils';
import { createDeepEqualSelector } from './util';

/**
 * utility similar to lodash.mapValues.
 * provides a clean abstraction for us to reconfigure this large marketData object
 * @param obj - object to reconfigure
 * @param fn - callback to configure each entry in this object
 * @returns - newly reconfigured object
 */
const mapValues = <K extends string, T, U>(
  obj: Record<K, T>,
  fn: (value: T) => U,
): Record<K, U> =>
  Object.fromEntries(
    Object.entries(obj ?? {}).map(([key, value]) => [key, fn(value as T)]),
  ) as Record<K, U>;

const selectTokenRatesControllerState = (state: RootState) =>
  state.engine.backgroundState.TokenRatesController;

export const selectContractExchangeRates = createSelector(
  selectEvmChainId,
  selectTokenRatesControllerState,
  (chainId: Hex, tokenRatesControllerState: TokenRatesControllerState) =>
    tokenRatesControllerState.marketData[chainId],
);

export const selectContractExchangeRatesByChainId = createSelector(
  selectTokenRatesControllerState,
  (_state: RootState, chainId: Hex) => chainId,
  (tokenRatesControllerState: TokenRatesControllerState, chainId: Hex) =>
    tokenRatesControllerState.marketData[chainId],
);

export const selectTokenMarketData = createSelector(
  selectTokenRatesControllerState,
  (tokenRatesControllerState: TokenRatesControllerState) =>
    tokenRatesControllerState.marketData,
);

type TokenMarketData = TokenRatesControllerState['marketData'];
type ChainMarketData = TokenMarketData[Hex];
type ChainMarketPriceData = Record<Hex, { price: number }>;
type TokenMarketPriceData = Record<Hex, ChainMarketPriceData>;

const hasSamePrices = (
  chainMarketData: ChainMarketData,
  chainPriceData: ChainMarketPriceData,
) => {
  const tokenAddresses = Object.keys(chainMarketData ?? {}) as Hex[];
  if (tokenAddresses.length !== Object.keys(chainPriceData).length) {
    return false;
  }
  return tokenAddresses.every(
    (tokenAddress) =>
      tokenAddress in chainPriceData &&
      chainPriceData[tokenAddress].price ===
        chainMarketData[tokenAddress]?.price,
  );
};

/**
 * Creates a projector that strips marketData down to `{ price }` per token
 * while reusing the previous output for chains whose prices did not change,
 * so a price poll only allocates for the chains it actually changed and
 * returns the previous reference when no price changed at all.
 * @returns projector from marketData to price-only market data
 */
export const createTokenMarketPriceDataProjector = () => {
  let previousMarketData: TokenMarketData = {};
  let previousPriceData: TokenMarketPriceData = {};

  return (marketData: TokenMarketData): TokenMarketPriceData => {
    const chainIds = Object.keys(marketData ?? {}) as Hex[];
    let isUnchanged = chainIds.length === Object.keys(previousPriceData).length;

    const nextPriceData = {} as TokenMarketPriceData;
    for (const chainId of chainIds) {
      const chainMarketData = marketData[chainId];
      const previousChainPriceData = previousPriceData[chainId];
      const canReuse =
        previousChainPriceData !== undefined &&
        (chainMarketData === previousMarketData[chainId] ||
          hasSamePrices(chainMarketData, previousChainPriceData));

      if (canReuse) {
        nextPriceData[chainId] = previousChainPriceData;
      } else {
        isUnchanged = false;
        nextPriceData[chainId] = mapValues(chainMarketData, (tokenInfo) => ({
          price: tokenInfo?.price,
        }));
      }
    }

    previousMarketData = marketData;
    if (!isUnchanged) {
      previousPriceData = nextPriceData;
    }
    return previousPriceData;
  };
};

export const selectTokenMarketPriceData = createDeepEqualSelector(
  [selectTokenMarketData],
  createTokenMarketPriceDataProjector(),
);

export const selectTokenMarketDataByChainId = createSelector(
  [selectTokenMarketData, (_state: RootState, chainId: Hex) => chainId],
  (marketData, chainId) => marketData?.[chainId] || {},
);
