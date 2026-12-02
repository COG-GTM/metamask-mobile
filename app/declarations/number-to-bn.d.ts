declare module 'number-to-bn' {
  import type BN from 'bnjs4';

  function numberToBN(arg: unknown): BN;
  export = numberToBN;
}
