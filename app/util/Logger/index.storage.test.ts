// storage-wrapper is mocked in testSetup; use the real MMKV-backed wrapper here
jest.unmock('../../store/storage-wrapper');
import { AsyncLogger, resetMetricsOptInCache } from '.';
import { addBreadcrumb, captureException } from '@sentry/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AGREED, DENIED, METRICS_OPT_IN } from '../../constants/storage';
import StorageWrapper from '../../store/storage-wrapper';
import migrate049 from '../../store/migrations/049';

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

  it('drops the warm cache when migration 049 writes the key', async () => {
    // Mocked MMKV instances keep separate data, so this asserts the re-read
    // triggered by the cross-instance change notification.
    const getItemSpy = jest.spyOn(StorageWrapper, 'getItem');
    await AsyncLogger.error(new Error('warm'));
    await AsyncLogger.error(new Error('cached'));
    expect(getItemSpy).toHaveBeenCalledTimes(1);

    await AsyncStorage.setItem(METRICS_OPT_IN, DENIED);
    await migrate049({});
    await AsyncLogger.error(new Error('after migration'));

    expect(getItemSpy).toHaveBeenCalledTimes(2);
    getItemSpy.mockRestore();
  });
});
