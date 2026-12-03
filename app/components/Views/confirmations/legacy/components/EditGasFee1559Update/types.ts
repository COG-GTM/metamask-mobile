import type BigNumber from 'bignumber.js';

// A type alias (not an interface) so it stays assignable to Record<string, unknown> handlers
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type GasFeeOptionValues = {
  suggestedMaxFeePerGas?: string;
  suggestedMaxPriorityFeePerGas?: string;
  suggestedGasLimit?: string;
};

export interface RenderInputProps {
  updateOption:
    | {
        isCancel: boolean;
        maxFeeThreshold: BigNumber.Value;
        maxPriortyFeeThreshold: BigNumber.Value;
        showAdvanced: boolean | undefined;
      }
    | undefined;
}
export interface EditGasFee1559UpdateProps {
  /**
   * The selected gas value (low, medium, high), or null when advanced options are used
   */
  selectedGasValue: string | null;
  /**
   * Gas fee options, keyed by gas level.
   */
  gasOptions: Record<string, GasFeeOptionValues | undefined>;
  /**
   * Primary currency, either ETH or Fiat
   */
  primaryCurrency: unknown;
  /**
   * Option to display speed up/cancel view
   */
  updateOption?: RenderInputProps['updateOption'];
  /**
   * If the values should animate upon update or not
   */
  animateOnChange?: boolean;
  /**
   * A string representing the network chainId
   */
  chainId?: string;
  /**
   * Function to set the gas selected value
   */
  // Method syntax keeps callers whose handler only accepts a string assignable
  onChange(option: string | null): void;
  /**
   * Function called when user cancels
   */
  onCancel: () => void;
  /**
   * Function called when user saves the new gas data
   */
  // TODO: Replace "any" with type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSave(gasTransaction: any, newGasPriceObject: GasFeeOptionValues): void;
  /**
   * Error message to show
   */
  error?: React.ReactNode;
  /**
   * Warning message to show
   */
  warning?: React.ReactNode;
  /**
   * Boolean that specifies if the gas price was suggested by the dapp
   */
  dappSuggestedGas?: boolean;
  /**
   * An array of selected gas value and lower that should be ignored.
   */
  ignoreOptions?: string[];
  /**
   * Extend options object. Object has option keys and properties will be spread
   */
  extendOptions?: Record<string, Record<string, unknown> | undefined>;
  /**
   * Recommended object with type and render function
   */
  recommended?: {
    name: string;
    render?:
      | React.ReactNode
      | ((selected: boolean, disabled: boolean) => React.ReactNode);
  };
  /**
   * Estimate option to compare with for too low warning
   */
  warningMinimumEstimateOption?: string;
  /**
   * Suggested estimate option to show recommended values
   */
  suggestedEstimateOption?: string;
  /**
   * Boolean to determine if the animation is happening
   */
  isAnimating?: boolean;
  /**
   * Extra analytics params to be send with the gas analytics
   */
  analyticsParams: Record<string, unknown> & { view?: string };
  /**
   * This is used in calculating the new gas price from the advanced view.
   * The maxFeePerGas is the max fee per gas that the user can set.
   * The maxPriorityFeePerGas is the max fee per gas that the user can set for priority transactions.
   */
  selectedGasObject: GasFeeOptionValues;
  onlyGas?: boolean;
  // Passed by callers but not used by this component
  view?: string;
}
