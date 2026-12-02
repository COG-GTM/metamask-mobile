import React, { createRef } from 'react';
import { act } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import Drawer from './';

const mockDrawerView = jest.fn();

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
});
