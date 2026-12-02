/* eslint-disable @typescript-eslint/default-param-last */
import { type Action } from 'redux';
import { createSelector } from 'reselect';
import { NotificationTypes } from '../../util/notifications';
import type { RootState } from '..';
const { TRANSACTION, SIMPLE } = NotificationTypes;

export type NotificationId = string | number;

export interface NotificationTransaction {
  id: NotificationId;
  [key: string]: unknown;
}

export interface InAppNotification {
  id?: NotificationId;
  isVisible: boolean;
  autodismiss?: number | boolean;
  transaction?: NotificationTransaction;
  title?: string;
  description?: string;
  status?: string;
  type: typeof TRANSACTION | typeof SIMPLE;
}

export interface NotificationState {
  notifications: InAppNotification[];
}

export const initialState: NotificationState = {
  notifications: [],
};

export const ACTIONS = {
  HIDE_CURRENT_NOTIFICATION: 'HIDE_CURRENT_NOTIFICATION',
  HIDE_NOTIFICATION_BY_ID: 'HIDE_NOTIFICATION_BY_ID',
  MODIFY_OR_SHOW_TRANSACTION_NOTIFICATION:
    'MODIFY_OR_SHOW_TRANSACTION_NOTIFICATION',
  MODIFY_OR_SHOW_SIMPLE_NOTIFICATION: 'MODIFY_OR_SHOW_SIMPLE_NOTIFICATION',
  REPLACE_NOTIFICATION_BY_ID: 'REPLACE_NOTIFICATION_BY_ID',
  REMOVE_NOTIFICATION_BY_ID: 'REMOVE_NOTIFICATION_BY_ID',
  REMOVE_CURRENT_NOTIFICATION: 'REMOVE_CURRENT_NOTIFICATION',
  REMOVE_NOT_VISIBLE_NOTIFICATIONS: 'REMOVE_NOT_VISIBLE_NOTIFICATIONS',
  SHOW_SIMPLE_NOTIFICATION: 'SHOW_SIMPLE_NOTIFICATION',
  SHOW_TRANSACTION_NOTIFICATION: 'SHOW_TRANSACTION_NOTIFICATION',
  UPDATE_NOTIFICATION_STATUS: 'UPDATE_NOTIFICATION_STATUS',
} as const;

interface TransactionNotificationFields {
  autodismiss?: number | boolean;
  transaction: NotificationTransaction;
  status?: string;
}

interface SimpleNotificationFields {
  autodismiss?: number | boolean;
  title?: string;
  description?: string;
  status?: string;
}

export type HideCurrentNotificationAction = Action<
  typeof ACTIONS.HIDE_CURRENT_NOTIFICATION
>;

export type HideNotificationByIdAction = Action<
  typeof ACTIONS.HIDE_NOTIFICATION_BY_ID
> & {
  id: NotificationId;
};

export type ModifyOrShowTransactionNotificationAction = Action<
  typeof ACTIONS.MODIFY_OR_SHOW_TRANSACTION_NOTIFICATION
> &
  TransactionNotificationFields & {
    id?: NotificationId;
  };

export type ModifyOrShowSimpleNotificationAction = Action<
  typeof ACTIONS.MODIFY_OR_SHOW_SIMPLE_NOTIFICATION
> &
  SimpleNotificationFields & {
    id?: NotificationId;
  };

export type ReplaceNotificationByIdAction = Action<
  typeof ACTIONS.REPLACE_NOTIFICATION_BY_ID
> & {
  notification: InAppNotification;
  id?: NotificationId;
};

export type RemoveNotificationByIdAction = Action<
  typeof ACTIONS.REMOVE_NOTIFICATION_BY_ID
> & {
  id: NotificationId;
};

export type RemoveCurrentNotificationAction = Action<
  typeof ACTIONS.REMOVE_CURRENT_NOTIFICATION
>;

export type RemoveNotVisibleNotificationsAction = Action<
  typeof ACTIONS.REMOVE_NOT_VISIBLE_NOTIFICATIONS
>;

export type ShowSimpleNotificationAction = Action<
  typeof ACTIONS.SHOW_SIMPLE_NOTIFICATION
> &
  SimpleNotificationFields & {
    id?: NotificationId;
  };

export type ShowTransactionNotificationAction = Action<
  typeof ACTIONS.SHOW_TRANSACTION_NOTIFICATION
> &
  TransactionNotificationFields;

export type NotificationAction =
  | HideCurrentNotificationAction
  | HideNotificationByIdAction
  | ModifyOrShowTransactionNotificationAction
  | ModifyOrShowSimpleNotificationAction
  | ReplaceNotificationByIdAction
  | RemoveNotificationByIdAction
  | RemoveCurrentNotificationAction
  | RemoveNotVisibleNotificationsAction
  | ShowSimpleNotificationAction
  | ShowTransactionNotificationAction;

