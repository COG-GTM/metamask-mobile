interface MigrationState {
  recents?: unknown;
}

export default function migrate(persistedState: unknown) {
  const state = persistedState as MigrationState;
  if (state.recents) {
    delete state.recents;
  }
  return state;
}
