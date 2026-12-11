// eslint-disable-next-line import/no-nodejs-modules
import vm from 'vm';
import React from 'react';
import { act } from '@testing-library/react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import { MOCK_ACCOUNTS_CONTROLLER_STATE } from '../../../util/test/accountsControllerTestUtils';
import BrowserTab from './BrowserTab';
import AppConstants from '../../../core/AppConstants';
import BrowserUrlBar from '../../UI/BrowserUrlBar';
import { BrowserViewSelectorsIDs } from '../../../../e2e/selectors/Browser/BrowserView.selectors';

const mockInjectJavaScript = jest.fn();
let mockDistinctId = '';

jest.mock('@metamask/react-native-webview', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { forwardRef, useImperativeHandle } = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require('react-native');
  const WebView = forwardRef(
    (props: Record<string, unknown>, ref: React.Ref<unknown>) => {
      useImperativeHandle(ref, () => ({
        injectJavaScript: mockInjectJavaScript,
        stopLoading: jest.fn(),
      }));
      return <View {...props} />;
    },
  );
  return { WebView };
});

jest.mock('../../UI/AccountRightButton', () => () => null);
jest.mock('../../UI/UrlAutocomplete', () => ({
  __esModule: true,
  default: jest.requireActual('react').forwardRef(jest.fn(() => null)),
}));

jest.mock('../../../components/hooks/useMetrics', () => ({
  ...jest.requireActual('../../../components/hooks/useMetrics'),
  useMetrics: () => ({
    trackEvent: jest.fn(),
    createEventBuilder: jest.fn(() => ({
      addProperties: jest.fn().mockReturnThis(),
      build: jest.fn(),
    })),
    isEnabled: () => true,
    getMetaMetricsId: () => Promise.resolve(mockDistinctId),
  }),
}));

jest.mock('../../../core/BackgroundBridge/BackgroundBridge', () =>
  jest.fn().mockImplementation(() => ({
    onMessage: jest.fn(),
    onDisconnect: jest.fn(),
    sendNotification: jest.fn(),
  })),
);

jest.mock('../../../util/phishingDetection', () => ({
  getPhishingTestResult: jest.fn(() => ({ result: false })),
  getPhishingTestResultAsync: jest.fn(() => Promise.resolve({ result: false })),
  isProductSafetyDappScanningEnabled: jest.fn(() => false),
}));

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    goBack: jest.fn(),
    navigate: jest.fn(),
    addListener: jest.fn(),
  }),
  useIsFocused: () => true,
}));

jest.mock('../../../core/Engine', () => ({
  context: {
    PhishingController: {
      maybeUpdateState: jest.fn(),
      test: () => ({ result: false }),
    },
  },
}));

const INJECTION = '";window.pwned=true;"';

const buildState = (searchEngine = 'Google') => ({
  browser: { activeTab: 1, whitelist: [], tabs: [], history: [] },
  settings: { searchEngine },
  engine: {
    backgroundState: {
      ...backgroundState,
      AccountsController: MOCK_ACCOUNTS_CONTROLLER_STATE,
    },
  },
  transaction: { selectedAsset: '' },
});

const props = {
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
  initialUrl: 'https://example.com/',
  homePageUrl: AppConstants.HOMEPAGE_URL,
};

const renderBrowserTab = (searchEngine?: string) =>
  renderWithProvider(<BrowserTab {...props} />, {
    state: buildState(searchEngine),
  });

const runInjectedScript = (script: string) => {
  const sandbox = {
    window: {
      location: { href: '' },
      dispatchEvent: jest.fn(),
    } as Record<string, unknown>,
    Event: class {},
  };
  vm.runInNewContext(script, sandbox);
  return sandbox.window;
};

const findInjectedScript = (marker: string): string => {
  const call = mockInjectJavaScript.mock.calls.find(([script]) =>
    script.includes(marker),
  );
  if (!call) throw new Error(`No injected script containing ${marker}`);
  return call[0];
};

describe('BrowserTab injected scripts', () => {
  beforeEach(() => {
    mockInjectJavaScript.mockClear();
    mockDistinctId = 'distinct-id';
  });

  it('navigates to the submitted URL without reinterpreting its characters', async () => {
    const { findByTestId, UNSAFE_getByType } = renderBrowserTab();
    await findByTestId(BrowserViewSelectorsIDs.BROWSER_WEBVIEW_ID);
    const { onSubmitEditing } = UNSAFE_getByType(BrowserUrlBar).props;
    const url = 'https://example.com/a\\b\\';

    await act(async () => {
      await onSubmitEditing(url);
    });

    const pageWindow = runInjectedScript(
      findInjectedScript('window.location.href'),
    );
    expect(pageWindow.location).toEqual({ href: url });
  });

  it('injects homepage values as string literals', async () => {
    const searchEngine = `Google${INJECTION}`;
    mockDistinctId = `id${INJECTION}`;
    const { findByTestId } = renderBrowserTab(searchEngine);
    const webview = await findByTestId(
      BrowserViewSelectorsIDs.BROWSER_WEBVIEW_ID,
    );

    await act(async () => {
      await webview.props.onLoadStart({
        nativeEvent: { url: AppConstants.HOMEPAGE_URL },
      });
    });

    const pageWindow = runInjectedScript(
      findInjectedScript('__mmSearchEngine'),
    );
    expect(pageWindow.__mmSearchEngine).toBe(searchEngine);
    expect(pageWindow.__mmDistinctId).toBe(mockDistinctId);
    expect(pageWindow.__mmMetametrics).toBe(true);
    expect(pageWindow).not.toHaveProperty('pwned');
  });
});
