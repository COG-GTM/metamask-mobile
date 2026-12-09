import path from 'path';
import type { Configuration } from 'webpack';

const config: Configuration = {
  entry: './src/ppom.html.ts',
  output: {
    path: path.resolve(__dirname, '../app/lib/ppom'),
    filename: 'ppom.html.js',
    library: {
      type: 'module',
    },
  },
  module: {
    rules: [
      {
        test: /\.html$/,
        use: 'raw-loader',
      },
    ],
  },
  experiments: { outputModule: true },
};

export default config;
