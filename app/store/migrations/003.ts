// @ts-expect-error `NetworksChainId` was removed from @metamask/controller-utils; it is `undefined` at runtime, and this legacy import is kept to preserve the migration's original behavior
import { NetworksChainId } from '@metamask/controller-utils';
// @ts-expect-error `isSafeChainId` is no longer exported from app/util/networks; it is `undefined` at runtime, and this legacy import is kept to preserve the migration's original behavior
import { isSafeChainId } from '../../util/networks';
import { GOERLI } from '../../../app/constants/network';
import { regex } from '../../../app/util/regex';

interface LegacyProvider {
  type: string;
  chainId?: unknown;
  ticker?: string;
}

interface MigrationState {
  engine: {
    backgroundState: {
      NetworkController: {
        provider: LegacyProvider;
      };
    };
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  const provider = state.engine.backgroundState.NetworkController.provider;
  const chainId = (NetworksChainId as Record<string, string>)[provider.type];
  // if chainId === '' is a rpc
  if (chainId) {
    state.engine.backgroundState.NetworkController.provider = {
      ...provider,
      chainId,
    };
    return state;
  }

  // If provider is rpc, check if the current network has a valid chainId
  const storedChainId =
    typeof provider.chainId === 'string' ? provider.chainId : '';
  const isDecimalString = regex.decimalStringMigrations.test(storedChainId);
  const hasInvalidChainId =
    !isDecimalString ||
    !(isSafeChainId as (chainId: number) => boolean)(
      parseInt(storedChainId, 10),
    );

  if (hasInvalidChainId) {
    // If the current network does not have a chainId, switch to testnet.
    state.engine.backgroundState.NetworkController.provider = {
      ticker: 'ETH',
      type: GOERLI,
      chainId: (NetworksChainId as Record<string, string>).goerli,
    };
  }
  return state;
}
