import React, { memo, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleProp,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Text from '../../../../Base/Text';
import { strings } from '../../../../../../locales/i18n';
import type { QuotesCountdownTimer } from './useQuotesCountdownTimer';

const HIGHLIGHT_THRESHOLD = 30000;

export interface QuotesCountdownStyles {
  timerWrapper: StyleProp<ViewStyle>;
  disabled: StyleProp<ViewStyle>;
  fetchingText: StyleProp<TextStyle>;
  timer: StyleProp<TextStyle>;
  timerHiglight: StyleProp<TextStyle>;
}

export interface QuotesCountdownProps {
  timer: QuotesCountdownTimer;
  pollingCyclesLeft: number;
  isInPolling: boolean;
  isInFetch: boolean;
  disabled: boolean;
  styles: QuotesCountdownStyles;
  onPress: () => void;
}

/**
 * Renders the per-second quotes countdown so that only this subtree re-renders
 * on every tick instead of the whole quotes view.
 */
const QuotesCountdown = ({
  timer,
  pollingCyclesLeft,
  isInPolling,
  isInFetch,
  disabled,
  styles,
  onPress,
}: QuotesCountdownProps) => {
  const [remainingTime, setRemainingTime] = useState(timer.getRemainingTime);

  useEffect(() => {
    setRemainingTime(timer.getRemainingTime());
    return timer.subscribe(setRemainingTime);
  }, [timer]);

  if (!isInPolling) {
    return (
      <View style={[styles.timerWrapper, disabled && styles.disabled]}>
        <Text>...</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[styles.timerWrapper, disabled && styles.disabled]}
    >
      {isInFetch ? (
        <>
          <ActivityIndicator size="small" />
          <Text style={styles.fetchingText}>
            {' '}
            {strings('swaps.fetching_new_quotes')}
          </Text>
        </>
      ) : (
        <Text primary>
          {pollingCyclesLeft > 0
            ? strings('swaps.new_quotes_in')
            : strings('swaps.quotes_expire_in')}{' '}
          <Text
            bold
            primary
            style={[
              styles.timer,
              remainingTime < HIGHLIGHT_THRESHOLD && styles.timerHiglight,
            ]}
          >
            {new Date(remainingTime).toISOString().substr(15, 4)}
          </Text>
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default memo(QuotesCountdown);
