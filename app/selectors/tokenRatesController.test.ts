import { MarketDataDetails } from '@metamask/assets-controllers';
import { Hex } from '@metamask/utils';
import { RootState } from '../reducers';
import {
  createTokenMarketPriceDataProjector,
  selectContractExchangeRates,
  selectContractExchangeRatesByChainId,
  selectTokenMarketData,
  selectTokenMarketDataByChainId,
  selectTokenMarketPriceData,
} from './tokenRatesController';

const createMockState = () =>
  ({
    engine: {
      backgroundState: {
        TokenRatesController: {
          marketData: {},
        },
      },
    },
  } as RootState);

const createMockMarketTokenDetails = () => {
  const mockChainMarketDetails = {
    '0x111': {
      price: 0.1,
    } as MarketDataDetails,
  };
  return mockChainMarketDetails;
};

describe('selectContractExchangeRates', () => {
  const arrange = () => {
    const mockState = createMockState();
    const mockChainMarketDetails = createMockMarketTokenDetails();
    mockState.engine.backgroundState.TokenRatesController.marketData = {
      '0x1': mockChainMarketDetails,
    };

    return {
      mockChainMarketDetails,
      mockState,
    };
  };

  it('returns marketData for selected chain', () => {
    const { mockState, mockChainMarketDetails } = arrange();
    expect(selectContractExchangeRates(mockState)).toStrictEqual(
      mockChainMarketDetails,
    );
  });
});

describe('selectContractExchangeRatesByChainId', () => {
  const arrange = () => {
    const mockState = createMockState();
    const mockChainMarketDetails = createMockMarketTokenDetails();
    mockState.engine.backgroundState.TokenRatesController.marketData = {
      '0x1': mockChainMarketDetails,
    };

    return {
      mockChainMarketDetails,
      mockState,
    };
  };

  it('returns marketData for explicitly provided chain id', () => {
    const { mockState, mockChainMarketDetails } = arrange();
    expect(
      selectContractExchangeRatesByChainId(mockState, '0x1'),
    ).toStrictEqual(mockChainMarketDetails);
  });
});

describe('selectTokenMarketData', () => {
  it('returns market data for all chains and tokens', () => {
    const mockState = createMockState();
    expect(selectTokenMarketData(mockState)).toStrictEqual(
      mockState.engine.backgroundState.TokenRatesController.marketData,
    );
  });
});

describe('selectTokenMarketPriceData', () => {
  const arrange = () => {
    const mockState = createMockState();
    const mockChainMarketDetails = createMockMarketTokenDetails();
    mockChainMarketDetails['0x111'].allTimeHigh = 50;
    mockState.engine.backgroundState.TokenRatesController.marketData = {
      '0x1': mockChainMarketDetails,
    };

    return {
      mockChainMarketDetails,
      mockState,
    };
  };

  it('returns slimmed market data with only the price field', () => {
    const { mockState, mockChainMarketDetails } = arrange();
    const result = selectTokenMarketPriceData(mockState);
    expect(result).toStrictEqual({
      '0x1': {
        '0x111': { price: mockChainMarketDetails['0x111'].price },
      },
    });
  });
});

