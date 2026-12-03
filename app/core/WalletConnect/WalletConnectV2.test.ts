import { ERROR_MESSAGES, WC2Manager } from './WalletConnectV2';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: Ignoring the import error for testing purposes
import { NavigationContainerRef } from '@react-navigation/native';
import { SessionTypes } from '@walletconnect/types/dist/types/sign-client/session';
import StorageWrapper from '../../store/storage-wrapper';
import AppConstants from '../AppConstants';
import Engine from '../Engine';
import { IWalletKit, WalletKitTypes } from '@reown/walletkit';
import WalletConnect from './WalletConnect';
import WalletConnect2Session from './WalletConnect2Session';
// eslint-disable-next-line import/no-namespace
import * as wcUtils from './wc-utils';
import { Core } from '@walletconnect/core';
import { Alert } from 'react-native';

import { getPhishingTestResultAsync } from '../../util/phishingDetection';
jest.mock('../AppConstants', () => ({
  WALLET_CONNECT: {
    PROJECT_ID: 'test-project-id',
    PERMISSION_ORIGINS: 'wc2sessions_permission_origins',
    METADATA: {
      name: 'Test Wallet',
      description: 'Test Wallet Description',
      url: 'https://example.com',
      icons: ['https://example.com/icon.png'],
    },
  },
  BUNDLE_IDS: {
    ANDROID: 'com.test.app',
  },
  DEEPLINKS: {
    ORIGIN_DEEPLINK: 'deeplink-origin',
  },
}));

jest.mock('@reown/walletkit', () => {
  const mockClient = {
    approveRequest: jest.fn(),
    rejectRequest: jest.fn(),
    updateSession: jest.fn().mockResolvedValue(true),
    getPendingSessionRequests: jest.fn(),
    getPendingSessionProposals: jest.fn(),
    getActiveSessions: jest.fn().mockReturnValue({
      'test-topic': {
        topic: 'test-topic',
        pairingTopic: 'test-pairing',
        peer: {
          metadata: { url: 'https://example.com', name: 'Test App', icons: [] },
        },
      },
    }),
    approveSession: jest.fn(),
    rejectSession: jest.fn(),
    disconnectSession: jest.fn(function ({ topic }) {
      delete this.sessions?.[topic];
      return Promise.resolve(true);
    }),
    on: jest.fn(),
    respondSessionRequest: jest.fn(),
    core: {
      pairing: {
        pair: jest.fn().mockResolvedValue({
          topic: 'test-topic',
          expiry: 10000000,
          relay: {
            protocol: 'irn',
          },
          active: true,
          peerMetadata: {
            name: 'Test App',
            description: 'Test App Description',
            url: 'https://example.com',
            icons: ['https://example.com/icon.png'],
          },
          methods: ['eth_sendTransaction'],
        }),
      },
    },
  };

  return {
    __esModule: true,
    default: {
      init: jest.fn().mockResolvedValue(mockClient),
    },
    WalletKit: {
      init: jest.fn().mockResolvedValue(mockClient),
    },
    Client: jest.fn().mockImplementation(() => mockClient),
    SingleEthereum: {
      init: jest.fn().mockResolvedValue(mockClient),
    },
  };
});

jest.mock('../Engine', () => ({
  context: {
    AccountsController: {
      getSelectedAccount: jest.fn().mockReturnValue({
        address: '0x1234567890abcdef1234567890abcdef12345678',
      }),
    },
    KeyringController: {
      isUnlocked: jest.fn().mockReturnValue(true),
    },
    PermissionController: {
      requestPermissions: jest.fn().mockResolvedValue(true),
      getPermission: jest.fn().mockReturnValue({
        id: 'mockPermissionId',
      }),
      revokeAllPermissions: jest.fn(),
      hasPermissions: jest.fn().mockReturnValue(false),
    },
  },
}));

jest.mock('../Permissions', () => ({
  ...jest.requireActual('../Permissions'),
  getPermittedAccounts: jest
    .fn()
    .mockReturnValue(['0x1234567890abcdef1234567890abcdef12345678']),
  getPermittedChains: jest.fn().mockResolvedValue(['eip155:1']),
}));

jest.mock('../../selectors/networkController', () => ({
  selectEvmChainId: jest.fn().mockReturnValue('0x1'),
  selectProviderConfig: jest.fn().mockReturnValue({
    type: 'mainnet',
    chainId: '0x1',
    ticker: 'ETH',
  }),
  selectEvmNetworkConfigurationsByChainId: jest.fn().mockReturnValue({}),
  selectSelectedNetworkClientId: jest.fn().mockReturnValue('0x1'),
}));

jest.mock('../../store/storage-wrapper', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
}));

jest.mock('../../util/phishingDetection', () => ({
  getPhishingTestResultAsync: jest.fn().mockResolvedValue({ result: false }),
}));

jest.mock('./WalletConnect2Session', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation((opts) => ({
    updateSession: jest.fn(),
    handleRequest: jest.fn(),
    removeListeners: jest.fn(),
    setDeeplink: jest.fn(),
    isHandlingRequest: jest.fn().mockReturnValue(false),
    getPermissionOrigin: jest
      .fn()
      .mockReturnValue(opts?.permissionOrigin ?? 'example.com'),
  })),
}));

jest.mock('../BackgroundBridge/BackgroundBridge', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    inpageProvider: {},
  })),
}));

jest.mock('./WalletConnect', () => ({
  newSession: jest.fn().mockResolvedValue({}),
}));

jest.mock('@walletconnect/core', () => ({
  Core: jest.fn().mockImplementation((opts) => ({
    projectId: opts?.projectId,
    logger: opts?.logger,
  })),
}));

