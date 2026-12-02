import { NotificationTransactionTypes } from '../util/notifications';

import NotificationManager, {
  constructTitleAndMessage,
} from './NotificationManager';
import { strings } from '../../locales/i18n';
import { SmartTransactionStatuses } from '@metamask/smart-transactions-controller/dist/types';
import Engine from './Engine';
import { TransactionMeta } from '@metamask/transaction-controller';

interface NavigationMock {
  navigate: jest.Mock;
}

jest.mock('react-redux', () => ({
  useSelector: jest.fn(),
}));

jest.unmock('./NotificationManager');

const mockNavigate: jest.Mock = jest.fn();
const mockNavigation: NavigationMock = {
  navigate: mockNavigate,
};

const showTransactionNotification = jest.fn();
const hideCurrentNotification = jest.fn();
const showSimpleNotification = jest.fn();
const removeNotificationById = jest.fn();

// TODO: Replace "any" with type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let notificationManager: any;

describe('NotificationManager', () => {
  beforeEach(() => {
    notificationManager = NotificationManager.init({
      navigation: mockNavigation,
      showTransactionNotification,
      hideCurrentNotification,
      showSimpleNotification,
      removeNotificationById,
    });
  });

  it('calling NotificationManager.init returns an instance of NotificationManager', () => {
    expect(notificationManager).toStrictEqual(notificationManager);
  });

  it('calling NotificationManager in background mode should be truthy', () => {
    notificationManager._handleAppStateChange('background');
    expect(notificationManager._backgroundMode).toBe(true);
  });

  it('calling NotificationManager in _failedCallback mode should call _showNotification', () => {
    notificationManager._failedCallback({
      id: 1,
      txParams: {
        nonce: 1,
      },
    });
    expect(notificationManager._showNotification).toBeInstanceOf(Function);
  });

  it('calling NotificationManager onMessageReceived', () => {
    notificationManager.onMessageReceived({
      data: {
        title: 'title',
        shortDescription: 'shortDescription',
      },
    });
    expect(notificationManager.onMessageReceived).toBeInstanceOf(Function);
  });

  it('calling NotificationManager in background mode OFF should be falsy', () => {
    notificationManager._handleAppStateChange('active');
    expect(notificationManager._backgroundMode).toBe(false);
  });

  it('calling NotificationManager.showSimpleNotification with dada should be truthy', () => {
    expect(
      NotificationManager.showSimpleNotification({
        duration: 5000,
        title: 'Simple Notification',
        description: 'Simple Notification Description',
        action: 'tx',
      }),
    ).toBeTruthy();
  });

  it('calling NotificationManager.getTransactionToView should be falsy if setTransactionToView was not called before', () => {
    expect(NotificationManager.getTransactionToView()).toBeFalsy();
  });

  it('calling NotificationManager.getTransactionToView should be truthy if setTransactionToView was called before', () => {
    NotificationManager.setTransactionToView(1);
    expect(NotificationManager.getTransactionToView()).toBeTruthy();
  });

  const selectedNotificationTypes: (keyof typeof NotificationTransactionTypes)[] =
    [
      'pending',
      'pending_deposit',
      'pending_withdrawal',
      'success_withdrawal',
      'success_deposit',
      'error',
      'cancelled',
    ];
  selectedNotificationTypes.forEach((type) => {
    it(`constructs title and message for ${type}`, () => {
      const { title, message } = constructTitleAndMessage({
        type: NotificationTransactionTypes[type],
      });

      expect(title).toBe(strings(`notifications.${type}_title`));
      expect(message).toBe(strings(`notifications.${type}_message`));
    });

    it('constructs default title and message for unknown type', () => {
      const { title, message } = constructTitleAndMessage({
        type: 'unknown',
      });

      expect(title).toBe(strings('notifications.default_message_title'));
      expect(message).toBe(strings('notifications.default_message_description'));
    });
  });

  describe('smartTransactionListener', () => {
    const mockTransactionController = {
      getTransactions: jest.fn(),
      state: {
        transactions: [{
          id: '0x123',
          txParams: {
            nonce: '0x1',
            from: '0x123'
          },
          chainId: '0x1',
          time: 123,
          status: 'failed' as TransactionMeta['status'],
          error: { message: 'test error', rpc: { code: 0 }, name: 'Error' }
        }]
      }
    };

    const mockControllerMessenger = {
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      subscribeOnceIf: jest.fn(),
      tryUnsubscribe: jest.fn()
    };

    let showNotificationSpy: jest.SpyInstance;

    beforeAll(() => {
      // Set up spies and mocks once before all tests
      Object.defineProperty(Engine, 'context', {
        value: {
          TransactionController: mockTransactionController,
        },
        writable: true
      });

      Object.defineProperty(Engine, 'controllerMessenger', {
        value: mockControllerMessenger,
        writable: true
      });
    });

    beforeEach(() => {
      // Clear all mock interactions before each test
      jest.clearAllMocks();

      // Reset the notification manager before each test
      notificationManager = NotificationManager.init({
        navigation: mockNavigation,
        showTransactionNotification,
        hideCurrentNotification,
        showSimpleNotification,
        removeNotificationById,
      });

      // Create spy on the instance method
      showNotificationSpy = jest.spyOn(notificationManager, '_showNotification');
    });

    afterAll(() => {
      // Clean up spy after all tests are done
      showNotificationSpy.mockRestore();
    });

    it('shows a notification for a pending smart transaction', async () => {
      const transaction = {
        status: SmartTransactionStatuses.PENDING,
        transactionId: '0x123',
      };

      notificationManager.watchSubmittedTransaction({
        id: '0x123',
        txParams: {
          nonce: '0x1'
        },
        silent: false
      });

      // Get the subscriber callback
      const subscriberCallback = mockControllerMessenger.subscribe.mock.calls[0][1];
      await subscriberCallback(transaction);

      expect(showNotificationSpy).toHaveBeenCalledWith({
        type: 'pending',
        autoHide: false,
        transaction: { id: '0x123' },
      });
    });

    it('shows a cancelled notification for cancelled smart transactions', async () => {
      const mockTransaction = {
        id: '0x123',
        txParams: {
          nonce: '0x1'
        }
      };
      mockTransactionController.getTransactions.mockReturnValue([mockTransaction]);

      const smartTransaction = {
        status: SmartTransactionStatuses.CANCELLED,
        transactionId: '0x123',
      };

      notificationManager.watchSubmittedTransaction({
        id: '0x123',
        txParams: {
          nonce: '0x1'
        },
        silent: false
      });

      // Get the subscriber callback
      const subscriberCallback = mockControllerMessenger.subscribe.mock.calls[0][1];
      await subscriberCallback(smartTransaction);

      expect(showNotificationSpy).toHaveBeenCalledWith({
        type: 'cancelled',
        autoHide: true,
        transaction: { id: '0x123' },
        duration: 5000,
      });
    });

    it('unsubscribes from smart transaction events when status is not pending', async () => {
      const transaction = {
        status: SmartTransactionStatuses.SUCCESS,
        transactionId: '0x123',
      };

      notificationManager.watchSubmittedTransaction({
        id: '0x123',
        txParams: {
          nonce: '0x1'
        },
        silent: false
      });

      // Get the subscriber callback
      const subscriberCallback = mockControllerMessenger.subscribe.mock.calls[0][1];
      await subscriberCallback(transaction);

      expect(mockControllerMessenger.unsubscribe).toHaveBeenCalledWith(
        'SmartTransactionsController:smartTransaction',
        subscriberCallback
      );
    });

    it('sets up transaction event listeners correctly', () => {
      const transaction = {
        id: '0x123',
        txParams: {
          nonce: '0x1'
        },
        silent: false
      };

      notificationManager.watchSubmittedTransaction(transaction);

      expect(mockControllerMessenger.subscribeOnceIf).toHaveBeenCalledTimes(3);
      expect(mockControllerMessenger.subscribeOnceIf).toHaveBeenCalledWith(
        'TransactionController:transactionConfirmed',
        expect.any(Function),
        expect.any(Function)
      );
      expect(mockControllerMessenger.subscribeOnceIf).toHaveBeenCalledWith(
        'TransactionController:transactionFailed',
        expect.any(Function),
        expect.any(Function)
      );
      expect(mockControllerMessenger.subscribeOnceIf).toHaveBeenCalledWith(
        'TransactionController:speedupTransactionAdded',
        expect.any(Function),
        expect.any(Function)
      );
    });

    describe('smart transaction listener cleanup', () => {
      const getSmartTransactionListener = (callIndex = 0) =>
        mockControllerMessenger.subscribe.mock.calls.filter(
          ([eventName]) =>
            eventName === 'SmartTransactionsController:smartTransaction',
        )[callIndex][1];

      const getFailedHandler = (callIndex = 0) =>
        mockControllerMessenger.subscribeOnceIf.mock.calls.filter(
          ([eventName]) =>
            eventName === 'TransactionController:transactionFailed',
        )[callIndex][1];

      const originalTransactions = [...mockTransactionController.state.transactions];

      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
        mockTransactionController.state.transactions = [...originalTransactions];
      });

      it('tracks the smart transaction listener for the watched transaction', () => {
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });

        expect(notificationManager._smartTransactionListeners.get('0x123')).toEqual(
          new Set([getSmartTransactionListener()]),
        );
      });

      it('unsubscribes every listener when the same transaction is watched more than once', () => {
        const transaction = {
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        };
        notificationManager.watchSubmittedTransaction(transaction);
        notificationManager.watchSubmittedTransaction(transaction);
        const firstListener = getSmartTransactionListener(0);
        const secondListener = getSmartTransactionListener(1);
        expect(firstListener).not.toBe(secondListener);

        notificationManager._removeListeners('0x123');

        expect(mockControllerMessenger.tryUnsubscribe).toHaveBeenCalledWith(
          'SmartTransactionsController:smartTransaction',
          firstListener,
        );
        expect(mockControllerMessenger.tryUnsubscribe).toHaveBeenCalledWith(
          'SmartTransactionsController:smartTransaction',
          secondListener,
        );
        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });

      it('unsubscribes the smart transaction listener when _removeListeners is called for the transaction', () => {
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });
        const smartTransactionListener = getSmartTransactionListener();

        notificationManager._removeListeners('0x123');

        expect(mockControllerMessenger.tryUnsubscribe).toHaveBeenCalledWith(
          'SmartTransactionsController:smartTransaction',
          smartTransactionListener,
        );
        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });

      it('does not unsubscribe smart transaction listeners of other transactions', () => {
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });

        notificationManager._removeListeners('0x999');

        expect(mockControllerMessenger.tryUnsubscribe).not.toHaveBeenCalledWith(
          'SmartTransactionsController:smartTransaction',
          expect.any(Function),
        );
        expect(notificationManager._smartTransactionListeners.size).toBe(1);
      });

      it('removes the smart transaction listener once a non-STX transaction fails', () => {
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });
        const smartTransactionListener = getSmartTransactionListener();

        getFailedHandler()({
          id: '0x123',
          txParams: { nonce: '0x1' },
          status: 'failed',
        });
        jest.advanceTimersByTime(2000);

        expect(mockControllerMessenger.tryUnsubscribe).toHaveBeenCalledWith(
          'SmartTransactionsController:smartTransaction',
          smartTransactionListener,
        );
        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });

      it('does not accumulate smart transaction listeners across many finished non-STX transactions', () => {
        const count = 25;
        mockTransactionController.state.transactions = Array.from(
          { length: count },
          (_, i) => ({
            ...originalTransactions[0],
            id: `tx-${i}`,
            txParams: { nonce: `0x${(i + 1).toString(16)}`, from: '0x123' },
          }),
        );

        for (let i = 0; i < count; i++) {
          notificationManager.watchSubmittedTransaction({
            id: `tx-${i}`,
            txParams: { nonce: `0x${(i + 1).toString(16)}` },
            silent: false,
          });
        }
        expect(notificationManager._smartTransactionListeners.size).toBe(count);

        for (let i = 0; i < count; i++) {
          getFailedHandler(i)({
            id: `tx-${i}`,
            txParams: { nonce: `0x${(i + 1).toString(16)}` },
            status: 'failed',
          });
        }
        jest.advanceTimersByTime(2000);

        const unsubscribedListeners = mockControllerMessenger.tryUnsubscribe.mock.calls
          .filter(
            ([eventName]) =>
              eventName === 'SmartTransactionsController:smartTransaction',
          )
          .map(([, listener]) => listener);
        for (let i = 0; i < count; i++) {
          expect(unsubscribedListeners).toContain(getSmartTransactionListener(i));
        }
        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });

      it('forgets the listener when it unsubscribes itself on a terminal smart transaction event', async () => {
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });

        await getSmartTransactionListener()({
          status: SmartTransactionStatuses.SUCCESS,
          transactionId: '0x123',
        });

        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });

      it('still shows the cancelled notification when the STX cancel event precedes the failed event', async () => {
        mockTransactionController.getTransactions.mockReturnValue([
          { id: '0x123', txParams: { nonce: '0x1' } },
        ]);
        notificationManager.watchSubmittedTransaction({
          id: '0x123',
          txParams: { nonce: '0x1' },
          silent: false,
        });

        await getSmartTransactionListener()({
          status: SmartTransactionStatuses.CANCELLED,
          transactionId: '0x123',
        });
        getFailedHandler()({
          id: '0x123',
          txParams: { nonce: '0x1' },
          status: 'failed',
        });
        jest.advanceTimersByTime(2000);

        expect(showNotificationSpy).toHaveBeenCalledWith({
          type: 'cancelled',
          autoHide: true,
          transaction: { id: '0x123' },
          duration: 5000,
        });
        expect(notificationManager._smartTransactionListeners.size).toBe(0);
      });
    });
  });
});
