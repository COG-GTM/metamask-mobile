interface StorybookMainConfig {
  stories: string[];
  addons: string[];
  framework: string;
  core: { builder: string };
}

const config: StorybookMainConfig = {
  stories: [
    '../app/component-library/components/**/*.stories.?(ts|tsx|js|jsx)',
    '../app/component-library/base-components/**/*.stories.?(ts|tsx|js|jsx)',
    '../app/component-library/components-temp/TagColored/**/*.stories.?(ts|tsx|js|jsx)',
    '../app/component-library/components-temp/KeyValueRow/**/*.stories.?(ts|tsx|js|jsx)',
    '../app/component-library/components-temp/Buttons/ButtonToggle/**/*.stories.?(ts|tsx|js|jsx)',
    '../app/component-library/components-temp/SegmentedControl/**/*.stories.?(ts|tsx|js|jsx)',
  ],
  addons: ['@storybook/addon-ondevice-controls'],
  framework: '@storybook/react-native',
  core: {
    builder: '@storybook/builder-webpack5',
  },
};

// The pinned sb-rn-watcher reads `require(main).stories` without unwrapping `default`
export = config;
