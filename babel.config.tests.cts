import type { PluginItem, TransformOptions } from '@babel/core';
// Babel compiles .cts configs without a module transform, so this must stay CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import baseConfig = require('./babel.config');

const newPlugins: PluginItem[] = (baseConfig.plugins ?? []).filter(
  (plugin) => plugin !== 'transform-inline-environment-variables',
);

const newOverrides: TransformOptions[] = [
  ...(baseConfig.overrides ?? []),
  // Don't transform environment variables for files that depend on them.
  {
    exclude: ['app/components/UI/Earn/selectors/featureFlags/index.ts'],
    plugins: ['transform-inline-environment-variables'],
  },
];

const testConfig: TransformOptions = {
  ...baseConfig,
  plugins: newPlugins,
  overrides: newOverrides,
};

export = testConfig;
