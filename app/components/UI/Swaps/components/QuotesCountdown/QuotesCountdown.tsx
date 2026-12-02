import React, { memo, useEffect, useRef, useState } from 'react';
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

const TICK_INTERVAL = 1000;
const HIGHLIGHT_THRESHOLD = 30000;

export interface QuotesCountdownStyles {
  timerWrapper: StyleProp<ViewStyle>;
  disabled: StyleProp<ViewStyle>;
  fetchingText: StyleProp<TextStyle>;
  timer: StyleProp<TextStyle>;
  timerHiglight: StyleProp<TextStyle>;
}

export interface QuotesCountdownProps {
  initialRemainingTime: number;
  quotesLastFetched: number;
  quoteRefreshSeconds: number;
  pollingCyclesLeft: number;
  isInPolling: boolean;
  isInFetch: boolean;
  disabled: boolean;
  styles: QuotesCountdownStyles;
  onPress: () => void;
  /** Called on the tick that detects a new set of quotes was fetched */
  onQuotesRefreshed: () => void;
  onInFetchChange: (isInFetch: boolean) => void;
}

/**
 * Owns the per-second quotes countdown so that only this subtree re-renders
 * on every tick instead of the whole quotes view.
 */
const QuotesCountdown = ({
  initialRemainingTime,
  quotesLastFetched,
  quoteRefreshSeconds,
  pollingCyclesLeft,
  isInPolling,
  isInFetch,
  disabled,
  styles,
  onPress,
  onQuotesRefreshed,
  onInFetchChange,
}: QuotesCountdownProps) => {
  const [remainingTime, setRemainingTime] = useState(initialRemainingTime);
  const remainingTimeRef = useRef(initialRemainingTime);
  const isInFetchRef = useRef(isInFetch);
  const onQuotesRefreshedRef = useRef(onQuotesRefreshed);
  const onInFetchChangeRef = useRef(onInFetchChange);

  useEffect(() => {
    isInFetchRef.current = isInFetch;
    onQuotesRefreshedRef.current = onQuotesRefreshed;
    onInFetchChangeRef.current = onInFetchChange;
  }, [isInFetch, onQuotesRefreshed, onInFetchChange]);

  useEffect(() => {
    const tick = setInterval(() => {
      const newRemainingTime =
        quotesLastFetched + quoteRefreshSeconds * 1000 - Date.now() + 1000;
      // If newRemainingTime > remainingTime means that a new set of quotes were fetched
      if (newRemainingTime > remainingTimeRef.current) {
        onQuotesRefreshedRef.current();
      }

      // If newRemainingTime < 0 means that quotes are still being fetched
      // then we show a loader
      if (!isInFetchRef.current && newRemainingTime < 0) {
        isInFetchRef.current = true;
        onInFetchChangeRef.current(true);
      } else if (isInFetchRef.current && newRemainingTime > 0) {
        isInFetchRef.current = false;
        onInFetchChangeRef.current(false);
      }

      remainingTimeRef.current = newRemainingTime;
      setRemainingTime(newRemainingTime);
    }, TICK_INTERVAL);
    return () => {
      clearInterval(tick);
    };
  }, [quotesLastFetched, quoteRefreshSeconds]);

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
