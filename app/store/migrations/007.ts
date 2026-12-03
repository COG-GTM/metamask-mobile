type TokensByChain = Record<string, unknown>;
type TokensByAccount = Record<string, TokensByChain>;

interface MigrationState {
  engine: {
    backgroundState: {
      TokensController: {
        allTokens?: TokensByAccount;
        ignoredTokens?: unknown;
        allIgnoredTokens?: unknown;
      };
    };
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  const allTokens = state.engine.backgroundState.TokensController.allTokens;
  const newAllTokens: Record<string, Record<string, unknown>> = {};
  if (allTokens) {
    Object.keys(allTokens).forEach((accountAddress) => {
      Object.keys(allTokens[accountAddress]).forEach((chainId) => {
        const tokensArray = allTokens[accountAddress][chainId];
        if (newAllTokens[chainId] === undefined) {
          newAllTokens[chainId] = { [accountAddress]: tokensArray };
        } else {
          newAllTokens[chainId] = {
            ...newAllTokens[chainId],
            [accountAddress]: tokensArray,
          };
        }
      });
    });
  }

  const ignoredTokens =
    state.engine.backgroundState.TokensController.ignoredTokens;
  const newAllIgnoredTokens: Record<string, Record<string, unknown>> = {};
  Object.keys(allTokens as TokensByAccount).forEach((accountAddress) => {
    Object.keys((allTokens as TokensByAccount)[accountAddress]).forEach(
      (chainId) => {
        if (newAllIgnoredTokens[chainId] === undefined) {
          newAllIgnoredTokens[chainId] = {
            [accountAddress]: ignoredTokens,
          };
        } else {
          newAllIgnoredTokens[chainId] = {
            ...newAllIgnoredTokens[chainId],
            [accountAddress]: ignoredTokens,
          };
        }
      },
    );
  });

  state.engine.backgroundState.TokensController = {
    allTokens: newAllTokens,
    allIgnoredTokens: newAllIgnoredTokens,
  };

  return state;
}
