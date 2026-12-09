import wasm from '@blockaid/ppom_release/ppom_bg.wasm';
import invoke from 'react-native-webview-invoke/browser';
import asyncInvoke, { type AsyncMessager } from './invoke-lib';
import ppomInit, { PPOM } from './ppom';
// eslint-disable-next-line import/no-nodejs-modules
import { Buffer } from 'buffer';

type PPOMFile<Data> = [key: string, data: Data];

// PPOM from @blockaid/ppom_release has no test(); the handler is kept as-is.
type PPOMWithTest = PPOM & { test: (...args: unknown[]) => Promise<unknown> };

(async () => {
  asyncInvoke(invoke);
  // eslint-disable-next-line no-console
  console.log = invoke.bind('console.log');
  console.error = invoke.bind('console.error');
  console.warn = invoke.bind('console.warn');

  function base64ToUint8Array(b64: string): Uint8Array {
    return Buffer.from(b64, 'base64');
  }

  function convertBase64ToFiles(
    base64Array: PPOMFile<string>[],
  ): PPOMFile<Uint8Array>[] {
    return base64Array.map(([key, base64]) => [
      key,
      base64ToUint8Array(base64),
    ]);
  }

  let ppom: PPOM | undefined;

  invoke.defineAsync('ppomInit', async () => {
    await ppomInit(base64ToUint8Array(wasm));
  });

  invoke.defineAsync(
    'PPOM.new',
    async (files: PPOMFile<string>[] | PPOMFile<Uint8Array>[]) => {
      const jsonRpc = (invoke as AsyncMessager).bindAsync('PPOM.jsonRpc');
      files = convertBase64ToFiles(files as PPOMFile<string>[]);
      ppom = await PPOM.new(
        (method: string, params: unknown) => jsonRpc(method, params),
        files,
      );
    },
  );

  invoke.define('PPOM.free', (...args: []) => {
    (ppom as PPOM).free(...args);
    ppom = undefined;
  });

  invoke.defineAsync(
    'PPOM.test',
    async (...args: unknown[]) => await (ppom as PPOMWithTest).test(...args),
  );

  invoke.defineAsync(
    'PPOM.validateJsonRpc',
    async (...args: [request: unknown]) =>
      await (ppom as PPOM).validateJsonRpc(...args),
  );

  await invoke.bind('finishedLoading')();
})();
