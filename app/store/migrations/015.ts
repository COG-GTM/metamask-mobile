// @ts-expect-error `NetworksChainId` was removed from @metamask/controller-utils; it is `undefined` at runtime, and this legacy import is kept to preserve the migration's original behavior
import { NetworksChainId } from '@metamask/controller-utils';
import { GOERLI } from '../../../app/constants/network';

interface MigrationState {
  engine: {
    backgroundState: {
      NetworkController: {
        providerConfig: {
          chainId?: string;
          ticker?: string;
          type?: string;
        };
      };
    };
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  const chainId =
    state.engine.backgroundState.NetworkController.providerConfig.chainId;
  // Deprecate rinkeby, ropsten and Kovan, any user that is on those we fallback to goerli
  if (chainId === '4' || chainId === '3' || chainId === '42') {
    state.engine.backgroundState.NetworkController.providerConfig = {
      chainId: (NetworksChainId as Record<string, string>).goerli,
      ticker: 'GoerliETH',
      type: GOERLI,
    };
  }
  return state;
}
