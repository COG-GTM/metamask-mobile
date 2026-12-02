import React from 'react';
import { render, screen } from '@testing-library/react-native';
import EnterPasswordSimpleComponent from './';
import { NavigationContainer } from '@react-navigation/native';
import { ThemeContext } from '../../../util/theme';

// fixtures only provide the navigation/route members exercised by these tests
const EnterPasswordSimple =
  EnterPasswordSimpleComponent as unknown as React.ComponentType<
    Record<string, unknown>
  >;

const mockTheme = {
  colors: {
    background: { default: 'white' },
    border: { default: 'red' },
    text: { default: 'black' },
    primary: { default: 'blue' },
    warning: { default: 'yellow' },
    error: { default: 'red' },
    overlay: { default: 'white' },
  },
  themeAppearance: 'light',
};

const mockNavigation = {
  setOptions: jest.fn(),
  goBack: jest.fn(),
  navigate: jest.fn(),
  route: {
    params: {
      accountAddress: '0x123',
    },
  },
};

describe('EnterPasswordSimple', () => {
  it('should render correctly', () => {
    render(
      <ThemeContext.Provider value={mockTheme}>
        <NavigationContainer>
          <EnterPasswordSimple navigation={mockNavigation} />
        </NavigationContainer>
      </ThemeContext.Provider>,
    );
    expect(screen.toJSON()).toMatchSnapshot();
  });
});
