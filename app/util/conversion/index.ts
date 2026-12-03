/* Currency Conversion Utility
 * This utility function can be used for converting currency related values within metamask.
 * The caller should be able to pass it a value, along with information about the value's
 * numeric base, denomination and currency, and the desired numeric base, denomination and
 * currency. It should return a single value.
 *
 * @param {(number | string | BN)} value - The value to convert.
 * @param {Object} [options] - Options to specify details of the conversion
 * @param {string} [options.fromCurrency = 'ETH' | 'USD'] - The currency of the passed value
 * @param {string} [options.toCurrency = 'ETH' | 'USD'] - The desired currency of the result
 * @param {string} [options.fromNumericBase = 'hex' | 'dec' | 'BN'] - The numeric basic of the passed value.
 * @param {string} [options.toNumericBase = 'hex' | 'dec' | 'BN'] - The desired numeric basic of the result.
 * @param {string} [options.fromDenomination = 'WEI'] - The denomination of the passed value
 * @param {string} [options.numberOfDecimals] - The desired number of decimals in the result
 * @param {string} [options.roundDown] - The desired number of decimals to round down to
 * @param {number} [options.conversionRate] - The rate to use to make the fromCurrency -> toCurrency conversion
 * @returns {(number | string | BN)}
 *
 * The utility passes value along with the options as a single object to the `converter` function.
 * `converter` conditional modifies the supplied `value` property, depending
 * on the accompanying options.
 */

import BigNumber from 'bignumber.js';
import BN from 'bnjs4';

import { stripHexPrefix } from 'ethereumjs-util';

// Big Number Constants
const BIG_NUMBER_WEI_MULTIPLIER = new BigNumber('1000000000000000000');
const BIG_NUMBER_GWEI_MULTIPLIER = new BigNumber('1000000000');
const BIG_NUMBER_ETH_MULTIPLIER = new BigNumber('1');

export type NumericBase = 'hex' | 'dec' | 'BN';
export type EthDenomination = 'WEI' | 'GWEI' | 'ETH';
export type NumericValue = number | string | BN | BigNumber;

/**
 * Result type of a conversion, based on the requested `toNumericBase`.
 */
export type ConversionResult<T extends NumericBase | undefined> = T extends
  | 'hex'
  | 'dec'
  ? string
  : T extends 'BN'
  ? BN
  : BigNumber;

export interface ConverterOptions<
  T extends NumericBase | undefined = NumericBase | undefined,
> {
  fromNumericBase?: NumericBase;
  fromDenomination?: EthDenomination;
  fromCurrency?: string | null;
  toNumericBase?: T;
  toDenomination?: EthDenomination;
  toCurrency?: string | null;
  numberOfDecimals?: number;
  conversionRate?: number | string | BigNumber | null;
  invertConversionRate?: boolean;
  roundDown?: number;
}

interface ConverterInput<T extends NumericBase | undefined>
  extends ConverterOptions<T> {
  value: NumericValue;
}

// Setter Maps
const toBigNumber = {
  hex: (n: NumericValue) => new BigNumber(stripHexPrefix(n as string), 16),
  dec: (n: NumericValue) => new BigNumber(String(n), 10),
  BN: (n: NumericValue) => new BigNumber(n.toString(16), 16),
};
const toNormalizedDenomination = {
  WEI: (bigNumber: BigNumber) => bigNumber.div(BIG_NUMBER_WEI_MULTIPLIER),
  GWEI: (bigNumber: BigNumber) => bigNumber.div(BIG_NUMBER_GWEI_MULTIPLIER),
  ETH: (bigNumber: BigNumber) => bigNumber.div(BIG_NUMBER_ETH_MULTIPLIER),
};
const toSpecifiedDenomination = {
  WEI: (bigNumber: BigNumber) =>
    bigNumber.times(BIG_NUMBER_WEI_MULTIPLIER).decimalPlaces(0),
  GWEI: (bigNumber: BigNumber) =>
    bigNumber.times(BIG_NUMBER_GWEI_MULTIPLIER).decimalPlaces(9),
  ETH: (bigNumber: BigNumber) =>
    bigNumber.times(BIG_NUMBER_ETH_MULTIPLIER).decimalPlaces(9),
};
const baseChange = {
  hex: (n: BigNumber) => n.toString(16),
  dec: (n: BigNumber) => new BigNumber(n).toString(10),
  BN: (n: BigNumber) => new BN(n.toString(16)),
};

