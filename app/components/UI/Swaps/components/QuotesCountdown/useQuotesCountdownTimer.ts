import { useEffect, useMemo, useRef } from 'react';

const TICK_INTERVAL = 1000;

type RemainingTimeListener = (remainingTime: number) => void;

export interface QuotesCountdownTimer {
  getRemainingTime: () => number;
  subscribe: (listener: RemainingTimeListener) => () => void;
}

export interface UseQuotesCountdownTimerParams {
  initialRemainingTime: number;
  quotesLastFetched: number | null;
  quoteRefreshSeconds: number | null;
  isInFetch: boolean;
  /** Called on the tick that detects a new set of quotes was fetched */
  onQuotesRefreshed: () => void;
  onInFetchChange: (isInFetch: boolean) => void;
}

/**
 * Runs the quotes countdown interval without storing the remaining time in
 * React state, so the owning component only re-renders on fetch transitions.
 * Subscribers (the countdown label) receive the remaining time on every tick.
 */
const useQuotesCountdownTimer = ({
  initialRemainingTime,
  quotesLastFetched,
  quoteRefreshSeconds,
  isInFetch,
  onQuotesRefreshed,
  onInFetchChange,
}: UseQuotesCountdownTimerParams): QuotesCountdownTimer => {
  const remainingTimeRef = useRef(initialRemainingTime);
  const listenersRef = useRef(new Set<RemainingTimeListener>());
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
        (quotesLastFetched ?? 0) +
        (quoteRefreshSeconds ?? 0) * 1000 -
        Date.now() +
        1000;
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
      listenersRef.current.forEach((listener) => listener(newRemainingTime));
    }, TICK_INTERVAL);
    return () => {
      clearInterval(tick);
    };
  }, [quotesLastFetched, quoteRefreshSeconds]);

  return useMemo(
    () => ({
      getRemainingTime: () => remainingTimeRef.current,
      subscribe: (listener: RemainingTimeListener) => {
        listenersRef.current.add(listener);
        return () => {
          listenersRef.current.delete(listener);
        };
      },
    }),
    [],
  );
};

export default useQuotesCountdownTimer;