describe('createTokenMarketPriceDataProjector', () => {
  const details = (price: number | undefined, extra = {}) =>
    ({ price, ...extra } as MarketDataDetails);

  const createMarketData = () => ({
    '0x1': {
      '0xa': details(1, { marketCap: 10 }),
      '0xb': details(2),
    },
    '0x89': {
      '0xc': details(3),
    },
  });

  it('strips market data down to the price field', () => {
    const project = createTokenMarketPriceDataProjector();
    expect(project(createMarketData())).toStrictEqual({
      '0x1': { '0xa': { price: 1 }, '0xb': { price: 2 } },
      '0x89': { '0xc': { price: 3 } },
    });
  });

  it('handles empty and missing market data', () => {
    const project = createTokenMarketPriceDataProjector();
    expect(project({})).toStrictEqual({});
    expect(
      project(undefined as unknown as Parameters<typeof project>[0]),
    ).toStrictEqual({});
  });

  it('keeps undefined token entries as an undefined price', () => {
    const project = createTokenMarketPriceDataProjector();
    const marketData = {
      '0x1': { '0xa': undefined as unknown as MarketDataDetails },
    };
    expect(project(marketData)).toStrictEqual({
      '0x1': { '0xa': { price: undefined } },
    });
  });

  it('reuses chains whose source object did not change', () => {
    const project = createTokenMarketPriceDataProjector();
    const first = createMarketData();
    const firstResult = project(first);

    const second = { ...first, '0x1': { ...first['0x1'], '0xa': details(5) } };
    const secondResult = project(second);

    expect(secondResult).not.toBe(firstResult);
    expect(secondResult['0x89']).toBe(firstResult['0x89']);
    expect(secondResult['0x1']).toStrictEqual({
      '0xa': { price: 5 },
      '0xb': { price: 2 },
    });
  });

  it('reuses chains whose prices are unchanged even when the source is new', () => {
    const project = createTokenMarketPriceDataProjector();
    const first = createMarketData();
    const firstResult = project(first);

    const second = {
      '0x1': {
        '0xa': details(1, { marketCap: 99 }),
        '0xb': details(2, { totalVolume: 7 }),
      },
      '0x89': { '0xc': details(3) },
    };

    const secondResult = project(second);
    expect(secondResult).not.toBe(firstResult);
    expect(secondResult).toStrictEqual(firstResult);
    expect(secondResult['0x1']).toBe(firstResult['0x1']);
    expect(secondResult['0x89']).toBe(firstResult['0x89']);
  });

  it('rebuilds a chain when a token is added or removed', () => {
    const project = createTokenMarketPriceDataProjector();
    const first = createMarketData();
    const firstResult = project(first);

    const added = project({
      ...first,
      '0x89': { ...first['0x89'], '0xd': details(4) },
    });
    expect(added['0x89']).toStrictEqual({
      '0xc': { price: 3 },
      '0xd': { price: 4 },
    });
    expect(added['0x1']).toBe(firstResult['0x1']);

    const removed = project({ ...first, '0x89': {} });
    expect(removed['0x89']).toStrictEqual({});
    expect(removed['0x1']).toBe(firstResult['0x1']);
  });

  it('rebuilds a chain when a token is swapped for another with the same count', () => {
    const project = createTokenMarketPriceDataProjector();
    const first = createMarketData();
    project(first);

    const result = project({ ...first, '0x89': { '0xe': details(3) } });
    expect(result['0x89']).toStrictEqual({ '0xe': { price: 3 } });
  });

  it('adds and drops chains', () => {
    const project = createTokenMarketPriceDataProjector();
    const first = createMarketData();
    const firstResult = project(first);

    const withChain = project({ ...first, '0xa4b1': { '0xf': details(6) } });
    expect(withChain).toStrictEqual({
      ...firstResult,
      '0xa4b1': { '0xf': { price: 6 } },
    });

    const withoutChain = project({ '0x1': first['0x1'] });
    expect(withoutChain).toStrictEqual({ '0x1': firstResult['0x1'] });
    expect(withoutChain['0x1']).toBe(firstResult['0x1']);
  });

  it('produces the same output as a full rebuild across a poll sequence', () => {
    const project = createTokenMarketPriceDataProjector();
    const fullRebuild = (marketData: ReturnType<typeof createMarketData>) =>
      Object.fromEntries(
        Object.entries(marketData).map(([chainId, tokens]) => [
          chainId,
          Object.fromEntries(
            Object.entries(tokens).map(([address, info]) => [
              address,
              { price: info?.price },
            ]),
          ),
        ]),
      );

    let marketData = createMarketData();
    for (let poll = 0; poll < 5; poll++) {
      marketData = {
        ...marketData,
        '0x1': {
          ...marketData['0x1'],
          '0xa': details(poll % 2 ? 1 : 1 + poll),
        },
      };
      expect(project(marketData)).toStrictEqual(fullRebuild(marketData));
    }
  });
});

describe('selectTokenMarketPriceData memoization', () => {
  const stateWith = (marketData: Record<Hex, Record<Hex, MarketDataDetails>>) =>
    ({
      engine: {
        backgroundState: { TokenRatesController: { marketData } },
      },
    } as unknown as RootState);

  it('returns a new top-level object but reuses chain objects when only non-price fields change', () => {
    const first = selectTokenMarketPriceData(
      stateWith({
        '0x5': { '0x1': { price: 1, marketCap: 1 } as MarketDataDetails },
      }),
    );
    const second = selectTokenMarketPriceData(
      stateWith({
        '0x5': { '0x1': { price: 1, marketCap: 2 } as MarketDataDetails },
      }),
    );
    expect(second).not.toBe(first);
    expect(second).toStrictEqual(first);
    expect(second['0x5']).toBe(first['0x5']);
  });

  it('returns a new reference when a price changes', () => {
    const first = selectTokenMarketPriceData(
      stateWith({ '0x5': { '0x1': { price: 1 } as MarketDataDetails } }),
    );
    const second = selectTokenMarketPriceData(
      stateWith({ '0x5': { '0x1': { price: 2 } as MarketDataDetails } }),
    );
    expect(second).not.toBe(first);
    expect(second).toStrictEqual({ '0x5': { '0x1': { price: 2 } } });
  });
});

describe('selectTokenMarketDataByChainId', () => {
  const arrange = () => {
    const mockState = createMockState();
    const mockChainMarketDetails = createMockMarketTokenDetails();
    mockState.engine.backgroundState.TokenRatesController.marketData = {
      '0x1': mockChainMarketDetails,
    };

    return {
      mockChainMarketDetails,
      mockState,
    };
  };

  it('returns marketData for explicitly provided chain id', () => {
    const { mockState, mockChainMarketDetails } = arrange();
    expect(selectTokenMarketDataByChainId(mockState, '0x1')).toStrictEqual(
      mockChainMarketDetails,
    );
  });

  it('fallbacks to an empty object', () => {
    const { mockState } = arrange();
    expect(selectTokenMarketDataByChainId(mockState, '0x999')).toStrictEqual(
      {},
    );
  });
});