// Utility function for checking base types
const isValidBase = (base: unknown): base is number =>
  Number.isInteger(base) && (base as number) > 1;

/**
 * Defines the base type of numeric value
 * @typedef {('hex' | 'dec' | 'BN')} NumericBase
 */

/**
 * Defines which type of denomination a value is in
 * @typedef {('WEI' | 'GWEI' | 'ETH')} EthDenomination
 */

/**
 * Utility method to convert a value between denominations, formats and currencies.
 * @param {Object} input
 * @param {string | BigNumber} input.value
 * @param {NumericBase} input.fromNumericBase
 * @param {EthDenomination} [input.fromDenomination]
 * @param {string} [input.fromCurrency]
 * @param {NumericBase} input.toNumericBase
 * @param {EthDenomination} [input.toDenomination]
 * @param {string} [input.toCurrency]
 * @param {number} [input.numberOfDecimals]
 * @param {number} [input.conversionRate]
 * @param {boolean} [input.invertConversionRate]
 * @param {string} [input.roundDown]
 */
const converter = <T extends NumericBase | undefined = undefined>({
  value,
  fromNumericBase,
  fromDenomination,
  fromCurrency,
  toNumericBase,
  toDenomination,
  toCurrency,
  numberOfDecimals,
  conversionRate,
  invertConversionRate,
  roundDown,
}: ConverterInput<T>): ConversionResult<T> => {
  // The value is assumed to already be a BigNumber when no `fromNumericBase` is given.
  let convertedValue: BigNumber = fromNumericBase
    ? toBigNumber[fromNumericBase](value)
    : (value as BigNumber);

  if (fromDenomination) {
    convertedValue = toNormalizedDenomination[fromDenomination](convertedValue);
  }

  if (fromCurrency !== toCurrency) {
    if (conversionRate === null || conversionRate === undefined) {
      throw new Error(
        `Converting from ${fromCurrency} to ${toCurrency} requires a conversionRate, but one was not provided`,
      );
    }
    let rate = toBigNumber.dec(conversionRate);
    if (invertConversionRate) {
      rate = new BigNumber(1.0).div(conversionRate as BigNumber.Value);
    }
    convertedValue = convertedValue.times(rate);
  }

  if (toDenomination) {
    convertedValue = toSpecifiedDenomination[toDenomination](convertedValue);
  }

  if (numberOfDecimals) {
    convertedValue = convertedValue.decimalPlaces(
      numberOfDecimals,
      BigNumber.ROUND_HALF_DOWN,
    );
  }

  if (roundDown) {
    convertedValue = convertedValue.decimalPlaces(
      roundDown,
      BigNumber.ROUND_DOWN,
    );
  }

  if (toNumericBase) {
    return baseChange[toNumericBase](convertedValue) as ConversionResult<T>;
  }
  return convertedValue as ConversionResult<T>;
};

const conversionUtil = <T extends NumericBase | undefined = undefined>(
  value: NumericValue | null | undefined,
  {
    fromCurrency = null,
    toCurrency = fromCurrency,
    fromNumericBase,
    toNumericBase,
    fromDenomination,
    toDenomination,
    numberOfDecimals,
    conversionRate,
    invertConversionRate,
  }: Omit<ConverterOptions<T>, 'roundDown'>,
): ConversionResult<T> | 0 => {
  if (fromCurrency !== toCurrency && !conversionRate) {
    return 0;
  }
  return converter({
    fromCurrency,
    toCurrency,
    fromNumericBase,
    toNumericBase,
    fromDenomination,
    toDenomination,
    numberOfDecimals,
    conversionRate,
    invertConversionRate,
    value: value || '0',
  });
};

const getBigNumber = (value: NumericValue, base?: number): BigNumber => {
  if (!isValidBase(base)) {
    throw new Error('Must specify valid base');
  }

  // We don't include 'number' here, because BigNumber will throw if passed
  // a number primitive it considers unsafe.
  if (typeof value === 'string' || value instanceof BigNumber) {
    return new BigNumber(value, base as number);
  }

  return new BigNumber(String(value), base);
};

interface AddSubtractOptions<T extends NumericBase | undefined>
  extends ConverterOptions<T> {
  aBase?: number;
  bBase?: number;
}