const enqueue = (
  notifications: InAppNotification[],
  notification: InAppNotification,
): InAppNotification[] => [...notifications, notification];
const dequeue = (notifications: InAppNotification[]): InAppNotification[] =>
  notifications.slice(1);

export const currentNotificationSelector = createSelector(
  (state: RootState) => state?.notifications,
  (notifications) => notifications[0] || {},
);

const notificationReducer = (
  state: NotificationState = initialState,
  action: NotificationAction,
): NotificationState => {
  const { notifications } = state;
  switch (action.type) {
    // make current notification isVisible props false
    case ACTIONS.HIDE_CURRENT_NOTIFICATION: {
      if (notifications[0]) {
        return {
          ...state,
          notifications: [
            { ...notifications[0], isVisible: false },
            ...notifications.slice(1),
          ],
        };
      }
      return state;
    }
    case ACTIONS.HIDE_NOTIFICATION_BY_ID: {
      const index = notifications.findIndex(({ id }) => id === action.id);
      if (index === -1) {
        return state;
      }
      return {
        ...state,
        notifications: [
          ...notifications.slice(0, index),
          { ...notifications[index], isVisible: false },
          ...notifications.slice(index + 1),
        ],
      };
    }
    case ACTIONS.MODIFY_OR_SHOW_TRANSACTION_NOTIFICATION: {
      const index = notifications.findIndex(({ id }) => id === action.id);
      if (index >= 0) {
        return {
          ...state,
          notifications: [
            ...notifications.slice(0, index),
            {
              ...notifications[index],
              ...{
                id: action.transaction.id,
                isVisible: true,
                autodismiss: action.autodismiss,
                transaction: action.transaction,
                status: action.status,
                type: TRANSACTION,
              },
            },
            ...notifications.slice(index + 1),
          ],
        };
      }
      return {
        ...state,
        notifications: enqueue(notifications, {
          id: action.transaction.id,
          isVisible: true,
          autodismiss: action.autodismiss,
          transaction: action.transaction,
          status: action.status,
          type: TRANSACTION,
        }),
      };
    }
    case ACTIONS.MODIFY_OR_SHOW_SIMPLE_NOTIFICATION: {
      const index = notifications.findIndex(({ id }) => id === action.id);
      if (index >= 0) {
        return {
          ...state,
          notifications: [
            ...notifications.slice(0, index),
            {
              ...notifications[index],
              ...{
                id: action.id,
                isVisible: true,
                autodismiss: action.autodismiss,
                title: action.title,
                description: action.description,
                status: action.status,
                type: SIMPLE,
              },
            },
            ...notifications.slice(index + 1),
          ],
        };
      }
      return {
        ...state,
        notifications: enqueue(notifications, {
          id: action.id,
          isVisible: true,
          autodismiss: action.autodismiss,
          title: action.title,
          description: action.description,
          status: action.status,
          type: SIMPLE,
        }),
      };
    }
    case ACTIONS.REPLACE_NOTIFICATION_BY_ID: {
      const index = notifications.findIndex(({ id }) => id === action.id);
      if (index === -1) {
        return state;
      }
      return {
        ...state,
        notifications: [
          ...notifications.slice(0, index),
          action.notification,
          ...notifications.slice(index + 1),
        ],
      };
    }
    case ACTIONS.REMOVE_NOTIFICATION_BY_ID: {
      return {
        ...state,
        notifications: notifications.filter(({ id }) => id !== action.id),
      };
    }
    case ACTIONS.REMOVE_CURRENT_NOTIFICATION: {
      return {
        ...state,
        notifications: dequeue(notifications),
      };
    }
    case ACTIONS.SHOW_SIMPLE_NOTIFICATION: {
      return {
        ...state,
        notifications: enqueue(notifications, {
          id: action.id,
          isVisible: true,
          autodismiss: action.autodismiss || 5000,
          title: action.title,
          description: action.description,
          status: action.status,
          type: SIMPLE,
        }),
      };
    }
    case ACTIONS.SHOW_TRANSACTION_NOTIFICATION: {
      return {
        ...state,
        notifications: enqueue(notifications, {
          id: action.transaction.id,
          isVisible: true,
          autodismiss: action.autodismiss || 5000,
          transaction: action.transaction,
          status: action.status,
          type: TRANSACTION,
        }),
      };
    }
    case ACTIONS.REMOVE_NOT_VISIBLE_NOTIFICATIONS: {
      const visibleNotifications =
        notifications?.filter((notification) => notification.isVisible) || [];
      return {
        ...state,
        notifications: visibleNotifications,
      };
    }
    default:
      return state;
  }
};
export default notificationReducer;
