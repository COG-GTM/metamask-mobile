import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import QuotesCountdown, { QuotesCountdownProps } from './QuotesCountdown';
import useQuotesCountdownTimer, {
  UseQuotesCountdownTimerParams,
} from './useQuotesCountdownTimer';

const NOW = 1_700_000_000_000;
const HIGHLIGHT_COLOR = '#ff0000';
const TEXT_COLOR = '#000000';

const styles = StyleSheet.create({
  timerWrapper: { padding: 1 },
  disabled: { opacity: 0.4 },
  fetchingText: { color: TEXT_COLOR },
  timer: { fontWeight: 'bold' },
  timerHiglight: { color: HIGHLIGHT_COLOR },
});

type HarnessProps = UseQuotesCountdownTimerParams &
  Omit<QuotesCountdownProps, 'timer'> & { showCountdown?: boolean };

// Mirrors QuotesView: the timer hook lives in the parent, the label is a child
const Harness = ({
  initialRemainingTime,
  quotesLastFetched,
  quoteRefreshSeconds,
  onQuotesRefreshed,
  onInFetchChange,
  showCountdown = true,
  ...countdownProps
}: HarnessProps) => {
  const timer = useQuotesCountdownTimer({
    initialRemainingTime,
    quotesLastFetched,
    quoteRefreshSeconds,
    isInFetch: countdownProps.isInFetch,
    onQuotesRefreshed,
    onInFetchChange,
  });
  return showCountdown ? (
    <QuotesCountdown timer={timer} {...countdownProps} />
  ) : null;
};

const buildProps = (overrides: Partial<HarnessProps> = {}): HarnessProps => ({
  initialRemainingTime: 30000,
  quotesLastFetched: NOW,
  quoteRefreshSeconds: 60,
  pollingCyclesLeft: 2,
  isInPolling: true,
  isInFetch: false,
  disabled: false,
  styles,
  onPress: jest.fn(),
  onQuotesRefreshed: jest.fn(),
  onInFetchChange: jest.fn(),
  ...overrides,
});

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

