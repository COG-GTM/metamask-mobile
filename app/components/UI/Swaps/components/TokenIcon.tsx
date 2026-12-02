import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  View,
  ViewProps,
  StyleProp,
  ViewStyle,
  ImageStyle,
  TextStyle,
  ImageSourcePropType,
} from 'react-native';

import RemoteImage from '../../../Base/RemoteImage';
import Text from '../../../Base/Text';
import { useTheme } from '../../../../util/theme';
import type { Colors } from '../../../../util/theme/models';
import imageIcons from '../../../../images/image-icons';

/* eslint-disable import/no-commonjs, @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires */
const ethLogo = require('../../../../images/eth-logo-new.png');
/* eslint-enable import/no-commonjs */

const REGULAR_SIZE = 24;
const REGULAR_RADIUS = 12;
const MEDIUM_SIZE = 36;
const MEDIUM_RADIUS = 18;
const BIG_SIZE = 50;
const BIG_RADIUS = 25;
const BIGGEST_SIZE = 70;
const BIGGEST_RADIUS = 35;

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    icon: {
      width: REGULAR_SIZE,
      height: REGULAR_SIZE,
      borderRadius: REGULAR_RADIUS,
    },
    iconMedium: {
      width: MEDIUM_SIZE,
      height: MEDIUM_SIZE,
      borderRadius: MEDIUM_RADIUS,
    },
    iconBig: {
      width: BIG_SIZE,
      height: BIG_SIZE,
      borderRadius: BIG_RADIUS,
    },
    iconBiggest: {
      width: BIGGEST_SIZE,
      height: BIGGEST_SIZE,
      borderRadius: BIGGEST_RADIUS,
    },
    emptyIcon: {
      backgroundColor: colors.background.alternative,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tokenSymbol: {
      fontSize: 16,
      textAlign: 'center',
      textAlignVertical: 'center',
      color: colors.text.default,
    },
    tokenSymbolMedium: {
      fontSize: 22,
      color: colors.text.default,
    },
    tokenSymbolBig: {
      fontSize: 26,
      color: colors.text.default,
    },
  });

interface EmptyIconProps extends ViewProps {
  medium?: boolean;
  big?: boolean;
  biggest?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const EmptyIcon = ({
  medium,
  big,
  biggest,
  style,
  ...props
}: EmptyIconProps) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View
      style={[
        styles.icon,
        medium && styles.iconMedium,
        big && styles.iconBig,
        biggest && styles.iconBiggest,
        styles.emptyIcon,
        style,
      ]}
      {...props}
    />
  );
};

interface TokenIconProps {
  symbol?: string;
  icon?: string;
  medium?: boolean;
  big?: boolean;
  biggest?: boolean;
  style?: StyleProp<ViewStyle & ImageStyle>;
  testID?: string;
}

function TokenIcon({
  symbol,
  icon,
  medium,
  big,
  biggest,
  style,
  testID,
}: TokenIconProps) {
  const [showFallback, setShowFallback] = useState(false);
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const getSource = useCallback(() => {
    if (symbol === 'ETH') {
      return ethLogo;
    }

    if (symbol === 'SOL') {
      return imageIcons.SOLANA;
    }

    if (Object.keys(imageIcons).includes(symbol as string)) {
      return (imageIcons as Record<string, ImageSourcePropType>)[
        symbol as string
      ];
    }

    if (icon) {
      return { uri: icon };
    }

    return null;
  }, [symbol, icon]);
  const source = getSource();

  if (source && !showFallback) {
    return (
      <RemoteImage
        testID={testID}
        fadeIn
        source={getSource()}
        onError={() => setShowFallback(true)}
        style={[
          styles.icon,
          medium && styles.iconMedium,
          big && styles.iconBig,
          biggest && styles.iconBiggest,
          style,
        ]}
      />
    );
  }

  if (symbol) {
    return (
      <EmptyIcon
        medium={medium}
        big={big}
        biggest={biggest}
        style={style}
        testID={testID}
      >
        <Text
          style={[
            styles.tokenSymbol,
            medium && styles.tokenSymbolMedium,
            (big || biggest) && styles.tokenSymbolBig,
            biggest &&
              (styles as Record<string, StyleProp<TextStyle>>)
                .tokenSymbolBiggest,
          ]}
        >
          {symbol[0].toUpperCase()}
        </Text>
      </EmptyIcon>
    );
  }

  return <EmptyIcon medium={medium} style={style} />;
}

export default TokenIcon;
