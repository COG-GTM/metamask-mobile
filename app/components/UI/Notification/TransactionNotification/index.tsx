/* eslint-disable @typescript-eslint/no-shadow -- names kept verbatim from the JS implementation */
import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import { connect, ConnectedProps } from 'react-redux';
import Animated, { SharedValue, useSharedValue } from 'react-native-reanimated';
import {
  type TransactionMeta,
  CANCEL_RATE,
  SPEED_UP_RATE,
} from '@metamask/transaction-controller';
import type { Hex } from '@metamask/utils';
import type { RootState } from '../../../../reducers';
import type {
  InAppNotification,
  NotificationTransaction,
} from '../../../../reducers/notification';
import type { Colors } from '../../../../util/theme/models';
import { strings } from '../../../../../locales/i18n';
import Engine from '../../../../core/Engine';
import { renderFromWei, fastSplit } from '../../../../util/number';
import { validateTransactionActionBalance } from '../../../../util/transactions';
import {
  fontStyles,
  colors as importedColors,
} from '../../../../styles/common';
import decodeTransaction, {
  DecodeTransactionInput,
  TransactionDetailsData,
  TransactionElementData,
} from '../../TransactionElement/utils';
import TransactionActionContent from '../../TransactionActionModal/TransactionActionContent';
import ActionContent from '../../ActionModal/ActionContent';
import Ionicons from 'react-native-vector-icons/Ionicons';
import TransactionDetails from '../../TransactionElement/TransactionDetails';
import BaseNotification from './../BaseNotification';
import Device from '../../../../util/device';
import ElevatedView from 'react-native-elevated-view';
import BigNumber from 'bignumber.js';
import { collectibleContractsSelector } from '../../../../reducers/collectibles';
import { useTheme } from '../../../../util/theme';
import {
  selectChainId,
  selectEvmTicker,
} from '../../../../selectors/networkController';
import {
  selectConversionRate,
  selectCurrentCurrency,
} from '../../../../selectors/currencyRateController';
import { selectTokensByAddress } from '../../../../selectors/tokensController';
import { selectContractExchangeRates } from '../../../../selectors/tokenRatesController';
import { selectAccounts } from '../../../../selectors/accountTrackerController';
import { speedUpTransaction } from '../../../../util/transaction-controller';
import { selectSelectedInternalAccountFormattedAddress } from '../../../../selectors/accountsController';

const WINDOW_WIDTH = Dimensions.get('window').width;
const ACTION_CANCEL = 'cancel';
const ACTION_SPEEDUP = 'speedup';
const EMPTY_ARRAY: never[] = [];
const EMPTY_OBJECT: Record<string, unknown> = {};

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    absoluteFill: {
      ...StyleSheet.absoluteFillObject,
    },
    titleWrapper: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      flexDirection: 'row',
    },
    title: {
      flex: 1,
      textAlign: 'center',
      fontSize: 18,
      marginVertical: 12,
      marginHorizontal: 24,
      color: colors.text.default,
      ...fontStyles.bold,
    },
    notification: {
      position: 'absolute',
      bottom: 0,
      paddingBottom: Device.isIphoneX() ? 20 : 10,
      left: 0,
      right: 0,
      backgroundColor: importedColors.transparent,
    },
    modalTypeViewBrowser: {
      bottom: Device.isIphoneX() ? 70 : 60,
    },
    closeIcon: {
      paddingTop: 4,
      position: 'absolute',
      right: 16,
      color: colors.icon.default,
    },
    modalsContainer: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: '200%',
      flexDirection: 'row',
      backgroundColor: colors.overlay.default,
    },
    modalOverlay: {
      justifyContent: 'center',
      alignItems: 'center',
      flex: 1,
    },
    modalContainer: {
      width: '90%',
      borderRadius: 10,
      backgroundColor: colors.background.default,
    },
    elevatedView: {
      backgroundColor: importedColors.transparent,
    },
  });

interface TransactionNotificationOwnProps {
  /**
   * Boolean that determines if the notification is rendered in the browser view
   */
  isInBrowserView?: boolean;
  /**
   * Animated value used to slide the notification in and out
   */
  notificationAnimated: SharedValue<number>;
  /**
   * Callback to close the notification
   */
  onClose: () => void;
  /**
   * Starts an animated timing on the given shared value
   */
  animatedTimingStart: (
    animatedRef: SharedValue<number>,
    toValue: number,
    callback?: () => void,
  ) => void;
  /**
   * Current notification object
   */
  currentNotification: InAppNotification;
}

type TransactionValidationInput = Parameters<
  typeof validateTransactionActionBalance
>[0];

