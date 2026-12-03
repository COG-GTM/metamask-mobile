export interface TransactionEIP1559UpdateProps {
  /**
   * Selected primary currency
   */
  primaryCurrency: unknown;
  /**
   * The network chainId
   */
  chainId: string;
  /**
   * Function called when user clicks to edit the gas fee
   */
  onEdit: () => void;
  /**
   * Boolean to determine if the total section should be hidden
   */
  hideTotal?: boolean;
  /**
   * Boolean to determine the container should have no margin
   */
  noMargin?: boolean;
  /**
   * Origin (hostname) of the dapp that suggested the gas fee
   */
  origin?: string;
  /**
   * If it's a eip1559 network and dapp suggest legact gas then it should show a warning
   */
  originWarning?: string;
  /**
   * Function to call when update animation starts
   */
  onUpdatingValuesStart?: () => void;
  /**
   * Function to call when update animation ends
   */
  onUpdatingValuesEnd?: () => void;
  /**
   * If the values should animate upon update or not
   */
  animateOnChange?: boolean;
  /**
   * Boolean to determine if the animation is happening
   */
  isAnimating?: boolean;
  /**
   * If loading should stop
   */
  gasEstimationReady?: boolean;
  /**
   * If should show legacy gas
   */
  legacy: boolean;
  /**
   * The selected gas option
   */
  gasSelected?: string | null;
  /**
   * gas object for calculating the gas transaction cost
   */
  gasObject?: Record<string, unknown>;
  gasObjectLegacy?: Record<string, unknown>;
  /**
   * update gas transaction state to parent
   */
  // TODO: Replace "any" with type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateTransactionState: any;
  onlyGas: boolean;
  multiLayerL1FeeTotal?: string;
}

export interface SkeletonProps {
  /**
   * Skeleton width
   */
  width: number;
  /**
   * if noStyle is passed to skeleton
   */
  noStyle?: boolean;
}

export interface SkeletonProps {
  /**
   * Skeleton width
   */
  width: number;
  /**
   * if noStyle is passed to skeleton
   */
  noStyle?: boolean;
}
