// storage-wrapper is mocked in testSetup; use the real MMKV-backed wrapper here
jest.unmock('../../store/storage-wrapper');
import { AsyncLogger, resetMetricsOptInCache } from '.';
import { addBreadcrumb, captureException } from '@sentry/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AGREED, DENIED, METRICS_OPT_IN } from '../../constants/storage';
import StorageWrapper from '../../store/storage-wrapper';
import migrate049 from '../../store/migrations/049';

// Real MMKV instances with the default id share data; the stock mock does not.
jest.mock('react-native-mmkv/lib/commonjs/createMMKV.mock', () => {
  const actual = jest.requireActual(
    'react-native-mmkv/lib/commonjs/createMMKV.mock',
  );
  const shared = actual.createMockMMKV();
  return { createMockMMKV: () => shared };
});
jest.mock('@sentry/react-native', () => ({
  addBreadcrumb: jest.fn(),
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  withScope: jest.fn(),
}));
const mockedCaptureException = jest.mocked(captureException);
const mockedAddBreadcrumb = jest.mocked(addBreadcrumb);

describe('Logger METRICS_OPT_IN cache with real storage writes', () => {
  beforeEach(async () => {
    resetMetricsOptInCache();
    await StorageWrapper.setItem(METRICS_OPT_IN, AGREED);
  });

  afterEach(async () => {
    resetMetricsOptInCache();
    await StorageWrapper.removeItem(METRICS_OPT_IN);
    jest.clearAllMocks();
  });

  it('applies opt-out and opt-in written through StorageWrapper to a warm cache', async () => {
    const getItemSpy = jest.spyOn(StorageWrapper, 'getItem');
    await AsyncLogger.error(new Error('warm'));
    await AsyncLogger.error(new Error('cached'));
    expect(mockedCaptureException).toHaveBeenCalledTimes(2);
    expect(getItemSpy).toHaveBeenCalledTimes(1);

    await StorageWrapper.setItem(METRICS_OPT_IN, DENIED);
    await AsyncLogger.error(new Error('opted out'));
    await AsyncLogger.log('opted out');
    expect(mockedCaptureException).toHaveBeenCalledTimes(2);
    expect(mockedAddBreadcrumb).not.toHaveBeenCalled();

    await StorageWrapper.setItem(METRICS_OPT_IN, AGREED);
    await AsyncLogger.error(new Error('opted in'));
    expect(mockedCaptureException).toHaveBeenCalledTimes(3);
    getItemSpy.mockRestore();
  });

  it('applies opt-out written by migration 049 to a warm cache', async () => {
    const getItemSpy = jest.spyOn(StorageWrapper, 'getItem');
    await AsyncLogger.error(new Error('warm'));
    await AsyncLogger.error(new Error('cached'));
    expect(getItemSpy).toHaveBeenCalledTimes(1);
    expect(mockedCaptureException).toHaveBeenCalledTimes(2);

    await AsyncStorage.setItem(METRICS_OPT_IN, DENIED);
    await migrate049({});
    await AsyncLogger.error(new Error('after migration'));

    expect(getItemSpy).toHaveBeenCalledTimes(2);
    expect(await StorageWrapper.getItem(METRICS_OPT_IN)).toBe(DENIED);
    expect(mockedCaptureException).toHaveBeenCalledTimes(2);
    getItemSpy.mockRestore();
  });
});
