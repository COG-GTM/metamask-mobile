// readable-stream@2 ships no type declarations; it mirrors Node's `stream` API.
declare module 'readable-stream' {
  export { Duplex } from 'stream';
}

declare module 'pump' {
  import type { Stream } from 'stream';

  type PumpCallback = (error?: Error) => void;

  function pump(...streams: (Stream | PumpCallback)[]): Stream;
  export = pump;
}

interface Window {
  ReactNativeWebView: {
    postMessage(message: string): void;
  };
  ethereum: import('@metamask/providers').MetaMaskInpageProvider;
  _metamaskSetupProvider?: () => void;
}
