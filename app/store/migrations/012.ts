interface MigrationState {
  engine: {
    backgroundState: {
      CollectiblesController?: Record<string, unknown>;
      CollectibleDetectionController?: unknown;
      NftController: unknown;
      NftDetectionController: unknown;
      PreferencesController: {
        useNftDetection?: unknown;
        useCollectibleDetection?: unknown;
      };
    };
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  const {
    allCollectibles,
    allCollectibleContracts,
    ignoredCollectibles,
    ...unexpectedCollectiblesControllerState
  } = state.engine.backgroundState.CollectiblesController as Record<
    string,
    unknown
  >;
  state.engine.backgroundState.NftController = {
    ...unexpectedCollectiblesControllerState,
    allNfts: allCollectibles,
    allNftContracts: allCollectibleContracts,
    ignoredNfts: ignoredCollectibles,
  };
  delete state.engine.backgroundState.CollectiblesController;

  state.engine.backgroundState.NftDetectionController =
    state.engine.backgroundState.CollectibleDetectionController;
  delete state.engine.backgroundState.CollectibleDetectionController;

  state.engine.backgroundState.PreferencesController.useNftDetection =
    state.engine.backgroundState.PreferencesController.useCollectibleDetection;
  delete state.engine.backgroundState.PreferencesController
    .useCollectibleDetection;

  return state;
}