function TransactionNotification(props: TransactionNotificationProps) {
  const {
    accounts,
    currentNotification,
    isInBrowserView,
    notificationAnimated,
    onClose,
    transactions,
    animatedTimingStart,
    smartTransactions,
    selectedAddress,
    ticker,
    chainId,
    conversionRate,
    currentCurrency,
    contractExchangeRates,
    collectibleContracts,
    tokens,
    primaryCurrency,
    swapsTransactions,
    swapsTokens,
  } = props;
  // exchangeRate is not mapped from state; kept to preserve the decoded args
  const { exchangeRate } = props as TransactionNotificationProps & {
    exchangeRate?: number;
  };
  const notificationTxId = (
    currentNotification.transaction as NotificationTransaction
  ).id;

  const [transactionDetails, setTransactionDetails] = useState<
    TransactionDetailsData | undefined
  >(undefined);
  const [transactionElement, setTransactionElement] = useState<
    TransactionElementData | undefined
  >(undefined);
  const [tx, setTx] = useState<TransactionMeta>({} as TransactionMeta);
  const [transactionDetailsIsVisible, setTransactionDetailsIsVisible] =
    useState(false);
  const [transactionAction, setTransactionAction] = useState<
    string | undefined
  >(undefined);
  const [transactionActionDisabled, setTransactionActionDisabled] =
    useState(false);

  const detailsYAnimated = useSharedValue(0);
  const actionXAnimated = useSharedValue(0);
  const detailsAnimated = useSharedValue(0);

  const { colors } = useTheme();
  const styles = createStyles(colors);

  const detailsFadeIn = useCallback(async () => {
    setTransactionDetailsIsVisible(true);
    setTimeout(() => animatedTimingStart(detailsAnimated, 1), 500);
  }, [setTransactionDetailsIsVisible, animatedTimingStart, detailsAnimated]);

  const animateActionTo = useCallback(
    (position: number) => {
      animatedTimingStart(detailsYAnimated, position);
      animatedTimingStart(actionXAnimated, position);
    },
    [animatedTimingStart, actionXAnimated, detailsYAnimated],
  );

  const onCloseDetails = useCallback(() => {
    animatedTimingStart(detailsAnimated, 0);
    setTimeout(() => setTransactionDetailsIsVisible(false), 1000);
  }, [animatedTimingStart, setTransactionDetailsIsVisible, detailsAnimated]);

  const onCloseNotification = useCallback(() => {
    onCloseDetails();
    setTimeout(() => onClose(), 1000);
  }, [onCloseDetails, onClose]);

  const onSpeedUpPress = useCallback(() => {
    const transactionActionDisabled = validateTransactionActionBalance(
      tx as unknown as TransactionValidationInput,
      SPEED_UP_RATE,
      accounts,
    );
    setTransactionAction(ACTION_SPEEDUP);
    setTransactionActionDisabled(transactionActionDisabled);
    animateActionTo(-WINDOW_WIDTH);
  }, [
    setTransactionAction,
    setTransactionActionDisabled,
    animateActionTo,
    tx,
    accounts,
  ]);

  const onCancelPress = useCallback(() => {
    const transactionActionDisabled = validateTransactionActionBalance(
      tx as unknown as TransactionValidationInput,
      CANCEL_RATE,
      accounts,
    );
    setTransactionAction(ACTION_CANCEL);
    setTransactionActionDisabled(transactionActionDisabled);
    animateActionTo(-WINDOW_WIDTH);
  }, [
    setTransactionAction,
    setTransactionActionDisabled,
    animateActionTo,
    tx,
    accounts,
  ]);

  const onActionFinish = useCallback(
    () => animateActionTo(0),
    [animateActionTo],
  );

  const safelyExecute = useCallback(
    (callback: () => void) => {
      try {
        callback();
      } catch (e) {
        // ignore because transaction already went through
      }
      onActionFinish();
    },
    [onActionFinish],
  );

  const speedUpTx = useCallback(() => {
    safelyExecute(() => speedUpTransaction(tx?.id));
  }, [safelyExecute, tx]);

  const stopTransaction = useCallback(() => {
    safelyExecute(() =>
      Engine.context.TransactionController.stopTransaction(tx?.id),
    );
  }, [safelyExecute, tx]);

  const notifiedTx = useMemo(
    () =>
      transactions.find(({ id }: TransactionMeta) => id === notificationTxId),
    [transactions, notificationTxId],
  );

  const decodeSeqRef = useRef(0);
  const appliedDecodeSeqRef = useRef(0);
  const notificationTxIdRef = useRef(notificationTxId);

  useEffect(() => {
    notificationTxIdRef.current = notificationTxId;
  }, [notificationTxId]);

  useEffect(() => {
    if (!notifiedTx) return;
    const txToDecode = notifiedTx;
    const seq = ++decodeSeqRef.current;
    async function getTransactionInfo() {
      const [transactionElement, transactionDetails] = await decodeTransaction({
        tx: txToDecode,
        selectedAddress,
        ticker,
        chainId,
        conversionRate,
        currentCurrency,
        exchangeRate,
        contractExchangeRates,
        collectibleContracts,
        tokens,
        primaryCurrency,
        swapsTransactions,
        swapsTokens,
      } as unknown as DecodeTransactionInput);
      // Drop results for a previous notification, or older than one already applied.
      if (
        notificationTxIdRef.current !== txToDecode.id ||
        seq < appliedDecodeSeqRef.current
      )
        return;
      appliedDecodeSeqRef.current = seq;
      setTx(txToDecode);
      setTransactionElement(transactionElement);
      setTransactionDetails(transactionDetails);
    }
    getTransactionInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    notifiedTx,
    smartTransactions,
    selectedAddress,
    ticker,
    chainId,
    conversionRate,
    currentCurrency,
    exchangeRate,
    contractExchangeRates,
    collectibleContracts,
    tokens,
    primaryCurrency,
    swapsTransactions,
    swapsTokens,
  ]);

  const gasFee = useMemo(() => {
    const existingGasPrice = new BigNumber(tx?.txParams?.gasPrice || '0x0');
    // fastSplit strips decimals coming from the 'times' operation
    return fastSplit(
      existingGasPrice
        .times(
          transactionAction === ACTION_CANCEL ? CANCEL_RATE : SPEED_UP_RATE,
        )
        .toString(),
    );
  }, [tx, transactionAction]);

  useEffect(() => onCloseNotification(), [onCloseNotification]);

  // Don't show submitted notification for STX b/c we only know when it's confirmed,
  // o/w a submitted notification will show up after it's confirmed, then a confirmed notification will show up immediately after
  if (tx.status === 'submitted') {
    const smartTx = smartTransactions.find(
      (stx: { txHash?: string }) => stx.txHash === tx.hash,
    );
    if (smartTx) {
      return null;
    }
  }

  return (
    <>
      <Animated.View
        style={[
          styles.notification,
          isInBrowserView && styles.modalTypeViewBrowser,
          {
            transform: [{ translateY: notificationAnimated }],
          },
        ]}
      >
        <ElevatedView style={styles.elevatedView} elevation={100}>
          <BaseNotification
            status={currentNotification.status}
            data={{
              ...tx?.txParams,
              ...currentNotification.transaction,
              title: transactionElement?.notificationKey as string | undefined,
            }}
            onPress={detailsFadeIn}
            onHide={onCloseNotification}
          />
        </ElevatedView>
      </Animated.View>
      {transactionDetailsIsVisible && (
        <View style={styles.modalsContainer}>
          <View style={[styles.modalOverlay]}>
            <View style={styles.modalContainer}>
              <View style={styles.titleWrapper}>
                <Text style={styles.title} onPress={onCloseDetails}>
                  {transactionElement?.actionKey}
                </Text>
                <Ionicons
                  onPress={onCloseDetails}
                  name={'close'}
                  size={38}
                  style={styles.closeIcon}
                />
              </View>
              <TransactionDetails
                transactionObject={tx}
                transactionDetails={
                  transactionDetails as TransactionDetailsData
                }
                close={onCloseDetails}
                showSpeedUpModal={onSpeedUpPress}
                showCancelModal={onCancelPress}
              />
            </View>
          </View>
          <View style={[styles.modalOverlay]}>
            <View style={styles.modalContainer}>
              <ActionContent
                onCancelPress={onActionFinish}
                onConfirmPress={
                  transactionAction === ACTION_CANCEL
                    ? stopTransaction
                    : speedUpTx
                }
                confirmText={strings('transaction.lets_try')}
                confirmButtonMode={'confirm'}
                cancelText={strings('transaction.nevermind')}
                confirmDisabled={transactionActionDisabled}
              >
                <TransactionActionContent
                  confirmDisabled={transactionActionDisabled}
                  feeText={`${renderFromWei(gasFee)} ${strings('unit.eth')}`}
                  titleText={strings(
                    `transaction.${transactionAction}_tx_title`,
                  )}
                  gasTitleText={strings(
                    `transaction.gas_${transactionAction}_fee`,
                  )}
                  descriptionText={strings(
                    `transaction.${transactionAction}_tx_message`,
                  )}
                />
              </ActionContent>
            </View>
          </View>
        </View>
      )}
    </>
  );
}

