import {
  withMockStore,
  withTheme,
  withNavigation,
  withSafeArea,
} from './decorators';

export const decorators: ((story: () => JSX.Element) => JSX.Element)[] = [
  withTheme,
  withSafeArea,
  withNavigation,
  withMockStore,
];

export const parameters = {
  controls: {},
};
