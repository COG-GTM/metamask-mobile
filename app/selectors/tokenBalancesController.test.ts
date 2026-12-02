import { Hex } from '@metamask/utils';
import { RootState } from '../reducers';
import {
  selectContractBalances,
  selectAllTokenBalances,
  selectTokensBalances,
  selectAddressHasTokenBalances,
} from './tokenBalancesController';
import { TokenBalancesControllerState } from '@metamask/assets-controllers';
import { isEqual } from 'lodash';

describe('TokenBalancesController Selectors', () => {
  const mockTokenBalancesControllerState: TokenBalancesControllerState = {
    tokenBalances: {
      '0xAccount1': {
        '0x1': {
          '0xToken1': '0x100',
          '0xToken2': '0x200',
        },
        '0x5': {
          '0xToken3': '0x300',
        },
      },
      '0xAccount2': {
        '0x1': {
          '0xToken1': '0x400',
        },
      },
    },
  };

  const mockRootState: RootState = {
    engine: {
      backgroundState: {
        TokenBalancesController: mockTokenBalancesControllerState,
        NetworkController: {
          providerConfig: {
            chainId: '0x1',
          },
        },
        AccountsController: {
          internalAccounts: {
            selectedAccount: 'account1',
            accounts: {
              account1: {
                id: 'account1',
                address: '0xAccount1',
              },
            },
          },
        },
      },
    },
  } as unknown as RootState;

  describe('selectContractBalances', () => {
    it('returns token balances for the selected account and chain ID', () => {
      const selectedAccount: Hex = '0xAccount1';
      const chainId: Hex = '0x1';

      const result = selectContractBalances.resultFunc(
        mockTokenBalancesControllerState,
        selectedAccount,
        chainId,
      );

      expect(result).toEqual({
        '0xToken1': '0x100',
        '0xToken2': '0x200',
      });
    });

    it('returns an empty object if no balances exist for the selected account', () => {
      const selectedAccount: Hex = '0xUnknownAccount';
      const chainId: Hex = '0x1';

      const result = selectContractBalances.resultFunc(
        mockTokenBalancesControllerState,
        selectedAccount,
        chainId,
      );

      expect(result).toEqual({});
    });

    it('returns an empty object if no balances exist for the selected chain ID', () => {
      const selectedAccount: Hex = '0xAccount1';
      const chainId: Hex = '0xUnknownChain';

      const result = selectContractBalances.resultFunc(
        mockTokenBalancesControllerState,
        selectedAccount,
        chainId,
      );

      expect(result).toEqual({});
    });

    it('returns an empty object if the selected account is undefined', () => {
      const selectedAccount: Hex | string = '';
      const chainId: Hex = '0x1';

      const result = selectContractBalances.resultFunc(
        mockTokenBalancesControllerState,
        selectedAccount as `0x${string}`,
        chainId,
      );

      expect(result).toEqual({});
    });
  });

  describe('selectAllTokenBalances', () => {
    it('returns all token balances', () => {
      const result = selectAllTokenBalances(mockRootState);
      expect(result).toEqual(mockTokenBalancesControllerState.tokenBalances);
    });

    it('returns an empty object if tokenBalances is not defined', () => {
      const stateWithoutTokenBalances = {
        ...mockRootState,
        engine: {
          backgroundState: {
            TokenBalancesController: {
              tokenBalances: undefined,
            },
          },
        },
      } as unknown as RootState;

      const result = selectAllTokenBalances(stateWithoutTokenBalances);
      expect(result).toEqual(undefined);
    });
  });

  describe('selectTokensBalances', () => {
    it('returns the same as selectAllTokenBalances', () => {
      const result = selectTokensBalances(mockRootState);
      expect(result).toEqual(mockTokenBalancesControllerState.tokenBalances);
    });
  });

  describe('selectAddressHasTokenBalances', () => {
    const arrange = () => {
      // Deep clone for isolated test
      const mockState: RootState = JSON.parse(JSON.stringify(mockRootState));
      mockState.settings = { showFiatOnTestnets: true };

      return { mockState };
    };

    it('returns true if the selected account has balance', () => {
      const { mockState } = arrange();
      expect(selectAddressHasTokenBalances(mockState)).toBe(true);
    });

    it('returns false when an account does not have any balance for tokens', () => {
      const { mockState } = arrange();
      // account has no tokens
      mockState.engine.backgroundState.TokenBalancesController.tokenBalances[
        '0xAccount1'
      ] = {};

      expect(selectAddressHasTokenBalances(mockState)).toBe(false);
    });

    it('returns false when account is not found', () => {
      const { mockState } = arrange();
      // account has no tokens
      mockState.engine.backgroundState.AccountsController.internalAccounts.selectedAccount =
        'Account Does Not Exist';

      expect(selectAddressHasTokenBalances(mockState)).toBe(false);
    });

    it('returns true when showing fiat for testnets', () => {
      const { mockState } = arrange();
      // account with testnet balance
      mockState.engine.backgroundState.TokenBalancesController.tokenBalances[
        '0xAccount1'
      ] = {
        '0x5': {
          '0xToken': '0x1337',
        },
      };

      expect(selectAddressHasTokenBalances(mockState)).toBe(true);
    });
  });

  describe('balance poll memoization', () => {
    type TokenBalances = TokenBalancesControllerState['tokenBalances'];

    const buildState = (tokenBalances: TokenBalances): RootState =>
      ({
        ...mockRootState,
        settings: { showFiatOnTestnets: true },
        engine: {
          backgroundState: {
            ...mockRootState.engine.backgroundState,
            TokenBalancesController: { tokenBalances },
          },
        },
      } as unknown as RootState);

    // Mirrors TokenBalancesController.updateBalancesByChainId, which resets
    // every account's chain map to {} and refills it on each poll.
    const pollRewrite = (tokenBalances: TokenBalances): TokenBalances =>
      JSON.parse(JSON.stringify(tokenBalances));

    const countRootKeyEnumerations = (tokenBalances: TokenBalances) => {
      const counter = { count: 0 };
      const proxy = new Proxy(tokenBalances, {
        ownKeys(target) {
          counter.count += 1;
          return Reflect.ownKeys(target);
        },
      });
      return { proxy, counter };
    };

    it('keeps the selectAllTokenBalances reference when a poll re-writes identical balances', () => {
      const first = selectAllTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );
      const second = selectAllTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );

      expect(second).toBe(first);
    });

    it('returns a new selectAllTokenBalances reference when a balance changes', () => {
      const first = selectAllTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );
      const changed = pollRewrite(
        mockTokenBalancesControllerState.tokenBalances,
      );
      changed['0xAccount2' as Hex]['0x1']['0xToken1' as Hex] = '0x401';

      const second = selectAllTokenBalances(buildState(changed));

      expect(second).not.toBe(first);
      expect(second).toEqual(changed);
    });

    it('does not recompute selectAddressHasTokenBalances for identical poll re-writes', () => {
      selectAddressHasTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );
      const before = selectAddressHasTokenBalances.recomputations();

      selectAddressHasTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );

      expect(selectAddressHasTokenBalances.recomputations()).toBe(before);
    });

    it('deep-compares the balances map once per changed poll in selectAddressHasTokenBalances', () => {
      const singleCompare = countRootKeyEnumerations(
        pollRewrite(mockTokenBalancesControllerState.tokenBalances),
      );
      isEqual(
        mockTokenBalancesControllerState.tokenBalances,
        singleCompare.proxy,
      );

      selectAddressHasTokenBalances(
        buildState(pollRewrite(mockTokenBalancesControllerState.tokenBalances)),
      );
      const changed = pollRewrite(
        mockTokenBalancesControllerState.tokenBalances,
      );
      changed['0xAccount2' as Hex]['0x1']['0xToken1' as Hex] = '0x401';
      const tracked = countRootKeyEnumerations(changed);

      const result = selectAddressHasTokenBalances(buildState(tracked.proxy));

      expect(result).toBe(true);
      expect(singleCompare.counter.count).toBeGreaterThan(0);
      expect(tracked.counter.count).toBe(singleCompare.counter.count);
    });

    it('recomputes selectAddressHasTokenBalances when the selected account balance changes', () => {
      const zeroed = pollRewrite(
        mockTokenBalancesControllerState.tokenBalances,
      );
      zeroed['0xAccount1' as Hex] = { '0x1': { ['0xToken1' as Hex]: '0x0' } };

      expect(selectAddressHasTokenBalances(buildState(zeroed))).toBe(false);

      const funded = pollRewrite(zeroed);
      funded['0xAccount1' as Hex]['0x1']['0xToken1' as Hex] = '0x1';

      expect(selectAddressHasTokenBalances(buildState(funded))).toBe(true);
    });
  });
});