describe('WC2Manager', () => {
  let manager: WC2Manager;
  let mockNavigation: NavigationContainerRef;
  let mockApproveSession: jest.SpyInstance;
  const _sessions: { [topic: string]: WalletConnect2Session } = {};

  beforeEach(async () => {
    mockNavigation = {
      getCurrentRoute: jest.fn().mockReturnValue({ name: 'Home' }),
      navigate: jest.fn(),
    } as unknown as NavigationContainerRef;

    const initResult = await WC2Manager.init({
      navigation: mockNavigation,
      sessions: _sessions,
    });
    if (!initResult) {
      throw new Error('Failed to initialize WC2Manager');
    }
    manager = initResult;

    // Access private property for testing using unknown cast
    const web3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
      .web3Wallet;
    mockApproveSession = jest.spyOn(web3Wallet, 'approveSession');
  });

  it('should correctly handle a session proposal', async () => {
    const mockSessionProposal = {
      id: 1,
      params: {
        id: 1,
        pairingTopic: 'test-pairing',
        proposer: {
          publicKey: 'test-public-key',
          metadata: {
            name: 'Test App',
            description: 'Test App',
            url: 'https://example.com',
            icons: ['https://example.com/icon.png'],
          },
        },
        expiryTimestamp: Date.now() + 300000,
        relays: [{ protocol: 'irn' }],
        requiredNamespaces: {
          eip155: {
            chains: ['eip155:1'],
            methods: ['eth_sendTransaction'],
            events: ['chainChanged', 'accountsChanged'],
          },
        },
        optionalNamespaces: {},
      },
      verifyContext: {
        verified: {
          verifyUrl: 'https://example.com',
          validation: 'VALID' as const,
          origin: 'https://example.com',
        },
      },
    };

    await manager.onSessionProposal(mockSessionProposal);

    expect(mockApproveSession).toHaveBeenCalledWith({
      id: 1,
      namespaces: {
        eip155: {
          chains: ['eip155:1'],
          methods: expect.any(Array),
          events: ['chainChanged', 'accountsChanged'],
          accounts: ['eip155:1:0x1234567890abcdef1234567890abcdef12345678'],
        },
      },
    });
  });

  describe('WC2Manager Initialization', () => {
    it('should initialize correctly when called with valid inputs', async () => {
      const result = await WC2Manager.init({ navigation: mockNavigation });
      expect(result).toBeInstanceOf(WC2Manager);
    });

    it('should not initialize if navigation is missing', async () => {
      const result = await WC2Manager.init({
        navigation: null as unknown as NavigationContainerRef,
      });
      expect(result).toBeUndefined();
    });
  });

  describe('WC2Manager Sessions', () => {
    it('should return active sessions', () => {
      const sessions = manager.getSessions();
      expect(sessions.length).toBeGreaterThan(0);
      expect(sessions[0].topic).toEqual('test-topic');
    });

    it('should return the correct session for a given topic', () => {
      const session = manager.getSession('test-topic');
      expect(session).toBeDefined();
      expect(session?.topic).toEqual('test-topic');
    });

    it('should return undefined for a non-existent topic', () => {
      const session = manager.getSession('non-existent-topic');
      expect(session).toBeUndefined();
    });
  });

  describe('WC2Manager connect', () => {
    it('includes v2 URIs in paired sessions', async () => {
      const mockWcUri = 'wc://testv2uri';

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: AppConstants.DEEPLINKS.ORIGIN_DEEPLINK,
      });

      const pairedSessions = manager.getSessions();
      expect(pairedSessions.length).toBeGreaterThan(0);
    });

    it('does not connect if URI is invalid', async () => {
      const mockWcUri = 'invalid-uri';

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: AppConstants.DEEPLINKS.ORIGIN_DEEPLINK,
      });

      const sessions = manager.getSessions();
      expect(sessions.length).toBe(1);
    });

    it('includes and stores deepink session', async () => {
      const mockWcUri =
        'wc:7f6e504bfad60b485450578e05678441fa7a8ea2b3d7d678ef6c72a2efe0f6ad@2?relay-protocol=irn&symKey=587d5484ce2a2a6ee3ba1962fdd7e8588e06200c46823bd18fbd67def96ad303';

      const storageSpy = jest.spyOn(StorageWrapper, 'setItem');

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: AppConstants.DEEPLINKS.ORIGIN_DEEPLINK,
      });

      const pairedSessions = manager.getSessions();
      expect(pairedSessions.length).toBeGreaterThan(0);

      expect(storageSpy).toHaveBeenCalledWith(
        AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
        expect.any(String),
      );
    });

    it('shows loading indicator for existing sessionTopic connections', async () => {
      const mockWcUri = 'wc://test@2?sessionTopic=test-topic';
      const showLoadingSpy = jest.spyOn(wcUtils, 'showWCLoadingState');

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: AppConstants.DEEPLINKS.ORIGIN_DEEPLINK,
      });

      expect(showLoadingSpy).toHaveBeenCalledTimes(1);
    });

    it('creates new session for WalletConnect v1 URIs', async () => {
      const mockWcUri = 'wc:00e46b69-d0cc-4b3e-b6a2-cee442f97188@1';
      const WalletConnectSpy = jest.spyOn(WalletConnect, 'newSession');

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: 'qrcode',
      });

      expect(WalletConnectSpy).toHaveBeenCalledWith(
        mockWcUri,
        'https://example.com',
        false,
        'qrcode',
      );
    });

    it('logs a warning to console on invalid URIs', async () => {
      const mockWcUri = 'invalid:uri';
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await manager.connect({
        wcUri: mockWcUri,
        redirectUrl: 'https://example.com',
        origin: 'qrcode',
      });

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('WC2Manager session request handling', () => {
    let mockWeb3Wallet: IWalletKit;

    beforeEach(() => {
      mockWeb3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
    });

    it('should handle session requests through event emission', async () => {
      // Get the callback that was registered for 'session_request'
      const sessionRequestCallback = (
        mockWeb3Wallet.on as jest.Mock
      ).mock.calls.find(([event]) => event === 'session_request')?.[1];

      expect(sessionRequestCallback).toBeDefined();

      const mockRequest = {
        topic: 'test-topic',
        id: 1,
        params: {
          request: {
            method: 'eth_sendTransaction',
            params: [],
          },
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://example.com',
            validation: 'VALID' as const,
            origin: 'https://example.com',
          },
        },
      };

      // Call the callback directly
      await sessionRequestCallback(mockRequest);

      const session = manager.getSession('test-topic');
      expect(session).toBeDefined();
    });

    it('rejects invalid session requests through event emission', async () => {
      const sessionRequestCallback = (
        mockWeb3Wallet.on as jest.Mock
      ).mock.calls.find(([event]) => event === 'session_request')?.[1];

      expect(sessionRequestCallback).toBeDefined();

      const mockRequest = {
        topic: 'invalid-topic',
        id: 1,
        params: {
          request: {
            method: 'eth_sendTransaction',
            params: [],
          },
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://example.com',
            validation: 'VALID' as const,
            origin: 'https://example.com',
          },
        },
      };

      const respondSpy = jest.spyOn(mockWeb3Wallet, 'respondSessionRequest');

      // Call the callback directly
      await sessionRequestCallback(mockRequest);

      expect(respondSpy).toHaveBeenCalledWith({
        topic: 'invalid-topic',
        response: {
          id: 1,
          jsonrpc: '2.0',
          error: { code: 1, message: ERROR_MESSAGES.INVALID_ID },
        },
      });
    });

    it('logs an error to console on session request error', async () => {
      const sessionRequestCallback = (
        mockWeb3Wallet.on as jest.Mock
      ).mock.calls.find(([event]) => event === 'session_request')?.[1];

      const mockRequest = {
        topic: 'test-topic',
        id: 1,
        params: {
          request: {
            method: 'eth_sendTransaction',
            params: [],
          },
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://example.com',
            validation: 'VALID' as const,
            origin: 'https://example.com',
          },
        },
      };

      // Mock an error in session handling
      const session = manager.getSession('test-topic');
      if (session) {
        const mockSession = _sessions[session.topic];
        mockSession.handleRequest = jest
          .fn()
          .mockRejectedValue(new Error('Test error'));
      }

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await sessionRequestCallback(mockRequest);

      expect(consoleSpy).toHaveBeenCalledWith(
        'WC2::onSessionRequest() Error while handling request',
        expect.any(Error),
      );

      consoleSpy.mockRestore();
    });
  });

  describe('WC2Manager removeSession', () => {
    it('should correctly remove a session and revoke permissions', async () => {
      const session = manager.getSession('test-topic');
      expect(session).toBeDefined();

      const revokeAllPermissionsSpy = jest.spyOn(
        Engine.context.PermissionController,
        'revokeAllPermissions',
      );

      await manager.removeSession(session as SessionTypes.Struct);

      const removedSession = manager.getSession('test-topic');
      expect(removedSession).toEqual({
        pairingTopic: 'test-pairing',
        peer: {
          metadata: { icons: [], name: 'Test App', url: 'https://example.com' },
        },
        topic: 'test-topic',
      });
      expect(revokeAllPermissionsSpy).toHaveBeenCalledWith('test-topic');
    });
  });

  describe('WC2Manager unverified session teardown', () => {
    const unverifiedOrigin = 'wc-testpairing.unverified.invalid';

    beforeEach(() => {
      (
        manager as unknown as { sessions: Record<string, unknown> }
      ).sessions['test-topic'] = {
        removeListeners: jest.fn(),
        getPermissionOrigin: () => unverifiedOrigin,
      };
      (
        Engine.context.PermissionController.hasPermissions as jest.Mock
      ).mockImplementation((origin: string) => origin === unverifiedOrigin);
      (
        Engine.context.PermissionController.revokeAllPermissions as jest.Mock
      ).mockClear();
    });

    afterEach(() => {
      (
        Engine.context.PermissionController.hasPermissions as jest.Mock
      ).mockReset();
    });

    it('revokes the synthetic grant when an unverified session is removed', async () => {
      const session = manager.getSession('test-topic');
      await manager.removeSession(session as SessionTypes.Struct);

      expect(
        Engine.context.PermissionController.revokeAllPermissions,
      ).toHaveBeenCalledWith(unverifiedOrigin);
    });

    it('keeps a synthetic grant still used by another session on the pairing', async () => {
      (
        manager as unknown as { sessions: Record<string, unknown> }
      ).sessions['other-topic'] = {
        removeListeners: jest.fn(),
        getPermissionOrigin: () => unverifiedOrigin,
      };
      const session = manager.getSession('test-topic');
      await manager.removeSession(session as SessionTypes.Struct);

      expect(
        Engine.context.PermissionController.revokeAllPermissions,
      ).not.toHaveBeenCalledWith(unverifiedOrigin);
    });

    it('revokes the synthetic grant when all sessions are removed', async () => {
      await manager.removeAll();

      expect(
        Engine.context.PermissionController.revokeAllPermissions,
      ).toHaveBeenCalledWith(unverifiedOrigin);
    });
  });

  describe('WC2Manager removeAll', () => {
    it('should remove all sessions and clear storage', async () => {
      const clearStorageSpy = jest.spyOn(StorageWrapper, 'setItem');

      await manager.removeAll();

      const sessions = manager.getSessions();
      expect(sessions.length).toEqual(1);
      expect(clearStorageSpy).toHaveBeenCalledWith(
        AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
        JSON.stringify({}),
      );
    });
  });

  describe('WC2Manager isWalletConnect', () => {
    it('returns true for valid WalletConnect origins', () => {
      const result = manager.isWalletConnect('https://example.com');
      expect(result).toBe(true);
    });

    it('returns false for invalid WalletConnect origins', () => {
      const result = manager.isWalletConnect('https://invalid.com');
      expect(result).toBe(false);
    });
  });

  describe('WC2Manager session proposal handling', () => {
    it('returns rejectSession event to wallet on proposal rejection', async () => {
      const mockPermissionController = Engine.context.PermissionController;
      (
        mockPermissionController.requestPermissions as jest.Mock
      ).mockRejectedValueOnce(new Error('User rejected'));

      const mockSessionProposal = {
        id: 1,
        params: {
          id: 1,
          pairingTopic: 'test-pairing',
          proposer: {
            publicKey: 'test-public-key',
            metadata: {
              name: 'Test App',
              description: 'Test App',
              url: 'https://example.com',
              icons: ['https://example.com/icon.png'],
            },
          },
          requiredNamespaces: {
            eip155: {
              chains: ['eip155:1'],
              methods: ['eth_sendTransaction'],
              events: ['chainChanged'],
            },
          },
          optionalNamespaces: {
            eip155: {
              chains: ['eip155:1'],
              methods: ['eth_sendTransaction'],
              events: ['chainChanged'],
            },
          },
          expiryTimestamp: 10000000,
          relays: [
            {
              protocol: 'irn',
            },
          ],
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://example.com',
            validation: 'VALID' as const,
            origin: 'https://example.com',
          },
        },
      };

      const mockWeb3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      const rejectSessionSpy = jest.spyOn(mockWeb3Wallet, 'rejectSession');

      await manager.onSessionProposal(mockSessionProposal);

      expect(rejectSessionSpy).toHaveBeenCalledWith({
        id: 1,
        reason: expect.any(Object),
      });
    });

    it('logs "invalid wallet status" error to console on session proposal with invalid wallet status', async () => {
      const mockSessionProposal = {
        id: 1,
        params: {
          id: 1,
          pairingTopic: 'test-pairing',
          proposer: {
            publicKey: 'test-public-key',
            metadata: {
              name: 'Test App',
              description: 'Test App',
              url: 'https://example.com',
              icons: ['https://example.com/icon.png'],
            },
          },
          requiredNamespaces: {
            eip155: {
              chains: ['eip155:1'],
              methods: ['eth_sendTransaction'],
              events: ['chainChanged'],
            },
          },
          optionalNamespaces: {
            eip155: {
              chains: ['eip155:1'],
              methods: ['eth_sendTransaction'],
              events: ['chainChanged'],
            },
          },
          expiryTimestamp: 10000000,
          relays: [
            {
              protocol: 'irn',
            },
          ],
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://example.com',
            validation: 'VALID' as const,
            origin: 'https://example.com',
          },
        },
      };

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await manager.onSessionProposal(mockSessionProposal);

      expect(consoleSpy).toHaveBeenCalledWith(
        'invalid wallet status',
        expect.any(Error),
      );
      consoleSpy.mockRestore();
    });
  });

  describe('WC2Manager session proposal WalletConnect Verify', () => {
    const buildProposal = (verified: {
      origin: string;
      validation: 'UNKNOWN' | 'VALID' | 'INVALID';
      isScam?: boolean;
    }) => ({
      id: 2,
      params: {
        id: 2,
        pairingTopic: 'abcdef0123456789',
        proposer: {
          publicKey: 'test-public-key',
          metadata: {
            name: 'Uniswap',
            description: 'Uniswap',
            url: 'https://app.uniswap.org',
            icons: ['https://app.uniswap.org/icon.png'],
          },
        },
        requiredNamespaces: {},
        optionalNamespaces: {},
        expiryTimestamp: 10000000,
        relays: [{ protocol: 'irn' }],
      },
      verifyContext: {
        verified: {
          verifyUrl: 'https://verify.walletconnect.org',
          ...verified,
        },
      },
    });

    let alertSpy: jest.SpyInstance;
    beforeEach(() => {
      alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
      (
        Engine.context.PermissionController.requestPermissions as jest.Mock
      ).mockClear();
    });
    afterEach(() => {
      alertSpy.mockRestore();
    });

    it.each([
      [
        'marked as a scam',
        {
          origin: 'https://app.uniswap.org',
          validation: 'VALID' as const,
          isScam: true,
        },
      ],
      [
        'with INVALID validation',
        { origin: 'https://evil.example', validation: 'INVALID' as const },
      ],
    ])(
      'rejects proposals %s without requesting permissions',
      async (_, verified) => {
        const mockWeb3Wallet = (
          manager as unknown as { web3Wallet: IWalletKit }
        ).web3Wallet;
        const rejectSessionSpy = jest.spyOn(mockWeb3Wallet, 'rejectSession');

        await manager.onSessionProposal(buildProposal(verified));

        expect(rejectSessionSpy).toHaveBeenCalledWith({
          id: 2,
          reason: expect.any(Object),
        });
        expect(
          Engine.context.PermissionController.requestPermissions,
        ).not.toHaveBeenCalled();
        expect(mockApproveSession).not.toHaveBeenCalledWith(
          expect.objectContaining({ id: 2 }),
        );
        expect(alertSpy).toHaveBeenCalled();
      },
    );

    it('keys permissions for unverified proposals by a WalletConnect-specific origin', async () => {
      mockApproveSession.mockResolvedValueOnce({
        topic: 'new-topic',
        pairingTopic: 'abcdef0123456789',
      } as unknown as SessionTypes.Struct);
      await manager.onSessionProposal(
        buildProposal({
          origin: 'https://app.uniswap.org',
          validation: 'UNKNOWN',
        }),
      );

      expect(
        Engine.context.PermissionController.requestPermissions,
      ).toHaveBeenCalledWith(
        { origin: 'wc-abcdef0123456789.unverified.invalid' },
        expect.any(Object),
      );
      expect(
        Engine.context.PermissionController.requestPermissions,
      ).not.toHaveBeenCalledWith(
        { origin: 'app.uniswap.org' },
        expect.any(Object),
      );
      expect(WalletConnect2Session).toHaveBeenLastCalledWith(
        expect.objectContaining({
          permissionOrigin: 'wc-abcdef0123456789.unverified.invalid',
        }),
      );
    });

    it('rejects unverified proposals whose claimed url is flagged as phishing', async () => {
      const mockWeb3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      const rejectSessionSpy = jest.spyOn(mockWeb3Wallet, 'rejectSession');
      (getPhishingTestResultAsync as jest.Mock).mockResolvedValueOnce({
        result: true,
      });

      await manager.onSessionProposal(
        buildProposal({
          origin: 'https://app.uniswap.org',
          validation: 'UNKNOWN',
        }),
      );

      expect(getPhishingTestResultAsync).toHaveBeenCalledWith(
        'https://app.uniswap.org',
      );
      expect(rejectSessionSpy).toHaveBeenCalledWith({
        id: 2,
        reason: expect.any(Object),
      });
      expect(
        Engine.context.PermissionController.requestPermissions,
      ).not.toHaveBeenCalled();
      expect(alertSpy).toHaveBeenCalled();
    });

    it.each(['HTTPS://evil.example', 'wc://evil.example/path'])(
      'phishing-scans the claimed hostname of %s over https',
      async (claimedUrl) => {
        (getPhishingTestResultAsync as jest.Mock).mockClear();
        const proposal = buildProposal({
          origin: 'https://evil.example',
          validation: 'UNKNOWN',
        });
        proposal.params.proposer.metadata.url = claimedUrl;

        await manager.onSessionProposal(proposal);

        expect(getPhishingTestResultAsync).toHaveBeenCalledWith(
          'https://evil.example',
        );
      },
    );

    it('revokes the synthetic grant when approving an unverified session fails', async () => {
      (manager as unknown as { sessions: Record<string, unknown> }).sessions =
        {};
      const hasPermissions = Engine.context.PermissionController
        .hasPermissions as jest.Mock;
      hasPermissions.mockReturnValue(true);
      const revoke = Engine.context.PermissionController
        .revokeAllPermissions as jest.Mock;
      revoke.mockClear();
      mockApproveSession.mockRejectedValueOnce(new Error('approve failed'));
      const web3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      const proposal = buildProposal({
        origin: 'https://app.uniswap.org',
        validation: 'UNKNOWN',
      });
      jest.spyOn(web3Wallet, 'getActiveSessions').mockReturnValueOnce({
        'saved-topic': {
          topic: 'saved-topic',
          pairingTopic: proposal.params.pairingTopic,
        },
      } as unknown as Record<string, SessionTypes.Struct>);
      const disconnectSpy = jest
        .spyOn(web3Wallet, 'disconnectSession')
        .mockResolvedValue(undefined);

      await manager.onSessionProposal(proposal);

      expect(revoke).toHaveBeenCalledWith(
        expect.stringMatching(/\.unverified\.invalid$/),
      );
      expect(disconnectSpy).toHaveBeenCalledWith({
        topic: 'saved-topic',
        reason: expect.any(Object),
      });
      hasPermissions.mockReset();
    });

    it('keys permissions for verified proposals by the verified hostname', async () => {
      mockApproveSession.mockResolvedValueOnce({
        topic: 'new-topic',
        pairingTopic: 'abcdef0123456789',
      } as unknown as SessionTypes.Struct);
      await manager.onSessionProposal(
        buildProposal({
          origin: 'https://app.uniswap.org',
          validation: 'VALID',
        }),
      );

      expect(
        Engine.context.PermissionController.requestPermissions,
      ).toHaveBeenCalledWith({ origin: 'app.uniswap.org' }, expect.any(Object));
      expect(WalletConnect2Session).toHaveBeenLastCalledWith(
        expect.objectContaining({ permissionOrigin: 'app.uniswap.org' }),
      );
    });
  });

  describe('WC2Manager WalletConnect permission origin persistence', () => {
    it('records the permission origin of an approved unverified session', async () => {
      const setItemSpy = jest.spyOn(StorageWrapper, 'setItem');
      mockApproveSession.mockResolvedValueOnce({
        topic: 'new-topic',
        pairingTopic: 'abcdef0123456789',
      } as unknown as SessionTypes.Struct);

      await manager.onSessionProposal({
        id: 1,
        params: {
          id: 1,
          pairingTopic: 'abcdef0123456789',
          proposer: {
            publicKey: 'test-public-key',
            metadata: {
              name: 'Spoofed',
              description: 'Spoofed',
              url: 'https://app.uniswap.org',
              icons: [],
            },
          },
          expiryTimestamp: Date.now() + 300000,
          relays: [{ protocol: 'irn' }],
          requiredNamespaces: {},
          optionalNamespaces: {},
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://verify.walletconnect.com',
            validation: 'UNKNOWN' as const,
            origin: 'https://app.uniswap.org',
          },
        },
      } as unknown as WalletKitTypes.SessionProposal);

      expect(setItemSpy).toHaveBeenCalledWith(
        AppConstants.WALLET_CONNECT.PERMISSION_ORIGINS,
        JSON.stringify({
          'new-topic': 'wc-abcdef0123456789.unverified.invalid',
        }),
      );
    });

    it('ends an unverified session whose permission origin cannot be recorded', async () => {
      // Earlier proposals on this pairing would otherwise share the grant.
      (manager as unknown as { sessions: Record<string, unknown> }).sessions =
        {};
      const web3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      const disconnectSpy = jest
        .spyOn(web3Wallet, 'disconnectSession')
        .mockResolvedValue(undefined);
      jest
        .spyOn(StorageWrapper, 'setItem')
        .mockRejectedValueOnce(new Error('storage full'));
      (
        Engine.context.PermissionController.hasPermissions as jest.Mock
      ).mockReturnValueOnce(true);
      (
        Engine.context.PermissionController.revokeAllPermissions as jest.Mock
      ).mockClear();
      mockApproveSession.mockResolvedValueOnce({
        topic: 'unrecorded-topic',
        pairingTopic: 'abcdef0123456789',
      } as unknown as SessionTypes.Struct);

      await manager.onSessionProposal({
        id: 3,
        params: {
          id: 3,
          pairingTopic: 'abcdef0123456789',
          proposer: {
            publicKey: 'test-public-key',
            metadata: {
              name: 'Spoofed',
              description: 'Spoofed',
              url: 'https://app.uniswap.org',
              icons: [],
            },
          },
          expiryTimestamp: Date.now() + 300000,
          relays: [{ protocol: 'irn' }],
          requiredNamespaces: {},
          optionalNamespaces: {},
        },
        verifyContext: {
          verified: {
            verifyUrl: 'https://verify.walletconnect.com',
            validation: 'UNKNOWN' as const,
            origin: 'https://app.uniswap.org',
          },
        },
      } as unknown as WalletKitTypes.SessionProposal);

      expect(disconnectSpy).toHaveBeenCalledWith({
        topic: 'unrecorded-topic',
        reason: expect.any(Object),
      });
      expect(
        Engine.context.PermissionController.revokeAllPermissions,
      ).toHaveBeenCalledWith('wc-abcdef0123456789.unverified.invalid');
      expect(
        (manager as unknown as { sessions: Record<string, unknown> }).sessions[
          'unrecorded-topic'
        ],
      ).toBeUndefined();
    });

    it('keeps every entry when permission origins are written concurrently', async () => {
      let stored: string | undefined;
      (StorageWrapper.getItem as jest.Mock).mockImplementation(
        async () => stored,
      );
      (StorageWrapper.setItem as jest.Mock).mockImplementation(
        async (_key: string, value: string) => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          stored = value;
        },
      );
      const setStored = (
        WC2Manager as unknown as {
          setStoredPermissionOrigin: (t: string, o?: string) => Promise<void>;
        }
      ).setStoredPermissionOrigin;

      await Promise.all([
        setStored('topic-a', 'wc-a.unverified.invalid'),
        setStored('topic-b', 'wc-b.unverified.invalid'),
      ]);

      expect(JSON.parse(stored as string)).toEqual({
        'topic-a': 'wc-a.unverified.invalid',
        'topic-b': 'wc-b.unverified.invalid',
      });
      (StorageWrapper.getItem as jest.Mock).mockReset();
      (StorageWrapper.setItem as jest.Mock).mockReset();
    });

    it('rebuilds unreadable permission origins from the live sessions on write', async () => {
      let stored: string | undefined = '{not json';
      (StorageWrapper.getItem as jest.Mock).mockImplementation(
        async () => stored,
      );
      (StorageWrapper.setItem as jest.Mock).mockImplementation(
        async (_key: string, value: string) => {
          stored = value;
        },
      );
      const statics = WC2Manager as unknown as {
        instance?: WC2Manager;
        setStoredPermissionOrigin: (t: string, o?: string) => Promise<void>;
      };
      const previousInstance = statics.instance;
      statics.instance = manager;
      (manager as unknown as { sessions: Record<string, unknown> }).sessions = {
        'live-topic': { getPermissionOrigin: () => 'wc-live.unverified.invalid' },
      };

      await statics.setStoredPermissionOrigin(
        'new-topic',
        'wc-new.unverified.invalid',
      );

      expect(JSON.parse(stored as string)).toEqual({
        'live-topic': 'wc-live.unverified.invalid',
        'new-topic': 'wc-new.unverified.invalid',
      });

      stored = '{not json';
      await statics.setStoredPermissionOrigin('gone-topic');
      expect(JSON.parse(stored as string)).toEqual({
        'live-topic': 'wc-live.unverified.invalid',
      });
      statics.instance = previousInstance;
      (StorageWrapper.getItem as jest.Mock).mockReset();
      (StorageWrapper.setItem as jest.Mock).mockReset();
    });

    it('restores active sessions with their recorded permission origin', async () => {
      (WalletConnect2Session as unknown as jest.Mock).mockClear();
      const web3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;

      new (WC2Manager as unknown as new (
        ...args: unknown[]
      ) => WC2Manager)(web3Wallet, {}, mockNavigation, {}, {
        'test-topic': 'wc-testpairing.unverified.invalid',
      });

      // Restored sessions must be registered synchronously so startup
      // requests are not rejected before restoration completes.

      expect(WalletConnect2Session).toHaveBeenCalledWith(
        expect.objectContaining({
          permissionOrigin: 'wc-testpairing.unverified.invalid',
        }),
      );
      expect(WalletConnect2Session).not.toHaveBeenCalledWith(
        expect.objectContaining({ permissionOrigin: 'example.com' }),
      );
    });

    it('restores sessions under the synthetic origin when the records are unreadable', () => {
      (WalletConnect2Session as unknown as jest.Mock).mockClear();
      const web3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;

      new (WC2Manager as unknown as new (
        ...args: unknown[]
      ) => WC2Manager)(web3Wallet, {}, mockNavigation, {}, null);

      expect(WalletConnect2Session).toHaveBeenCalledWith(
        expect.objectContaining({
          permissionOrigin: 'wc-testpairing.unverified.invalid',
        }),
      );
    });
  });

  describe('WC2Manager removePendings', () => {
    let mockWeb3Wallet: IWalletKit;
    let consoleSpy: jest.SpyInstance;
    const mockPendingProposalData = {
      expiryTimestamp: 10000000,
      relays: [
        {
          protocol: 'irn',
        },
      ],
      proposer: {
        publicKey: 'test-public-key',
        metadata: {
          name: 'Test App',
          description: 'Test App',
          url: 'https://example.com',
          icons: ['https://example.com/icon.png'],
        },
      },
      requiredNamespaces: {
        eip155: {
          methods: ['eth_sendTransaction'],
          events: ['chainChanged'],
          accounts: ['eip155:1:0x1234567890abcdef1234567890abcdef12345678'],
        },
      },
      optionalNamespaces: {
        eip155: {
          methods: ['eth_sendTransaction'],
          events: ['chainChanged'],
          accounts: ['eip155:1:0x1234567890abcdef1234567890abcdef12345678'],
        },
      },
      pairingTopic: 'test-pairing',
    };

    beforeEach(() => {
      mockWeb3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
    });

    afterEach(() => {
      consoleSpy.mockRestore();
    });

    it('removes all pending session proposals', async () => {
      const mockPendingProposals = {
        '1': {
          id: 1,
          ...mockPendingProposalData,
        },
        '2': {
          id: 2,
          ...mockPendingProposalData,
        },
      };

      // Mock getPendingSessionProposals to return our test data
      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionProposals')
        .mockReturnValue(mockPendingProposals);

      const rejectSessionSpy = jest
        .spyOn(mockWeb3Wallet, 'rejectSession')
        .mockResolvedValue(undefined);

      rejectSessionSpy.mockClear();

      await manager.removePendings();

      expect(rejectSessionSpy).toHaveBeenCalledTimes(2);
      expect(rejectSessionSpy).toHaveBeenCalledWith({
        id: 1,
        reason: { code: 1, message: ERROR_MESSAGES.AUTO_REMOVE },
      });
      expect(rejectSessionSpy).toHaveBeenCalledWith({
        id: 2,
        reason: { code: 1, message: ERROR_MESSAGES.AUTO_REMOVE },
      });
    });

    it('logs errors to console when removing pending session proposals fails', async () => {
      const mockPendingProposals = {
        '1': { id: 1, ...mockPendingProposalData },
      };

      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionProposals')
        .mockReturnValue(mockPendingProposals);

      jest
        .spyOn(mockWeb3Wallet, 'rejectSession')
        .mockRejectedValue(new Error('Test error'));

      await manager.removePendings();

      expect(consoleSpy).toHaveBeenCalledWith(
        "Can't remove pending session 1",
        expect.any(Error),
      );
    });

    it('removes all pending session requests', async () => {
      const mockPendingRequests = [
        {
          id: 1,
          topic: 'topic1',
          params: {
            request: { method: 'eth_sendTransaction', params: [] },
            chainId: '0x1',
          },
          verifyContext: {
            verified: {
              verifyUrl: 'https://example.com',
              validation: 'VALID' as const,
              origin: 'https://example.com',
            },
          },
        },
        {
          id: 2,
          topic: 'topic2',
          params: {
            request: { method: 'eth_sendTransaction', params: [] },
            chainId: '0x1',
          },
          verifyContext: {
            verified: {
              verifyUrl: 'https://example.com',
              validation: 'VALID' as const,
              origin: 'https://example.com',
            },
          },
        },
      ];

      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionRequests')
        .mockReturnValue(mockPendingRequests);

      const respondSessionRequestSpy = jest
        .spyOn(mockWeb3Wallet, 'respondSessionRequest')
        .mockResolvedValue(undefined);

      respondSessionRequestSpy.mockClear();

      await manager.removePendings();

      expect(respondSessionRequestSpy).toHaveBeenCalledTimes(2);
      expect(respondSessionRequestSpy).toHaveBeenCalledWith({
        topic: 'topic1',
        response: {
          id: 1,
          jsonrpc: '2.0',
          error: { code: 1, message: ERROR_MESSAGES.INVALID_ID },
        },
      });
      expect(respondSessionRequestSpy).toHaveBeenCalledWith({
        topic: 'topic2',
        response: {
          id: 2,
          jsonrpc: '2.0',
          error: { code: 1, message: ERROR_MESSAGES.INVALID_ID },
        },
      });
    });

    it('logs error to console when removing pending session requests fails', async () => {
      const mockPendingRequests = [
        {
          id: 1,
          topic: 'topic1',
          params: {
            request: { method: 'eth_sendTransaction', params: [] },
            chainId: '0x1',
          },
          verifyContext: {
            verified: {
              verifyUrl: 'https://example.com',
              validation: 'VALID' as const,
              origin: 'https://example.com',
            },
          },
        },
      ];

      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionRequests')
        .mockReturnValue(mockPendingRequests);

      jest
        .spyOn(mockWeb3Wallet, 'respondSessionRequest')
        .mockRejectedValue(new Error('Test error'));

      await manager.removePendings();

      expect(consoleSpy).toHaveBeenCalledWith(
        "Can't remove request 1",
        expect.any(Error),
      );
    });

    it('does not process empty pending proposals and requests', async () => {
      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionProposals')
        .mockReturnValue({});
      jest
        .spyOn(mockWeb3Wallet, 'getPendingSessionRequests')
        .mockReturnValue([]);

      const rejectSessionSpy = jest.spyOn(mockWeb3Wallet, 'rejectSession');
      const respondSessionRequestSpy = jest.spyOn(
        mockWeb3Wallet,
        'respondSessionRequest',
      );

      rejectSessionSpy.mockClear();
      respondSessionRequestSpy.mockClear();

      await manager.removePendings();

      expect(rejectSessionSpy).not.toHaveBeenCalled();
      expect(respondSessionRequestSpy).not.toHaveBeenCalled();
    });
  });

  describe('WC2Manager session delete handling', () => {
    let mockWeb3Wallet: IWalletKit;
    let storageSetItemSpy: jest.SpyInstance;
    let sessionDeleteCallback: jest.Mock;

    beforeEach(() => {
      mockWeb3Wallet = (manager as unknown as { web3Wallet: IWalletKit })
        .web3Wallet;
      storageSetItemSpy = jest.spyOn(StorageWrapper, 'setItem');
      if (!sessionDeleteCallback) {
        sessionDeleteCallback = (
          mockWeb3Wallet.on as jest.Mock
        ).mock.calls.find(([event]) => event === 'session_delete')?.[1];
        expect(sessionDeleteCallback).toBeDefined();
      }
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('processes delete event for deeplink session', async () => {
      (mockWeb3Wallet.getActiveSessions as jest.Mock).mockReturnValue({
        'test-topic': {
          topic: 'test-topic',
          pairingTopic: 'test-topic',
          peer: {
            metadata: {
              url: 'https://example.com',
              name: 'Test App',
              icons: [],
            },
          },
        },
      });

      // Trigger the session delete event
      await sessionDeleteCallback({ topic: 'test-topic' });

      // Verify that deeplinkSessions was updated and stored
      expect(
        (manager as unknown as { deeplinkSessions: Record<string, unknown> })
          .deeplinkSessions['test-pairing'],
      ).toBeUndefined();
      expect(storageSetItemSpy).toHaveBeenCalledWith(
        AppConstants.WALLET_CONNECT.DEEPLINK_SESSIONS,
        JSON.stringify({}),
      );
    });

    it('processes delete event for non-deeplink session', async () => {
      // Set up test data for a non-deeplink session
      (mockWeb3Wallet.getActiveSessions as jest.Mock).mockReturnValue({
        'test-topic': {
          topic: 'test-topic',
          pairingTopic: 'test-pairing',
          peer: {
            metadata: {
              url: 'https://example.com',
              name: 'Test App',
              icons: [],
            },
          },
        },
      });

      // Trigger the session delete event
      await sessionDeleteCallback({ topic: 'test-topic' });

      // Verify that storage was not called (since it's not a deeplink session)
      expect(storageSetItemSpy).not.toHaveBeenCalled();
    });

    it('processes delete event for non-existent session', async () => {
      (mockWeb3Wallet.getActiveSessions as jest.Mock).mockReturnValue({
        'test-topic': {
          topic: 'test-topic',
          pairingTopic: 'test-pairing',
          peer: {
            metadata: {
              url: 'https://example.com',
              name: 'Test App',
              icons: [],
            },
          },
        },
      });
      // Trigger the session delete event with a non-existent topic
      await sessionDeleteCallback({ topic: 'non-existent-topic' });

      // Verify that nothing was called since the session doesn't exist
      expect(storageSetItemSpy).not.toHaveBeenCalled();
    });

    it('deletes session on storage update error', async () => {
      (mockWeb3Wallet.getActiveSessions as jest.Mock).mockReturnValue({
        'test-topic': {
          topic: 'test-topic',
          pairingTopic: 'test-pairing',
          peer: {
            metadata: {
              url: 'https://example.com',
              name: 'Test App',
              icons: [],
            },
          },
        },
      });

      // Mock storage error
      storageSetItemSpy.mockRejectedValueOnce(new Error('Storage error'));

      // Trigger the session delete event
      await sessionDeleteCallback({ topic: 'test-topic' });
    });
  });

  describe('WC2Manager initCore', () => {
    beforeEach(() => {
      // Clear all mocks before each test
      jest.clearAllMocks();
      // Spy on console.warn
      jest.spyOn(console, 'warn').mockImplementation();
    });

    afterEach(() => {
      // Restore console.warn after each test
      jest.restoreAllMocks();
    });

    it('throws error when projectId is undefined', async () => {
      // eslint-disable-next-line dot-notation
      await expect(WC2Manager['initCore'](undefined)).rejects.toThrow(
        'WC2::init Init Missing projectId',
      );
    });

    it('throws error when projectId is empty string', async () => {
      // eslint-disable-next-line dot-notation
      await expect(WC2Manager['initCore']('')).rejects.toThrow(
        'WC2::init Init Missing projectId',
      );
    });

    it('throws error when Core initialization fails', async () => {
      // Override the mock for this specific test
      (Core as unknown as jest.Mock).mockImplementationOnce(() => {
        throw new Error('Core initialization failed');
      });

      // eslint-disable-next-line dot-notation
      await expect(WC2Manager['initCore']('valid-project-id')).rejects.toThrow(
        'Core initialization failed',
      );

      // Verify that the error was logged
      expect(console.warn).toHaveBeenCalledWith(
        'WC2::init Init failed due to Error: Core initialization failed',
      );
    });

    it('successfully initializes Core with valid projectId', async () => {
      // eslint-disable-next-line dot-notation
      const result = await WC2Manager['initCore']('valid-project-id');

      expect(Core).toHaveBeenCalledWith({
        projectId: 'valid-project-id',
        logger: 'fatal',
      });
      expect(result).toBeDefined();
    });
  });
});
