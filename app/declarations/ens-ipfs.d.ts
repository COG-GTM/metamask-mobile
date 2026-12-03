declare module 'eth-ens-namehash' {
  export function hash(name: string): string;
  export function normalize(name: string): string;
}

declare module '@metamask/ethjs-contract' {
  interface ContractInstance {
    [method: string]: (...args: unknown[]) => Promise<Record<number, string>>;
  }
  interface ContractFactory {
    at(address: string): ContractInstance;
  }
  const EthContract: new (eth: unknown) => (
    abi: readonly Record<string, unknown>[],
  ) => ContractFactory;
  export default EthContract;
}

declare module 'content-hash' {
  export function decode(contentHash: string): string;
  export function getCodec(contentHash: string): string;
}

declare module 'multihashes' {
  export function fromHexString(hex: string): Uint8Array;
  export function toB58String(hash: Uint8Array): string;
  export function encode(digest: Uint8Array, code: string): Uint8Array;
}
