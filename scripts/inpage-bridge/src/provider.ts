import MobilePortStream from './MobilePortStream';
import ReactNativePostMessageStream from './ReactNativePostMessageStream';

// Loaded with require() so webpack keeps resolving these packages through their
// CommonJS entry points (`import` would pick @metamask/providers' .mjs build).
const {
  initializeProvider,
  shimWeb3,
}: typeof import('@metamask/providers') = require('@metamask/providers');
const ObjectMultiplex: typeof import('@metamask/object-multiplex') = require('@metamask/object-multiplex');
const pump: typeof import('pump') = require('pump');
const { v4: uuid }: typeof import('uuid') = require('uuid');

type ObjectMultiplexStream = InstanceType<typeof ObjectMultiplex>;

const INPAGE = 'metamask-inpage';
const CONTENT_SCRIPT = 'metamask-contentscript';
const PROVIDER = 'metamask-provider';

// Setup stream for content script communication
const metamaskStream = new ReactNativePostMessageStream({
  name: INPAGE,
  target: CONTENT_SCRIPT,
});

const init = (): void => {
  // Initialize provider object (window.ethereum)
  initializeProvider({
    connectionStream: metamaskStream,
    shouldSendMetadata: false,
    providerInfo: {
      uuid: uuid(),
      name: process.env.METAMASK_BUILD_NAME as string,
      icon: process.env.METAMASK_BUILD_ICON as `data:image/svg+xml,${string}`,
      rdns: process.env.METAMASK_BUILD_APP_ID as string,
    },
  });

  // Set content script post-setup function
  Object.defineProperty(window, '_metamaskSetupProvider', {
    value: () => {
      setupProviderStreams();
      delete window._metamaskSetupProvider;
    },
    configurable: true,
    enumerable: false,
    writable: false,
  });
};

// Functions

/**
 * Setup function called from content script after the DOM is ready.
 */
function setupProviderStreams(): void {
  // the transport-specific streams for communication between inpage and background
  const pageStream = new ReactNativePostMessageStream({
    name: CONTENT_SCRIPT,
    target: INPAGE,
  });

  const appStream = new MobilePortStream({
    name: CONTENT_SCRIPT,
  });

  // create and connect channel muxes
  // so we can handle the channels individually
  const pageMux = new ObjectMultiplex();
  pageMux.setMaxListeners(25);
  const appMux = new ObjectMultiplex();
  appMux.setMaxListeners(25);

  pump(pageMux, pageStream, pageMux, (err) =>
    logStreamDisconnectWarning('MetaMask Inpage Multiplex', err),
  );
  pump(appMux, appStream, appMux, (err) => {
    logStreamDisconnectWarning('MetaMask Background Multiplex', err);
    notifyProviderOfStreamFailure();
  });

  // forward communication across inpage-background for these channels only
  forwardTrafficBetweenMuxes(PROVIDER, pageMux, appMux);

  // add web3 shim
  shimWeb3(window.ethereum);
}

/**
 * Set up two-way communication between muxes for a single, named channel.
 *
 * @param channelName - The name of the channel.
 * @param muxA - The first mux.
 * @param muxB - The second mux.
 */
function forwardTrafficBetweenMuxes(
  channelName: string,
  muxA: ObjectMultiplexStream,
  muxB: ObjectMultiplexStream,
): void {
  const channelA = muxA.createStream(channelName);
  const channelB = muxB.createStream(channelName);
  pump(channelA, channelB, channelA, (err) =>
    logStreamDisconnectWarning(
      `MetaMask muxed traffic for channel "${channelName}" failed.`,
      err,
    ),
  );
}

/**
 * Error handler for page to extension stream disconnections
 *
 * @param remoteLabel - Remote stream name
 * @param err - Stream connection error
 */
function logStreamDisconnectWarning(remoteLabel: string, err?: Error): void {
  let warningMsg = `MetamaskContentscript - lost connection to ${remoteLabel}`;
  if (err) {
    warningMsg += `\n${err.stack}`;
  }
  console.warn(warningMsg);
  console.error(err);
}

/**
 * This function must ONLY be called in pump destruction/close callbacks.
 * Notifies the inpage context that streams have failed, via window.postMessage.
 * Relies on @metamask/object-multiplex and post-message-stream implementation details.
 */
function notifyProviderOfStreamFailure(): void {
  window.postMessage(
    {
      target: INPAGE, // the post-message-stream "target"
      data: {
        // this object gets passed to object-multiplex
        name: PROVIDER, // the object-multiplex channel name
        data: {
          jsonrpc: '2.0',
          method: 'METAMASK_STREAM_FAILURE',
        },
      },
    },
    window.location.origin,
  );
}

export default init;
