declare module 'humanize-duration' {
  function humanizeDuration(
    ms: number | null | undefined,
    options?: Record<string, unknown>,
  ): string;
  export = humanizeDuration;
}
