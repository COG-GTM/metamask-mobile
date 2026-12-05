### Architecture

This page describes how the app on `main` is put together today. The diagram is rendered from [`docs/diagrams/architecture.dot`](../diagrams/architecture.dot) (Graphviz); edit that file and run `docs/diagrams/render.sh` to regenerate [`architecture.png`](../diagrams/architecture.png) and [`architecture.svg`](../diagrams/architecture.svg).

![MetaMask Mobile architecture](../diagrams/architecture.png)

> The older `architecture.svg` in the repository root is a 2020 draw.io diagram (GABA controllers, InstaPay, a single JSON-RPC engine). It no longer matches the code; use the diagram above.

#### Language

`app/` is TypeScript. The remaining JavaScript there was migrated in phases ([#2419](https://github.com/COG-GTM/metamask-mobile/pull/2419) to [#2469](https://github.com/COG-GTM/metamask-mobile/pull/2469)); the only `.js` files left under `app/` are the Blockaid version stamp `app/lib/ppom/blockaid-version.js`, the Jest transformer `app/util/test/assetFileTransformer.js` and two generated, gitignored bundles: `app/lib/ppom/ppom.html.js` (from `ppom/`) and `app/core/InpageBridgeWeb3.js` (from `scripts/inpage-bridge`, written by `scripts/build-inpage-bridge.sh`). Type declarations for untyped third-party modules are in `app/declarations`. The `javascript-additions` fitness function (`.github/scripts/fitness-functions`) is written to reject new `.js` or `.jsx` files under `app/`, but the `fitness-functions` workflow only diffs `.github/scripts`, so in CI it does not see `app/` changes today.

#### Layers

| Layer | Where | What it does |
| --- | --- | --- |
| UI | `app/components` (`Nav`, `Views`, `UI`), `app/component-library`, `app/selectors` | React Native screens. `Views/Root` mounts the Redux `Provider`, the hidden `SnapsExecutionWebView`, `NavigationProvider` and `ControllersGate`; `Nav/App` holds the onboarding/login stack and `Nav/Main` the tab navigator (Wallet, Browser, Actions, Activity, Settings). |
| State | `app/store`, `app/reducers`, `app/actions` | Redux Toolkit store with `redux-saga` and `redux-thunk`. `redux-persist` (with `app/store/migrations`) rehydrates state from `FilesystemStorage` (falling back to legacy `AsyncStorage` whenever a filesystem read fails or is empty); `storage-wrapper.ts` wraps MMKV. Controller state is mirrored into `engine.backgroundState`. |
| Startup | `app/store/sagas`, `app/core/EngineService` | The `startAppServices` saga waits for both persisted state (`ON_PERSISTED_DATA_LOADED`) and navigation readiness (`ON_NAVIGATION_READY`), then calls `EngineService.start()`, which runs `Engine.init(backgroundState)` and subscribes to the state-change events listed in `BACKGROUND_STATE_CHANGE_EVENT_NAMES` (a controller missing from that list does not update Redux) to dispatch `UPDATE_BG_STATE`; the engine reducer then copies that controller's state from the `Engine.state` getter, so a controller must also be exposed there. If init fails, the app routes to vault recovery. |
| Engine | `app/core/Engine` | Singleton that builds every controller around one `ExtendedControllerMessenger` and combines their state with a `ComposableController`. Newer controllers are created through `initModularizedControllers` with an init function in `Engine/controllers` and a restricted messenger in `Engine/messengers` (see [`app/core/Engine/README.md`](../../app/core/Engine/README.md)). UI code reaches controllers through `Engine.context`. |
| dApp connections | `app/core/BackgroundBridge`, `app/core/RPCMethods`, `app/core/Permissions` | One `BackgroundBridge` per connection. Each builds a `JsonRpcEngine` whose middleware runs in this order: origin, selected-network, logger, filter and subscription, unsupported-method, EIP-1193 and `eth_accounts`, Sentry tracing, `PermissionController`, Snaps methods, `RPCMethodMiddleware`, sanitization. `RPCMethodMiddleware` handles wallet methods itself by calling controllers (for example `eth_sendTransaction` goes to `TransactionController.addTransaction`); only methods it passes on go through sanitization to the network provider. The Snaps RPC middleware is enabled for the in-app browser only, not for WalletConnect or SDK connections. |
| Entry points | `app/components/Views/BrowserTab`, `app/core/SDKConnect`, `app/core/WalletConnect`, `app/core/DeeplinkManager` | In-app browser tabs (WebView with the provider injected by `EntryScriptWeb3`, built from `scripts/inpage-bridge`), MetaMask SDK connections (opened by deeplink or the Android service; a `Connection` then receives relay messages over a WebSocket transport), WalletConnect v2 sessions (pairing links arrive through `DeeplinkManager`; the permission check (`checkWCPermissions`) rejects unknown chains, blocks unpermitted chains except for `wallet_switchEthereumChain`, and switches networks when needed; `wallet_switchEthereumChain` then updates the session and emits `chainChanged`, `eth_sendTransaction` is handled in the session, and other requests go through the session's `BackgroundBridge`), and Branch/universal deeplinks. |
| Snaps | `app/core/Snaps`, `app/lib/snaps`, `Engine/controllers/snaps` | `SnapController`, `ExecutionService` (`WebViewExecutionService`), `CronjobController`, `SnapInterfaceController` and `SnapsRegistry` (build-time flags `preinstalled-snaps`, `external-snaps`). Snaps run inside the hidden `SnapsExecutionWebView`; keyring snaps power non-EVM accounts through `SnapKeyring` and the multichain controllers, behind the `keyring-snaps` build flag (on in beta and flask builds, not the default main build). |
| Transaction security | `app/lib/ppom`, `ppom/` | `app/lib/ppom/ppom-util.ts` validates requests. When the security alerts API is enabled it asks Blockaid's security alerts API first and uses `PPOMController` (`@metamask/ppom-validator`, local PPOM running in the hidden `PPOMView` WebView) only if that call fails; otherwise it uses `PPOMController` directly. `ppom/` is a separate webpack project that bundles the PPOM WASM into `app/lib/ppom/ppom.html.js`; `yarn setup` builds it. |
| Keys and secrets | `app/core/Vault.ts`, `app/core/Encryptor`, `app/core/SecureKeychain.ts`, `app/core/Authentication` | `KeyringController` stores the encrypted vault; when the user turns on biometrics, device passcode or "remember me", the password is also saved, encrypted, in the device keychain via `react-native-keychain` (called with no type, `SecureKeychain` clears it). Ledger and QR (Keystone) hardware keyrings are supported. |

#### Controllers

| Group | Controllers |
| --- | --- |
| Accounts and keys | `KeyringController`, `AccountsController`, `AccountTrackerController`, `SnapKeyring`, Ledger / QR keyrings |
| Networks | `NetworkController`, `SelectedNetworkController`, `MultichainNetworkController` |
| Transactions and signing | `TransactionController`, `SmartTransactionsController`, `GasFeeController`, `SignatureController`, `ApprovalController` |
| Assets | `TokensController`, `TokenListController`, `TokenDetectionController`, `TokenBalancesController`, `TokenRatesController`, `NftController`, `NftDetectionController`, `CurrencyRateController`, multichain assets / balances / rates / transactions controllers |
| Permissions | `PermissionController`, `SubjectMetadataController` |
| Security | `PPOMController`, `PhishingController` |
| Other features | `SwapsController`, `BridgeController`, `BridgeStatusController`, `EarnController`, `AuthenticationController` and `UserStorageController` (profile sync), `NotificationServicesController`, `NotificationServicesPushController`, `RemoteFeatureFlagController`, `AddressBookController`, `PreferencesController`, `LoggingController` |

#### Other top-level directories

| Path | Purpose |
| --- | --- |
| `android/`, `ios/` | Native projects; `scripts/build.sh` drives native builds and Metro. |
| `ppom/` | Blockaid PPOM WebView bundle (see above). |
| `e2e/` | Detox end-to-end tests (`e2e/specs`), fixtures and page objects. |
| `wdio/` | Appium + WebdriverIO + Cucumber tests for app launch times and upgrades (`wdio.conf.js`, `wdio/config`). |
| `locales/` | i18n strings. |
| `scripts/` | Setup (`setup.mjs`), build, release and CI helpers. |
| `.github/scripts/` | GitHub Actions helpers and fitness functions (for example, no new JavaScript files under `app/`). |
| `bitrise.yml` | Bitrise CI pipelines for builds and E2E runs. |
