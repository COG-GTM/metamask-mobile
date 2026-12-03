// `app/util/collectibles-transfer.json` imported without its extension
declare module '*/collectibles-transfer' {
  const collectiblesTransferInformation: Record<
    string,
    { name: string; tradable: boolean; method?: string }
  >;
  export default collectiblesTransferInformation;
}