describe('QuotesCountdown with useQuotesCountdownTimer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the initial remaining time before the first tick', () => {
    const { getByText } = render(<Harness {...buildProps()} />);
    expect(getByText('0:30')).toBeTruthy();
  });

  it('counts down every second from quotesLastFetched + quoteRefreshSeconds', () => {
    const { getByText } = render(<Harness {...buildProps()} />);
    advance(1000);
    // NOW + 60s - (NOW + 1s) + 1s = 60s
    expect(getByText('1:00')).toBeTruthy();
    advance(1000);
    expect(getByText('0:59')).toBeTruthy();
  });

  it('highlights the timer only when less than 30 seconds remain', () => {
    const { getByText } = render(
      <Harness {...buildProps({ quoteRefreshSeconds: 31 })} />,
    );
    advance(1000);
    expect(getByText('0:31')).not.toHaveStyle({ color: HIGHLIGHT_COLOR });
    advance(2000);
    expect(getByText('0:29')).toHaveStyle({ color: HIGHLIGHT_COLOR });
  });

  it('shows the expire copy when no polling cycles are left', () => {
    const { getByText } = render(
      <Harness {...buildProps({ pollingCyclesLeft: 0 })} />,
    );
    expect(getByText(/expire/i)).toBeTruthy();
  });

  it('renders the fetching state when isInFetch is true', () => {
    const { getByText, queryByText } = render(
      <Harness {...buildProps({ isInFetch: true })} />,
    );
    expect(getByText(/fetching/i)).toBeTruthy();
    expect(queryByText('0:30')).toBeNull();
  });

  it('renders the placeholder when not polling', () => {
    const { getByText, queryByText } = render(
      <Harness {...buildProps({ isInPolling: false })} />,
    );
    expect(getByText('...')).toBeTruthy();
    expect(queryByText('0:30')).toBeNull();
  });

  it('calls onPress when the timer is pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Harness {...buildProps({ onPress })} />);
    fireEvent.press(getByText('0:30'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('reports fetch start once when time runs out and fetch end when new quotes arrive', () => {
    const onInFetchChange = jest.fn();
    const props = buildProps({ quoteRefreshSeconds: 2, onInFetchChange });
    const { rerender } = render(<Harness {...props} />);

    advance(3000);
    expect(onInFetchChange).not.toHaveBeenCalled();
    advance(1000);
    expect(onInFetchChange).toHaveBeenCalledTimes(1);
    expect(onInFetchChange).toHaveBeenLastCalledWith(true);

    rerender(<Harness {...props} isInFetch />);
    advance(3000);
    expect(onInFetchChange).toHaveBeenCalledTimes(1);

    rerender(<Harness {...props} isInFetch quotesLastFetched={Date.now()} />);
    advance(1000);
    expect(onInFetchChange).toHaveBeenCalledTimes(2);
    expect(onInFetchChange).toHaveBeenLastCalledWith(false);
  });

  it('calls onQuotesRefreshed only on the tick that detects new quotes', () => {
    const onQuotesRefreshed = jest.fn();
    const props = buildProps({ onQuotesRefreshed });
    const { rerender } = render(<Harness {...props} />);

    // First tick: 60s > initial 30s, same as the previous in-view behaviour
    advance(1000);
    expect(onQuotesRefreshed).toHaveBeenCalledTimes(1);
    advance(5000);
    expect(onQuotesRefreshed).toHaveBeenCalledTimes(1);

    rerender(<Harness {...props} quotesLastFetched={Date.now()} />);
    advance(1000);
    expect(onQuotesRefreshed).toHaveBeenCalledTimes(2);
    advance(5000);
    expect(onQuotesRefreshed).toHaveBeenCalledTimes(2);
  });

  it('keeps ticking and reporting fetch state while the countdown is not rendered', () => {
    const onInFetchChange = jest.fn();
    const props = buildProps({
      quoteRefreshSeconds: 2,
      onInFetchChange,
      showCountdown: false,
    });
    const { rerender, getByText } = render(<Harness {...props} />);

    advance(4000);
    expect(onInFetchChange).toHaveBeenCalledWith(true);

    rerender(
      <Harness
        {...props}
        quotesLastFetched={Date.now()}
        quoteRefreshSeconds={60}
      />,
    );
    advance(5000);
    rerender(
      <Harness
        {...props}
        quotesLastFetched={NOW + 4000}
        quoteRefreshSeconds={60}
        showCountdown
      />,
    );
    // Shows the current remaining time, not the initial 0:30
    expect(getByText('0:56')).toBeTruthy();
  });

  it('enters fetch mode before the first quote arrives and leaves it when quotes land', () => {
    const onInFetchChange = jest.fn();
    const onQuotesRefreshed = jest.fn();
    const props = buildProps({
      quotesLastFetched: null,
      quoteRefreshSeconds: null,
      onInFetchChange,
      onQuotesRefreshed,
      showCountdown: false,
    });
    const { rerender } = render(<Harness {...props} />);

    advance(1000);
    expect(onInFetchChange).toHaveBeenCalledTimes(1);
    expect(onInFetchChange).toHaveBeenLastCalledWith(true);
    expect(onQuotesRefreshed).not.toHaveBeenCalled();

    rerender(
      <Harness
        {...props}
        isInFetch
        quotesLastFetched={Date.now()}
        quoteRefreshSeconds={60}
      />,
    );
    advance(1000);
    expect(onInFetchChange).toHaveBeenCalledTimes(2);
    expect(onInFetchChange).toHaveBeenLastCalledWith(false);
    expect(onQuotesRefreshed).toHaveBeenCalledTimes(1);
  });

  it('keeps a single interval across ticks and only recreates it when quotes change', () => {
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const props = buildProps();
    const { rerender, unmount } = render(<Harness {...props} />);

    advance(10000);
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);
    expect(clearIntervalSpy).not.toHaveBeenCalled();

    rerender(<Harness {...props} isInFetch />);
    rerender(<Harness {...props} onQuotesRefreshed={jest.fn()} />);
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    rerender(<Harness {...props} quotesLastFetched={NOW + 60000} />);
    expect(setIntervalSpy).toHaveBeenCalledTimes(2);
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);

    unmount();
    expect(clearIntervalSpy).toHaveBeenCalledTimes(2);
    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });
});