const mapStateToProps = (state: RootState) => {
  const chainId = selectChainId(state);

  const {
    SmartTransactionsController,
    TransactionController,
    SwapsController,
  } = state.engine.backgroundState;

  const smartTransactions =
    SmartTransactionsController?.smartTransactionsState?.smartTransactions?.[
      chainId as Hex
    ] || EMPTY_ARRAY;

  return {
    accounts: selectAccounts(state),
    selectedAddress: selectSelectedInternalAccountFormattedAddress(state),
    transactions: TransactionController.transactions,
    ticker: selectEvmTicker(state),
    chainId,
    tokens: selectTokensByAddress(state),
    collectibleContracts: collectibleContractsSelector(state),
    contractExchangeRates: selectContractExchangeRates(state),
    conversionRate: selectConversionRate(state),
    currentCurrency: selectCurrentCurrency(state),
    primaryCurrency: state.settings.primaryCurrency,
    swapsTransactions:
      (
        TransactionController as unknown as {
          swapsTransactions?: Record<string, unknown>;
        }
      ).swapsTransactions || EMPTY_OBJECT,
    swapsTokens: SwapsController.tokens,
    smartTransactions,
  };
};

const connector = connect(mapStateToProps);

type TransactionNotificationProps = TransactionNotificationOwnProps &
  ConnectedProps<typeof connector>;

export default connector(TransactionNotification);
