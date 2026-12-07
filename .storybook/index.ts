import { getStorybookUI } from '@storybook/react-native';

import './storybook.requires';

// `asyncStorage` was dropped from the typed params in @storybook/react-native 6.5 but is kept for parity.
const StorybookUIRoot = getStorybookUI({
  asyncStorage: null,
} as Parameters<typeof getStorybookUI>[0]);

export { StorybookUIRoot as default };
