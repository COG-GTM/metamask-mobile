interface ReactNativeConfig {
  dependencies: Record<
    string,
    { platforms: Record<string, Record<string, unknown> | null> }
  >;
  assets: string[];
}

const config: ReactNativeConfig = {
  dependencies: {
    'react-native-aes-crypto-forked': {
      platforms: {
        ios: null, // disable Android platform, other platforms will still autolink if provided
      },
    },
  },
  assets: ['./app/fonts/'],
};

export default config;
