import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import type { Colors } from '../../../../../../../util/theme/models';

export interface TransactionReviewEIP1559UpdateStyles {
  overview: (noMargin?: boolean) => ViewStyle;
  valuesContainer: ViewStyle;
  gasInfoContainer: ViewStyle;
  gasInfoIcon: (hasOrigin?: boolean | string) => TextStyle;
  amountContainer: ViewStyle;
  gasRowContainer: ViewStyle;
  gasBottomRowContainer: ViewStyle;
  hitSlop: { top: number; left: number; bottom: number; right: number };
  redInfo: TextStyle;
  timeEstimateContainer: ViewStyle;
  flex: ViewStyle;
}

const createStyles = (colors: Colors) =>
  // Style factories (overview, gasInfoIcon) are not valid NamedStyles, so the object is cast
  StyleSheet.create({
    overview: (noMargin?: boolean) => ({
      marginHorizontal: noMargin ? 0 : 24,
      paddingTop: 10,
      paddingBottom: 10,
    }),
    valuesContainer: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'flex-end',
    },
    gasInfoContainer: {
      paddingLeft: 2,
    },
    gasInfoIcon: (hasOrigin?: boolean | string) => ({
      color: hasOrigin ? colors.warning.default : colors.icon.muted,
    }),
    amountContainer: {
      flex: 1,
      paddingRight: 10,
    },
    gasRowContainer: {
      flexDirection: 'row',
      flex: 1,
      alignItems: 'center',
      marginBottom: 2,
    },
    gasBottomRowContainer: {
      marginTop: 4,
    },
    hitSlop: {
      top: 10,
      left: 10,
      bottom: 10,
      right: 10,
    },
    redInfo: {
      color: colors.error.default,
    },
    timeEstimateContainer: {
      alignItems: 'center',
      flexDirection: 'row',
    },
    flex: {
      flex: 1,
    },
  } as unknown as StyleSheet.NamedStyles<TransactionReviewEIP1559UpdateStyles>) as unknown as TransactionReviewEIP1559UpdateStyles;

export default createStyles;
