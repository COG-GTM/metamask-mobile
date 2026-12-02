import { TokenListState } from '@metamask/assets-controllers';
import { cloneDeep, isEqual } from 'lodash';
import { RootState } from '../reducers';
import { selectERC20TokensByChain } from './tokenListController';

jest.mock('lodash', () => ({
  ...jest.requireActual('lodash'),
  isEqual: jest.fn(jest.requireActual('lodash').isEqual),
}));

const buildTokenList = (chainId: string, count: number) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, i) => {
      const address = `0x${chainId.slice(2)}${i.toString(16).padStart(8, '0')}`;
      return [
        address,
        {
          address,
          symbol: `T${i}`,
          name: `Token ${i}`,
          decimals: 18,
          aggregators: ['a', 'b'],
          occurrences: 2,
          iconUrl: `https://example.com/${address}.png`,
        },
      ];
    }),
  );

const buildCache = (count = 50) => ({
  '0x1': { timestamp: 1, data: buildTokenList('0x1', count) },
  '0x89': { timestamp: 1, data: buildTokenList('0x89', count) },
});

const buildState = (
  tokenListControllerState: Partial<TokenListState>,
): RootState =>
  ({
    engine: {
      backgroundState: {
        TokenListController: tokenListControllerState,
      },
    },
  } as unknown as RootState);

describe('selectERC20TokensByChain', () => {
  beforeEach(() => {
    jest.mocked(isEqual).mockClear();
  });

  it('returns tokensChainsCache from TokenListController state', () => {
    const tokensChainsCache = buildCache();
    const state = buildState({ tokensChainsCache });

    expect(selectERC20TokensByChain(state)).toBe(tokensChainsCache);
  });

  it('returns undefined when TokenListController state is missing', () => {
    expect(
      selectERC20TokensByChain({
        engine: { backgroundState: {} },
      } as unknown as RootState),
    ).toBeUndefined();
  });

  it('returns the previous reference when a deep-equal controller state is received', () => {
    const tokensChainsCache = buildCache();
    const first = selectERC20TokensByChain(buildState({ tokensChainsCache }));
    const second = selectERC20TokensByChain(
      buildState({ tokensChainsCache: cloneDeep(tokensChainsCache) }),
    );

    expect(second).toBe(first);
  });

  it('returns the previous reference when only other controller fields change', () => {
    const tokensChainsCache = buildCache();
    const first = selectERC20TokensByChain(
      buildState({ tokensChainsCache, preventPollingOnNetworkRestart: false }),
    );
    const second = selectERC20TokensByChain(
      buildState({
        tokensChainsCache: cloneDeep(tokensChainsCache),
        preventPollingOnNetworkRestart: true,
      }),
    );

    expect(second).toBe(first);
  });

  it('returns the new cache when the token registry changes', () => {
    const tokensChainsCache = buildCache();
    selectERC20TokensByChain(buildState({ tokensChainsCache }));

    const updated = {
      ...cloneDeep(tokensChainsCache),
      '0xa': { timestamp: 2, data: buildTokenList('0xa', 5) },
    };
    expect(
      selectERC20TokensByChain(buildState({ tokensChainsCache: updated })),
    ).toBe(updated);
  });

  it('deep-compares the token registry only once when it changes', () => {
    const tokensChainsCache = buildCache();
    selectERC20TokensByChain(buildState({ tokensChainsCache }));
    jest.mocked(isEqual).mockClear();

    const updated = cloneDeep(tokensChainsCache);
    updated['0x89'].data['0x8900000031'].iconUrl =
      'https://example.com/new.png';
    expect(
      selectERC20TokensByChain(buildState({ tokensChainsCache: updated })),
    ).toBe(updated);

    // Identity checks short-circuit in isEqual; only count real traversals.
    const registryTraversals = jest
      .mocked(isEqual)
      .mock.calls.filter(
        ([a, b]) => a !== b && JSON.stringify(a).includes('"Token 0"'),
      );
    expect(registryTraversals).toHaveLength(1);
  });
});
