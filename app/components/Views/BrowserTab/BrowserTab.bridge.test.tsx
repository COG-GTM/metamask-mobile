import React from 'react';
import { act, waitFor } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import { MOCK_ACCOUNTS_CONTROLLER_STATE } from '../../../util/test/accountsControllerTestUtils';
import BrowserTab from './BrowserTab';
import AppConstants from '../../../core/AppConstants';
import { BrowserTabProps } from './types';

interface MockBridge {
  url: string;
  onMessage: jest.Mock;
  onDisconnect: jest.Mock;
  sendNotification: jest.Mock;
}

const mockBridges: MockBridge[] = [];
const mockWebViewProps: Record<string, (event: unknown) => unknown> = {};
const mockScanResolvers: ((value: { result: boolean }) => void)[] = [];

jest.mock('../../../core/BackgroundBridge/BackgroundBridge', () =>
  jest.fn().mockImplementation(({ url }: { url: string }) => {
    const bridge = {
      url,
      hostname: new URL(url).hostname,
      onMessage: jest.fn(),
      onDisconnect: jest.fn(),
      sendNotification: jest.fn(),
    };
    mockBridges.push(bridge);
    return bridge;
  }),
);

jest.mock('../../../util/phishingDetection', () => ({
  ...jest.requireActual('../../../util/phishingDetection'),
  getPhishingTestResult: () => ({ result: false }),
  getPhishingTestResultAsync: () =>
    new Promise((resolve) => mockScanResolvers.push(resolve)),
  isProductSafetyDappScanningEnabled: () => true,
}));

jest.mock('../../../core/EntryScriptWeb3', () => ({
  get: () => Promise.resolve(''),
}));

jest.mock('@metamask/react-native-webview', () => {
  const ReactActual = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const MockWebView = ReactActual.forwardRef(
    (props: Record<string, (event: unknown) => unknown>, _ref: unknown) => {
      Object.assign(mockWebViewProps, props);
      return ReactActual.createElement(View, { testID: 'mock-webview' });
    },
  );
  return { WebView: MockWebView };
});

jest.mock('../../UI/UrlAutocomplete', () => {
  const ReactActual = jest.requireActual('react');
  return {
    __esModule: true,
    default: ReactActual.forwardRef(() => null),
  };
});

jest.mock('../../UI/AccountRightButton', () => () => null);

jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      addListener: jest.fn(),
    }),
    useIsFocused: () => true,
  };
});

jest.mock('../../../core/Engine', () => ({
  context: {
    PhishingController: {
      maybeUpdateState: jest.fn(),
      test: () => ({ result: false }),
    },
    NetworkController: {
      getProviderAndBlockTracker: jest.fn(),
    },
  },
}));

const ACME = 'https://acme.example';
const EVIL = 'https://evil.example';

const mockInitialState = {
  browser: { activeTab: 1, whitelist: [], tabs: [{ id: 1 }], history: [] },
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
  initialUrl: `${ACME}/`,
  homePageUrl: AppConstants.HOMEPAGE_URL,
} as unknown as BrowserTabProps;

const rpcMessage = { name: 'metamask-provider', data: { id: 1 } };

const loadStart = (url: string) =>
  mockWebViewProps.onLoadStart({ nativeEvent: { url } });

const postMessage = (url: string, senderOrigin?: string) =>
  mockWebViewProps.onMessage({
    nativeEvent: {
      url,
      data: JSON.stringify(rpcMessage),
      ...(senderOrigin ? { senderOrigin } : {}),
    },
  });

const resolveScan = async (blocked = false) => {
  await act(async () => {
    mockScanResolvers.shift()?.({ result: blocked });
  });
};

const renderTab = async () => {
  renderWithProvider(<BrowserTab {...mockProps} />, {
    state: mockInitialState,
  });
  await waitFor(() => expect(mockWebViewProps.onMessage).toBeDefined());
};

const connectToAcme = async () => {
  act(() => {
    loadStart(`${ACME}/`);
  });
  await resolveScan();
  expect(mockBridges).toHaveLength(1);
  return mockBridges[0];
};

