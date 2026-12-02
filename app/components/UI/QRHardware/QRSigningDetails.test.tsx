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
const mockSubmitQRSignature = jest.fn();
jest.mock('../../../core/Engine', () => ({
  context: {
    KeyringController: {
      cancelQRSignRequest: (...args: unknown[]) =>
        mockCancelQRSignRequest(...args),
      submitQRSignature: (...args: unknown[]) => mockSubmitQRSignature(...args),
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
const mockScanCbor = Buffer.from('a1', 'hex');
jest.mock('./AnimatedQRScanner', () => {
  const { TouchableOpacity } = jest.requireActual('react-native');
  return ({ onScanSuccess }: { onScanSuccess: (ur: unknown) => void }) => (
    <TouchableOpacity
      testID="mock-scan-success"
      onPress={() => onScanSuccess({ cbor: mockScanCbor })}
    />
  );
});

const MOCK_REQUEST_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
jest.mock('@keystonehq/bc-ur-registry-eth', () => ({
  ETHSignature: {
    fromCBOR: () => ({
      getRequestId: () =>
        Buffer.from(jest.requireActual('uuid').parse(MOCK_REQUEST_ID)),
    }),
  },
}));
jest.mock('../AccountInfoCard', () => () => null);

const QRState = {
  sync: { reading: false },
  sign: {
    request: {
      requestId: MOCK_REQUEST_ID,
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
    let resolveCancel: () => void = () => undefined;
    mockCancelQRSignRequest.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveCancel = resolve;
      }),
    );
    renderComponent();

    const event = fireBeforeRemove();
    await act(async () => undefined);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(mockCancelQRSignRequest).toHaveBeenCalledTimes(1);
    expect(mockDispatch).not.toHaveBeenCalled();

    await act(async () => {
      resolveCancel();
    });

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

  it('does not cancel or block navigation after the signature was submitted', async () => {
    const { getByTestId } = renderComponent();

    await act(async () => {
      fireEvent.press(getByTestId('mock-scan-success'));
    });

    expect(mockSubmitQRSignature).toHaveBeenCalledWith(
      MOCK_REQUEST_ID,
      mockScanCbor.toString('hex'),
    );
    expect(mockListeners.size).toBe(1);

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
