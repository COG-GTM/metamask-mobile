import React, { createRef } from 'react';
import { act } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import Drawer from './';
// eslint-disable-next-line import/no-namespace
import * as Reanimated from 'react-native-reanimated';

const mockDrawerView = jest.fn();
let mockDeferTimings = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let mockGestureHandlers: Record<string, (...args: any[]) => void> = {};
const mockPendingTimingCallbacks: ((finished?: boolean) => void)[] = [];

jest.mock('../DrawerView', () => {
  const { View } = jest.requireActual('react-native');
  return (props: { isVisible: boolean }) => {
    mockDrawerView(props);
    return <View testID="mock-drawer-view" />;
  };
});

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
}));

interface DrawerRef {
  dismissDrawer: () => void;
  showDrawer: () => void;
}

const lastIsVisible = () =>
  mockDrawerView.mock.calls[mockDrawerView.mock.calls.length - 1][0].isVisible;

describe('Drawer', () => {
  beforeEach(() => {
    mockDrawerView.mockClear();
    mockDeferTimings = false;
    mockPendingTimingCallbacks.length = 0;
    // testSetup loads the reanimated mock before this file, so spy instead of jest.mock
    jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation((toValue, _config, callback) => {
        if (mockDeferTimings) {
          if (callback) mockPendingTimingCallbacks.push(callback);
        } else {
          callback?.(true);
        }
        return toValue;
      });
    // The reanimated mock returns a fresh shared value on every render
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(
        (init) => React.useRef({ value: init }).current as never,
      );
    jest
      .spyOn(Reanimated, 'useAnimatedGestureHandler')
      .mockImplementation((handlers) => {
        mockGestureHandlers = handlers as typeof mockGestureHandlers;
        return handlers as never;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const renderDrawer = () => {
    const ref = createRef<DrawerRef>();
    renderWithProvider(<Drawer ref={ref} />, {
      state: { engine: { backgroundState } },
    });
    return ref;
  };

  it('keeps DrawerView mounted but hidden until the drawer is shown', () => {
    renderDrawer();
    expect(mockDrawerView).toHaveBeenCalled();
    expect(lastIsVisible()).toBe(false);
  });

  it('marks DrawerView visible on showDrawer and hidden after dismissDrawer completes', () => {
    const ref = renderDrawer();

    act(() => ref.current?.showDrawer());
    expect(lastIsVisible()).toBe(true);

    act(() => ref.current?.dismissDrawer());
    expect(lastIsVisible()).toBe(false);
  });

  it('keeps DrawerView visible when the dismiss animation is interrupted', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());
    mockDeferTimings = true;

    act(() => ref.current?.dismissDrawer());
    act(() => mockPendingTimingCallbacks.pop()?.(false));

    expect(lastIsVisible()).toBe(true);
  });

  it('renders the DrawerView panel before the slide-in animation starts', () => {
    const ref = renderDrawer();
    const isVisibleAtSlideIn: boolean[] = [];
    jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation((toValue, _config, callback) => {
        if (toValue === 0) isVisibleAtSlideIn.push(lastIsVisible());
        callback?.(true);
        return toValue;
      });

    act(() => ref.current?.showDrawer());

    expect(isVisibleAtSlideIn).toEqual([true]);
  });

  it('ignores a dismissal that completes after the drawer was reopened', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());
    mockDeferTimings = true;

    act(() => ref.current?.dismissDrawer());
    const staleDismissCallback = mockPendingTimingCallbacks.pop();
    act(() => ref.current?.showDrawer());
    act(() => staleDismissCallback?.(true));

    expect(lastIsVisible()).toBe(true);
  });

  it('keeps DrawerView visible when a pan that started mid-dismissal drags it back', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());
    mockDeferTimings = true;

    act(() => ref.current?.dismissDrawer());
    const dismissCallback = mockPendingTimingCallbacks.pop();
    const ctx = { startX: 0 };
    act(() => mockGestureHandlers.onStart({}, ctx));
    act(() => dismissCallback?.(true));
    act(() => mockGestureHandlers.onActive({ translationX: 100 }, ctx));

    expect(lastIsVisible()).toBe(true);
  });

  it('keeps DrawerView visible when the pan activates before a queued dismissal reaches JS', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());
    mockDeferTimings = true;

    act(() => ref.current?.dismissDrawer());
    const dismissCallback = mockPendingTimingCallbacks.pop();
    const ctx = { startX: 0 };
    act(() => mockGestureHandlers.onStart({}, ctx));
    act(() => mockGestureHandlers.onActive({ translationX: 100 }, ctx));
    act(() => dismissCallback?.(true));

    expect(lastIsVisible()).toBe(true);
  });

  it('hides DrawerView after a pan swipes the drawer away', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());

    const ctx = { startX: 0 };
    act(() => mockGestureHandlers.onStart({}, ctx));
    act(() => mockGestureHandlers.onActive({ translationX: -300 }, ctx));
    act(() =>
      mockGestureHandlers.onEnd({ translationX: -300, velocityX: -5000 }, ctx),
    );

    expect(lastIsVisible()).toBe(false);
  });

  it('hides DrawerView when a touch during dismissal never becomes an active pan', () => {
    const ref = renderDrawer();
    act(() => ref.current?.showDrawer());
    mockDeferTimings = true;

    act(() => ref.current?.dismissDrawer());
    const dismissCallback = mockPendingTimingCallbacks.pop();
    act(() => mockGestureHandlers.onStart({}, { startX: 0 }));
    act(() => dismissCallback?.(true));

    expect(lastIsVisible()).toBe(false);
  });
});