describe('BrowserTab background bridge origin binding', () => {
  beforeEach(() => {
    mockBridges.length = 0;
    mockScanResolvers.length = 0;
    Object.keys(mockWebViewProps).forEach(
      (key) => delete mockWebViewProps[key],
    );
  });

  it('forwards messages from the bridge origin', async () => {
    await renderTab();
    const acmeBridge = await connectToAcme();

    act(() => {
      postMessage(`${ACME}/swap`);
    });

    expect(acmeBridge.onMessage).toHaveBeenCalledWith(rpcMessage);
  });

  it('disconnects the previous bridge before the phishing scan resolves', async () => {
    await renderTab();
    const acmeBridge = await connectToAcme();

    act(() => {
      loadStart(`${EVIL}/`);
    });
    expect(acmeBridge.onDisconnect).toHaveBeenCalled();

    act(() => {
      postMessage(`${EVIL}/`);
    });
    expect(acmeBridge.onMessage).not.toHaveBeenCalled();

    await resolveScan();
    expect(mockBridges).toHaveLength(2);
    expect(mockBridges[1].url).toBe(EVIL);
    expect(mockBridges[1].onMessage).toHaveBeenCalledWith(rpcMessage);
    expect(acmeBridge.onMessage).not.toHaveBeenCalled();
  });

  it('leaves no bridge when the new page is blocked', async () => {
    await renderTab();
    const acmeBridge = await connectToAcme();

    act(() => {
      loadStart(`${EVIL}/`);
    });
    act(() => {
      postMessage(`${EVIL}/`);
    });
    await resolveScan(true);
    act(() => {
      postMessage(`${EVIL}/`);
    });

    expect(mockBridges).toHaveLength(1);
    expect(acmeBridge.onDisconnect).toHaveBeenCalled();
    expect(acmeBridge.onMessage).not.toHaveBeenCalled();
  });

  it('drops messages whose native sender origin does not match the bridge', async () => {
    await renderTab();
    act(() => {
      loadStart(`${EVIL}/`);
    });
    await resolveScan();

    // iOS: evil.example starts a navigation to the connected site; the bridge is
    // switched before the new document commits while evil.example keeps running.
    act(() => {
      loadStart(`${ACME}/`);
    });
    await resolveScan();
    const acmeBridge = mockBridges[mockBridges.length - 1];
    expect(acmeBridge.url).toBe(ACME);

    act(() => {
      postMessage(`${ACME}/`, EVIL);
    });
    expect(acmeBridge.onMessage).not.toHaveBeenCalled();

    act(() => {
      postMessage(`${ACME}/`, ACME);
    });
    expect(acmeBridge.onMessage).toHaveBeenCalledWith(rpcMessage);
  });

  it('ignores a stale scan result from a superseded navigation', async () => {
    await renderTab();
    act(() => {
      loadStart(`${ACME}/`);
    });
    act(() => {
      loadStart(`${EVIL}/`);
    });

    await resolveScan();
    expect(mockBridges).toHaveLength(0);

    await resolveScan();
    expect(mockBridges).toHaveLength(1);
    expect(mockBridges[0].url).toBe(EVIL);
  });

  it('keeps the bridge during a same-origin navigation scan', async () => {
    await renderTab();
    const acmeBridge = await connectToAcme();

    act(() => {
      loadStart(`${ACME}/page2`);
    });
    act(() => {
      postMessage(`${ACME}/page2`);
    });

    expect(acmeBridge.onDisconnect).not.toHaveBeenCalled();
    expect(acmeBridge.onMessage).toHaveBeenCalledWith(rpcMessage);
  });

  it('does not queue messages from the departing page', async () => {
    await renderTab();
    const acmeBridge = await connectToAcme();

    act(() => {
      loadStart(`${EVIL}/`);
    });
    act(() => {
      postMessage(`${EVIL}/`, ACME);
      postMessage(`${EVIL}/`, EVIL);
    });
    await resolveScan();

    const evilBridge = mockBridges[mockBridges.length - 1];
    expect(evilBridge.url).toBe(EVIL);
    expect(evilBridge.onMessage).toHaveBeenCalledTimes(1);
    expect(acmeBridge.onMessage).not.toHaveBeenCalled();
  });
});
