import React from 'react';
import { act, waitFor } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import { MOCK_ACCOUNTS_CONTROLLER_STATE } from '../../../util/test/accountsControllerTestUtils';
import BrowserTab from './BrowserTab';
import AppConstants from '../../../core/AppConstants';

const mockWebViewProps: {
  current?: Record<string, (event: unknown) => unknown>;
} = {};
const mockBridgeOnMessage = jest.fn();

jest.mock('@metamask/react-native-webview', () => {
  const ReactActual = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const WebView = ReactActual.forwardRef(
    (props: Record<string, (event: unknown) => unknown>, _ref: unknown) => {
      mockWebViewProps.current = props;
      return ReactActual.createElement(View, { testID: props.testID });
    },
  );
  return { WebView };
});

jest.mock('../../../core/BackgroundBridge/BackgroundBridge', () =>
  jest.fn().mockImplementation(({ url }: { url: string }) => ({
    url,
    hostname: new URL(url).hostname,
    onMessage: mockBridgeOnMessage,
    onDisconnect: jest.fn(),
    sendNotification: jest.fn(),
  })),
);

jest.mock('../../../util/phishingDetection', () => ({
  ...jest.requireActual('../../../util/phishingDetection'),
  getPhishingTestResultAsync: jest.fn().mockResolvedValue({ result: false }),
}));

jest.mock('../../../core/EntryScriptWeb3', () => ({
  get: jest.fn().mockResolvedValue(''),
}));

jest.mock('../../UI/UrlAutocomplete', () => {
  const ReactActual = jest.requireActual('react');
  return {
    __esModule: true,
    default: ReactActual.forwardRef(() => null),
  };
});

jest.mock('../../UI/AccountRightButton', () => () => null);

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    goBack: jest.fn(),
    navigate: jest.fn(),
    setOptions: jest.fn(),
    addListener: jest.fn(),
  }),
  useIsFocused: () => true,
}));

jest.mock('../../../core/Engine', () => ({
  context: {
    PhishingController: {
      maybeUpdateState: jest.fn(),
      test: () => ({ result: false, name: 'test' }),
    },
  },
}));

const TOP_URL = 'https://acme-market.example';

const mockInitialState = {
  browser: {
    activeTab: 1,
    tabs: [{ id: 1, url: TOP_URL }],
    whitelist: [],
  },
  engine: {
    backgroundState: {
      ...backgroundState,
      AccountsController: MOCK_ACCOUNTS_CONTROLLER_STATE,
    },
  },
  transaction: { selectedAsset: '' },
};

const mockProps = {
  id: 1,
  activeTab: 1,
  defaultProtocol: 'https://',
  selectedAddress: '0x123',
  whitelist: [],
  bookmarks: [],
  searchEngine: 'Google',
  newTab: jest.fn(),
  addBookmark: jest.fn(),
  addToBrowserHistory: jest.fn(),
  addToWhitelist: jest.fn(),
  updateTabInfo: jest.fn(),
  showTabs: jest.fn(),
  setOnboardingWizardStep: jest.fn(),
  wizardStep: 1,
  isIpfsGatewayEnabled: false,
  chainId: '0x1',
  isInTabsView: false,
  initialUrl: TOP_URL,
  homePageUrl: AppConstants.HOMEPAGE_URL,
};

const providerMessage = {
  name: 'metamask-provider',
  data: { id: 1, jsonrpc: '2.0', method: 'eth_requestAccounts' },
};

const renderAndLoad = async () => {
  renderWithProvider(<BrowserTab {...mockProps} />, {
    state: mockInitialState,
  });
  await waitFor(() =>
    expect(mockWebViewProps.current?.onLoadStart).toBeDefined(),
  );
  await act(async () => {
    await mockWebViewProps.current?.onLoadStart({
      nativeEvent: { url: `${TOP_URL}/`, loading: true },
    });
  });
};

const postMessage = (nativeEvent: Record<string, unknown>) =>
  act(() => {
    mockWebViewProps.current?.onMessage({
      nativeEvent: {
        url: `${TOP_URL}/`,
        data: JSON.stringify(providerMessage),
        ...nativeEvent,
      },
    });
  });

describe('BrowserTab onMessage sender check', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWebViewProps.current = undefined;
  });

  it('forwards messages from the main frame of the bridge origin', async () => {
    await renderAndLoad();
    await postMessage({ isMainFrame: true, frameOrigin: TOP_URL });
    expect(mockBridgeOnMessage).toHaveBeenCalledWith(providerMessage);
  });

  it('drops messages from a cross-origin iframe', async () => {
    await renderAndLoad();
    await postMessage({
      isMainFrame: false,
      frameOrigin: 'https://mallory.example',
    });
    expect(mockBridgeOnMessage).not.toHaveBeenCalled();
  });

  it('drops messages from a same-origin iframe', async () => {
    await renderAndLoad();
    await postMessage({ isMainFrame: false, frameOrigin: TOP_URL });
    expect(mockBridgeOnMessage).not.toHaveBeenCalled();
  });

  it('drops messages from a sandboxed (opaque origin) iframe', async () => {
    await renderAndLoad();
    await postMessage({ isMainFrame: false, frameOrigin: 'null' });
    expect(mockBridgeOnMessage).not.toHaveBeenCalled();
  });

  it('drops main frame messages whose origin differs from the bridge origin', async () => {
    await renderAndLoad();
    await postMessage({
      isMainFrame: true,
      frameOrigin: 'https://mallory.example',
    });
    expect(mockBridgeOnMessage).not.toHaveBeenCalled();
  });

  it('drops messages without sender frame information', async () => {
    await renderAndLoad();
    await postMessage({});
    expect(mockBridgeOnMessage).not.toHaveBeenCalled();
  });
});
