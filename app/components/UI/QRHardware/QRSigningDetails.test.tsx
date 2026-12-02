import React from 'react';
import { act, fireEvent } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import QRSigningDetails from './QRSigningDetails';
import { IQRState } from './types';

interface BeforeRemoveEvent {
  preventDefault: () => void;
  data: { action: { type: string } };
}
type BeforeRemoveListener = (e: BeforeRemoveEvent) => void;

const mockListeners = new Set<BeforeRemoveListener>();
const mockAddListener = jest.fn();
const mockUnsubscribe = jest.fn();
const mockDispatch = jest.fn();
const mockNavigation = {
  addListener: mockAddListener,
  dispatch: mockDispatch,
};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNavigation,
}));

const mockCancelQRSignRequest = jest.fn();
jest.mock('../../../core/Engine', () => ({
  context: {
    KeyringController: {
      cancelQRSignRequest: (...args: unknown[]) =>
        mockCancelQRSignRequest(...args),
      submitQRSignature: jest.fn(),
    },
  },
}));

jest.mock('../../../components/hooks/useMetrics', () => ({
  useMetrics: () => ({
    trackEvent: jest.fn(),
    createEventBuilder: jest.fn(() => ({
      addProperties: jest.fn().mockReturnThis(),
      build: jest.fn(),
    })),
  }),
}));

jest.mock('./AnimatedQRCode', () => () => null);
jest.mock('./AnimatedQRScanner', () => () => null);
jest.mock('../AccountInfoCard', () => () => null);

const QRState = {
  sync: { reading: false },
  sign: {
    request: {
      requestId: 'request-id',
      payload: { type: 'eth-sign-request', cbor: 'a1' },
    },
  },
} as unknown as IQRState;

const renderComponent = () =>
  renderWithProvider(
    <QRSigningDetails
      QRState={QRState}
      fromAddress="0x0000000000000000000000000000000000000001"
      showCancelButton
    />,
  );

const fireBeforeRemove = () => {
  const event = {
    preventDefault: jest.fn(),
    data: { action: { type: 'GO_BACK' } },
  };
  mockListeners.forEach((listener) => listener(event));
  return event;
};

describe('QRSigningDetails beforeRemove listener', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListeners.clear();
    mockCancelQRSignRequest.mockResolvedValue(undefined);
    mockAddListener.mockImplementation(
      (_name: string, listener: BeforeRemoveListener) => {
        mockListeners.add(listener);
        return () => {
          mockUnsubscribe();
          mockListeners.delete(listener);
        };
      },
    );
  });

  it('registers a single beforeRemove listener on mount', () => {
    renderComponent();

    expect(mockAddListener).toHaveBeenCalledTimes(1);
    expect(mockAddListener).toHaveBeenCalledWith(
      'beforeRemove',
      expect.any(Function),
    );
    expect(mockListeners.size).toBe(1);
  });

  it('cancels the QR sign request and then dispatches the navigation action', async () => {
    renderComponent();

    const event = fireBeforeRemove();
    await act(async () => undefined);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(mockCancelQRSignRequest).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith(event.data.action);
  });

  it('replaces the listener when hasSentOrCanceled changes, keeping exactly one active', async () => {
    const { getByText } = renderComponent();

    await act(async () => {
      fireEvent.press(getByText('Reject'));
    });

    expect(mockCancelQRSignRequest).toHaveBeenCalledTimes(1);
    expect(mockAddListener).toHaveBeenCalledTimes(2);
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    expect(mockListeners.size).toBe(1);
  });

  it('does not cancel again or block navigation after the request was canceled', async () => {
    const { getByText } = renderComponent();

    await act(async () => {
      fireEvent.press(getByText('Reject'));
    });
    mockCancelQRSignRequest.mockClear();

    const event = fireBeforeRemove();
    await act(async () => undefined);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(mockCancelQRSignRequest).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('removes the listener on unmount', () => {
    const { unmount } = renderComponent();

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    expect(mockListeners.size).toBe(0);
  });
});
