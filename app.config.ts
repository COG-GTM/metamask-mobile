import type { ExpoConfig } from 'expo/config';

type AppConfig = Pick<ExpoConfig, 'name' | 'plugins'> & {
  displayName: string;
};

export const name = 'MetaMask';

const config: AppConfig = {
  name,
  displayName: 'MetaMask',
  plugins: [
    [
      'expo-build-properties',
      {
        android: {
          extraMavenRepos: [
            '../../node_modules/@notifee/react-native/android/libs',
          ],
        },
        ios: {},
      },
    ],
    [
      '@config-plugins/detox',
      {
        subdomains: '*',
      },
    ],
  ],
};

export default config;
