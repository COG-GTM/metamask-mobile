// @ts-expect-error `NetworksChainId` was removed from @metamask/controller-utils; it is `undefined` at runtime, and this legacy import is kept to preserve the migration's original behavior
import { NetworksChainId } from '@metamask/controller-utils';

type AssetsByChain = Record<string, unknown>;
type AssetsByAddress = Record<string, AssetsByChain>;

interface MigrationState {
  engine: {
    backgroundState: {
      TokensController: {
        allTokens: AssetsByAddress;
        [key: string]: unknown;
      };
      CollectiblesController: {
        allCollectibleContracts: AssetsByAddress;
        allCollectibles: AssetsByAddress;
        [key: string]: unknown;
      };
      PreferencesController: {
        frequentRpcList: { chainId: string }[];
      };
    };
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  const { allTokens } = state.engine.backgroundState.TokensController;
  const { allCollectibleContracts, allCollectibles } =
    state.engine.backgroundState.CollectiblesController;
  const { frequentRpcList } =
    state.engine.backgroundState.PreferencesController;

  const newAllCollectibleContracts: AssetsByAddress = {};
  const newAllCollectibles: AssetsByAddress = {};
  const newAllTokens: AssetsByAddress = {};

  Object.keys(allTokens).forEach((address) => {
    newAllTokens[address] = {};
    Object.keys(allTokens[address]).forEach((networkType) => {
      if ((NetworksChainId as Record<string, string>)[networkType]) {
        newAllTokens[address][
          (NetworksChainId as Record<string, string>)[networkType]
        ] = allTokens[address][networkType];
      } else {
        frequentRpcList.forEach(({ chainId }) => {
          newAllTokens[address][chainId] = allTokens[address][networkType];
        });
      }
    });
  });

  Object.keys(allCollectibles).forEach((address) => {
    newAllCollectibles[address] = {};
    Object.keys(allCollectibles[address]).forEach((networkType) => {
      if ((NetworksChainId as Record<string, string>)[networkType]) {
        newAllCollectibles[address][
          (NetworksChainId as Record<string, string>)[networkType]
        ] = allCollectibles[address][networkType];
      } else {
        frequentRpcList.forEach(({ chainId }) => {
          newAllCollectibles[address][chainId] =
            allCollectibles[address][networkType];
        });
      }
    });
  });

  Object.keys(allCollectibleContracts).forEach((address) => {
    newAllCollectibleContracts[address] = {};
    Object.keys(allCollectibleContracts[address]).forEach((networkType) => {
      if ((NetworksChainId as Record<string, string>)[networkType]) {
        newAllCollectibleContracts[address][
          (NetworksChainId as Record<string, string>)[networkType]
        ] = allCollectibleContracts[address][networkType];
      } else {
        frequentRpcList.forEach(({ chainId }) => {
          newAllCollectibleContracts[address][chainId] =
            allCollectibleContracts[address][networkType];
        });
      }
    });
  });

  state.engine.backgroundState.TokensController = {
    ...state.engine.backgroundState.TokensController,
    allTokens: newAllTokens,
  };
  state.engine.backgroundState.CollectiblesController = {
    ...state.engine.backgroundState.CollectiblesController,
    allCollectibles: newAllCollectibles,
    allCollectibleContracts: newAllCollectibleContracts,
  };
  return state;
}
