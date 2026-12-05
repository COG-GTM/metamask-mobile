interface MigrationState {
  networkOnboarded?: {
    networkOnboardedState?: Record<string, unknown>;
  };
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  // Kept verbatim from the original JS migration
  // eslint-disable-next-line @typescript-eslint/prefer-optional-chain
  if (state.networkOnboarded && state.networkOnboarded.networkOnboardedState) {
    state.networkOnboarded.networkOnboardedState = {};
  }
  return state;
}