interface MultiplyOptions<T extends NumericBase | undefined>
  extends ConverterOptions<T> {
  multiplicandBase?: number;
  multiplierBase?: number;
}

const addCurrencies = <T extends NumericBase | undefined = undefined>(
  a: NumericValue,
  b: NumericValue,
  options: AddSubtractOptions<T> = {},
): ConversionResult<T> => {
  const { aBase, bBase, ...conversionOptions } = options;

  if (!isValidBase(aBase) || !isValidBase(bBase)) {
    throw new Error('Must specify valid aBase and bBase');
  }
  const value = getBigNumber(a, aBase).plus(getBigNumber(b, bBase));

  return converter<T>({
    value,
    ...conversionOptions,
  });
};

const subtractCurrencies = <T extends NumericBase | undefined = undefined>(
  a: NumericValue,
  b: NumericValue,
  options: AddSubtractOptions<T> = {},
): ConversionResult<T> => {
  const { aBase, bBase, ...conversionOptions } = options;

  if (!isValidBase(aBase) || !isValidBase(bBase)) {
    throw new Error('Must specify valid aBase and bBase');
  }

  const value = getBigNumber(a, aBase).minus(getBigNumber(b, bBase));

  return converter<T>({
    value,
    ...conversionOptions,
  });
};

const multiplyCurrencies = <T extends NumericBase | undefined = undefined>(
  a: NumericValue,
  b: NumericValue,
  options: MultiplyOptions<T> = {},
): ConversionResult<T> => {
  const { multiplicandBase, multiplierBase, ...conversionOptions } = options;

  if (!isValidBase(multiplicandBase) || !isValidBase(multiplierBase)) {
    throw new Error('Must specify valid multiplicandBase and multiplierBase');
  }

  const value = getBigNumber(a, multiplicandBase).times(
    getBigNumber(b, multiplierBase),
  );

  return converter<T>({
    value,
    ...conversionOptions,
  });
};

const conversionGreaterThan = (
  { ...firstProps }: ConverterInput<undefined>,
  { ...secondProps }: ConverterInput<undefined>,
): boolean => {
  const firstValue = converter({ ...firstProps });
  const secondValue = converter({ ...secondProps });

  return firstValue.gt(secondValue);
};

const conversionLessThan = (
  { ...firstProps }: ConverterInput<undefined>,
  { ...secondProps }: ConverterInput<undefined>,
): boolean => {
  const firstValue = converter({ ...firstProps });
  const secondValue = converter({ ...secondProps });

  return firstValue.lt(secondValue);
};

const conversionMax = (
  { ...firstProps }: ConverterInput<undefined>,
  { ...secondProps }: ConverterInput<undefined>,
): NumericValue => {
  const firstIsGreater = conversionGreaterThan(
    { ...firstProps },
    { ...secondProps },
  );

  return firstIsGreater ? firstProps.value : secondProps.value;
};

// bignumber.js v4 comparison names; kept as-is to preserve existing runtime calls.
interface LegacyBigNumberComparisons {
  greaterThanOrEqualTo(n: BigNumber): boolean;
  lessThanOrEqualTo(n: BigNumber): boolean;
}

const conversionGTE = (
  { ...firstProps }: ConverterInput<undefined>,
  { ...secondProps }: ConverterInput<undefined>,
): boolean => {
  const firstValue = converter({ ...firstProps });
  const secondValue = converter({ ...secondProps });
  return (
    firstValue as unknown as LegacyBigNumberComparisons
  ).greaterThanOrEqualTo(secondValue);
};

const conversionLTE = (
  { ...firstProps }: ConverterInput<undefined>,
  { ...secondProps }: ConverterInput<undefined>,
): boolean => {
  const firstValue = converter({ ...firstProps });
  const secondValue = converter({ ...secondProps });
  return (
    firstValue as unknown as LegacyBigNumberComparisons
  ).lessThanOrEqualTo(secondValue);
};

const toNegative = <T extends NumericBase | undefined = undefined>(
  n: NumericValue,
  options: MultiplyOptions<T> = {},
): ConversionResult<T> => multiplyCurrencies(n, -1, options);

export {
  conversionUtil,
  addCurrencies,
  multiplyCurrencies,
  conversionGreaterThan,
  conversionLessThan,
  conversionGTE,
  conversionLTE,
  conversionMax,
  toNegative,
  subtractCurrencies,
};
