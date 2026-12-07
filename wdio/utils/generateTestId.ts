export default <T extends string | undefined = undefined>(
  _Platform: unknown,
  id?: T,
): { testID: T } => ({
  testID: id as T,
});
