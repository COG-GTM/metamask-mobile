declare module '@metamask/ethjs-unit' {
  import type BN from 'bnjs4';

  type UnitValue = string | number | BN | { toString(base?: number): string };

  const ethjsUnit: {
    unitMap: Record<string, string>;
    numberToString(arg: UnitValue): string;
    getValueOfUnit(unit: string): BN;
    fromWei(
      weiInput: UnitValue,
      unit: string,
      optionsInput?: { pad?: boolean; commify?: boolean },
    ): string;
    toWei(etherInput: UnitValue, unit: string): BN;
  };
  export = ethjsUnit;
}
