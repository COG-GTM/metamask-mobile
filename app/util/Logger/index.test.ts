import Logger, { AsyncLogger, resetMetricsOptInCache } from '.';
import {
  addBreadcrumb,
  captureException,
  withScope,
} from '@sentry/react-native';
import { AGREED, DENIED, METRICS_OPT_IN } from '../../constants/storage';
import StorageWrapper from '../../store/storage-wrapper';

jest.mock('@sentry/react-native', () => ({
  addBreadcrumb: jest.fn(),
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  withScope: jest.fn(),
}));
const mockedCaptureException = jest.mocked(captureException);
const mockedWithScope = jest.mocked(withScope);
const mockedAddBreadcrumb = jest.mocked(addBreadcrumb);

interface MockedStorageListener {
  addOnValueChangedListener?: (
    listener: (key: string) => void,
  ) => { remove: () => void } | undefined;
}
const storage = StorageWrapper as unknown as MockedStorageListener;

describe('Logger', () => {
  beforeEach(() => {
    resetMetricsOptInCache();
    delete storage.addOnValueChangedListener;
    StorageWrapper.getItem = jest.fn((key: string) => {
      switch (key) {
        case METRICS_OPT_IN:
          return Promise.resolve(AGREED);
        default:
          return Promise.resolve('');
      }
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('error', () => {
    it('warns if error is not defined', async () => {
      const warn = jest.spyOn(console, 'warn');
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await Logger.error(undefined as any);
      expect(warn).toBeCalledWith('No error provided');
    });

    it('skips captureException if metrics is opted out', async () => {
      StorageWrapper.getItem = jest.fn((key: string) => {
        switch (key) {
          case METRICS_OPT_IN:
            return Promise.resolve('');
          default:
            return Promise.resolve('');
        }
      });
      const testError = new Error('testError');
      await Logger.error(testError);
      expect(mockedCaptureException).not.toBeCalled();
    });

    it('calls captureException if metrics is opted in', async () => {
      const testError = new Error('testError');
      await Logger.error(testError);
      expect(mockedCaptureException).toHaveBeenCalledWith(expect.any(Error));
    });

    it('calls withScope if extra is passed in', async () => {
      const testError = new Error('testError');
      await Logger.error(testError, 'extraMessage');
      expect(mockedWithScope).toHaveBeenCalledTimes(1);
    });

    it('calls captureException when string is passed instead of Error object', async () => {
      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const testError = 'testError' as any;
      await Logger.error(testError);
      expect(mockedCaptureException).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('METRICS_OPT_IN caching', () => {
    let notifyChange: (key: string) => void;
    let removeListener: jest.Mock;

    beforeEach(() => {
      removeListener = jest.fn();
      storage.addOnValueChangedListener = jest.fn((listener) => {
        notifyChange = listener;
        return { remove: removeListener };
      });
    });

    it('reads METRICS_OPT_IN from storage once across log and error calls', async () => {
      await AsyncLogger.log('first');
      await AsyncLogger.log('second');
      await AsyncLogger.error(new Error('third'));
      await AsyncLogger.error(new Error('fourth'));

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(1);
      expect(StorageWrapper.getItem).toHaveBeenCalledWith(METRICS_OPT_IN);
      expect(storage.addOnValueChangedListener).toHaveBeenCalledTimes(1);
      expect(mockedAddBreadcrumb).toHaveBeenCalledTimes(2);
      expect(mockedCaptureException).toHaveBeenCalledTimes(2);
    });

    it('shares one storage read between concurrent calls', async () => {
      await Promise.all([
        AsyncLogger.log('a'),
        AsyncLogger.log('b'),
        AsyncLogger.error(new Error('c')),
      ]);

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(1);
      expect(mockedAddBreadcrumb).toHaveBeenCalledTimes(2);
      expect(mockedCaptureException).toHaveBeenCalledTimes(1);
    });

    it('re-reads METRICS_OPT_IN after the user opts out', async () => {
      await AsyncLogger.error(new Error('before'));
      expect(mockedCaptureException).toHaveBeenCalledTimes(1);

      StorageWrapper.getItem = jest.fn(() => Promise.resolve(DENIED));
      notifyChange(METRICS_OPT_IN);

      await AsyncLogger.error(new Error('after'));
      await AsyncLogger.log('after');

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(1);
      expect(mockedCaptureException).toHaveBeenCalledTimes(1);
      expect(mockedAddBreadcrumb).not.toHaveBeenCalled();
    });

    it('re-reads METRICS_OPT_IN after the user opts in', async () => {
      StorageWrapper.getItem = jest.fn(() => Promise.resolve(DENIED));
      await AsyncLogger.log('before');
      expect(mockedAddBreadcrumb).not.toHaveBeenCalled();

      StorageWrapper.getItem = jest.fn(() => Promise.resolve(AGREED));
      notifyChange(METRICS_OPT_IN);
      await AsyncLogger.log('after');

      expect(mockedAddBreadcrumb).toHaveBeenCalledTimes(1);
    });

    it('keeps the cached value when other keys change', async () => {
      await AsyncLogger.log('first');
      notifyChange('@MetaMask:someOtherKey');
      await AsyncLogger.log('second');

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(1);
    });

    it('retries the storage read after a failed read', async () => {
      StorageWrapper.getItem = jest
        .fn()
        .mockRejectedValueOnce(new Error('read failed'))
        .mockResolvedValue(AGREED);

      await expect(AsyncLogger.log('first')).rejects.toThrow('read failed');
      await AsyncLogger.log('second');
      await AsyncLogger.log('third');

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(2);
      expect(mockedAddBreadcrumb).toHaveBeenCalledTimes(2);
    });

    it('removes the storage listener on reset', async () => {
      await AsyncLogger.log('first');
      resetMetricsOptInCache();

      expect(removeListener).toHaveBeenCalledTimes(1);
    });
  });

  describe('without storage change notifications', () => {
    it('reads METRICS_OPT_IN from storage on every call', async () => {
      storage.addOnValueChangedListener = jest.fn(() => undefined);

      await AsyncLogger.log('first');
      await AsyncLogger.log('second');

      expect(StorageWrapper.getItem).toHaveBeenCalledTimes(2);
    });
  });
});
