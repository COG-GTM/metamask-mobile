declare module 'ethjs-ens' {
  export default class ENS {
    constructor(options: { provider: unknown; network: string });
    lookup(name: string): Promise<string>;
    reverse(address: string): Promise<string>;
  }
}
