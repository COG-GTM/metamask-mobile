import { config as loadDotenv } from 'dotenv';
import type { Config } from 'jest';

loadDotenv({ path: '.e2e.env' });

const config: Config = {
  rootDir: '..',
  testMatch: [
    '<rootDir>/e2e/specs/*.spec.{js,ts}',
    '<rootDir>/e2e/specs/*/*.spec.{js,ts}',
    '<rootDir>/e2e/specs/*/*/*.spec.{js,ts}',
    '<rootDir>/e2e/specs/*/*/*/*.spec.{js,ts}',
  ],
  testTimeout: 250000,
  maxWorkers: process.env.CI ? 3 : 1,
  setupFilesAfterEnv: ['<rootDir>/e2e/init.ts'],
  globalSetup: 'detox/runners/jest/globalSetup',
  globalTeardown: 'detox/runners/jest/globalTeardown',
  reporters: [
    'detox/runners/jest/reporter',
    [
      'jest-junit',
      {
        outputDirectory: './e2e/reports',
      },
    ],
  ],
  testEnvironment: 'detox/runners/jest/testEnvironment',
  verbose: true,
};

export default config;
