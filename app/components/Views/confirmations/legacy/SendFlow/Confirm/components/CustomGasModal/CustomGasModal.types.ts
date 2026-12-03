export interface GasDataRecord {
  error?: string;
  [key: string]: unknown;
}

export interface CustomGasModalProps {
  gasSelected: string | null;
  onChange?: (gas: string) => void;
  onCancel?: () => void;
  animateOnChange?: boolean;
  isAnimating?: boolean;
  onlyGas: boolean;
  validateAmount: ({
    transaction,
    total,
  }: {
    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    transaction: any;
    total: string;
  }) => string | undefined;
  legacy: boolean;
  legacyGasData?: GasDataRecord;
  EIP1559GasData?: GasDataRecord;
  EIP1559GasTxn?: GasDataRecord;
  // Method syntax keeps callers whose handlers only accept a string assignable
  onGasChanged(gas: string | null): void;
  onGasCanceled(gas: string | null): void;
  // Method syntax keeps callers whose handler requires `gasSelect` assignable
  updateGasState(state: {
    gasTxn: GasDataRecord;
    gasObj: GasDataRecord;
    gasSelect?: string | null;
    txnType: boolean;
  }): void;
}
