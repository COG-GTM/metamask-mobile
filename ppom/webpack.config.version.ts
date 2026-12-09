import path from 'path';
import type { Configuration } from 'webpack';

const config: Configuration = {
  entry: './src/blockaid-version.ts',
  output: {
    path: path.resolve(__dirname, '../app/lib/ppom'),
    filename: 'blockaid-version.js',
    library: {
      type: 'module',
    },
  },
  experiments: { outputModule: true },
};

export default config;
