import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { CURRENCY_SYMBOL_BY_CHAIN_ID } from '../../../constants/network';
import { selectUseSafeChainsListValidation } from '../../../selectors/preferencesController';
import axios from 'axios';

const CHAIN_ID_NETWORK_URL = 'https://chainid.network/chains.json';

interface SafeChain {
  chainId: number;
  nativeCurrency?: { symbol?: string };
}

type NativeSymbolByChainId = Map<number, string | undefined>;

let nativeSymbolsRequest: Promise<NativeSymbolByChainId> | undefined;

/**
 * Reduces the chains.json response to a chainId -> native symbol map.
 * The first entry for a chainId wins, matching the previous `Array.find` lookup.
 * @param data - Parsed chains.json response body.
 * @returns Map of chainId to native currency symbol.
 * @throws If the response is not an array.
 */
function toNativeSymbolByChainId(data: unknown): NativeSymbolByChainId {
  if (!Array.isArray(data)) {
    throw new Error('Unexpected chains list response');
  }
  const symbols: NativeSymbolByChainId = new Map();
  for (const chain of data as SafeChain[]) {
    if (!symbols.has(chain?.chainId)) {
      symbols.set(chain?.chainId, chain?.nativeCurrency?.symbol);
    }
  }
  return symbols;
}

/**
 * Fetches chains.json once and shares the in-flight/resolved result across
 * every hook instance (one per token row). Only chainId -> native symbol is
 * retained. Failed requests are not cached so the next caller retries.
 */
function getNativeSymbolsByChainId(): Promise<NativeSymbolByChainId> {
  if (!nativeSymbolsRequest) {
    const request = Promise.resolve()
      .then(() => axios.get(CHAIN_ID_NETWORK_URL))
      .then(({ data }) => toNativeSymbolByChainId(data));
    nativeSymbolsRequest = request;
    request.catch(() => {
      if (nativeSymbolsRequest === request) {
        nativeSymbolsRequest = undefined;
      }
    });
  }
  return nativeSymbolsRequest;
}

/**
 * Clears the shared chains.json request so the next caller fetches again.
 * Intended for test setup.
 */
export function resetSafeChainsListCache(): void {
  nativeSymbolsRequest = undefined;
}

/**
 * Hook that check if the used symbol match with the original symbol of given network
 * @returns Boolean indicating if the native symbol is correct
 */

function useIsOriginalNativeTokenSymbol(
  chainId: string,
  ticker: string | undefined,
  _type: string,
): boolean {
  const [isOriginalNativeSymbol, setIsOriginalNativeSymbol] =
    useState<boolean>(false);

  const useSafeChainsListValidation = useSelector(
    selectUseSafeChainsListValidation,
  );

  useEffect(() => {
    let cancelled = false;
    const setResult = (value: boolean) => {
      if (!cancelled) {
        setIsOriginalNativeSymbol(value);
      }
    };

    async function getNativeTokenSymbol(networkId: string) {
      try {
        // Skip if the network doesn't have symbol
        if (!ticker) {
          setResult(true);
          return;
        }

        // Skip network safety checks and warning tooltip if privacy toggle is off.
        if (!useSafeChainsListValidation) {
          setResult(true);
          return;
        }

        // check first on the CURRENCY_SYMBOL_BY_CHAIN_ID
        const mappedCurrencySymbol = CURRENCY_SYMBOL_BY_CHAIN_ID[networkId];

        if (mappedCurrencySymbol) {
          setResult(
            mappedCurrencySymbol?.toLowerCase() === ticker?.toLowerCase(),
          );
          return;
        }

        // check safety network using a third part
        const nativeSymbols = await getNativeSymbolsByChainId();

        const symbol = nativeSymbols.get(parseInt(networkId)) ?? null;
        setResult(symbol?.toLowerCase() === ticker?.toLowerCase());
        return;
      } catch (err) {
        setResult(false);
      }
    }
    getNativeTokenSymbol(chainId);

    return () => {
      cancelled = true;
    };
  }, [chainId, ticker, useSafeChainsListValidation]);

  return isOriginalNativeSymbol;
}

export default useIsOriginalNativeTokenSymbol;
