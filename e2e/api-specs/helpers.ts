import TestHelpers from '../helpers';
import { v4 as uuid } from 'uuid';

export interface QueueTask {
  name: string;
  task: () => Promise<unknown>;
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}

type ScriptDriver = Pick<Detox.WebElement, 'runScript'>;

// The scripts below are serialized and run inside the dapp webview, where
// the injected provider and the polled results live on `window`.
// eslint-disable-next-line @typescript-eslint/no-shadow
declare const window: Record<string, unknown> & {
  ethereum: {
    request: (args: { method: string; params: unknown }) => Promise<unknown>;
  };
};

export const taskQueue: QueueTask[] = [];
let isProcessing = false;

export const processQueue = async (): Promise<void> => {
  if (isProcessing || taskQueue.length === 0) return;

  isProcessing = true;
  const { task, resolve, reject } = taskQueue.shift() as QueueTask;
  try {
    const result = await task();
    resolve(result);
  } catch (error) {
    reject(error);
  } finally {
    isProcessing = false;
    await processQueue();
  }
};

export const addToQueue = ({
  task,
  resolve,
  reject,
  name,
}: QueueTask): Promise<void> => {
  taskQueue.push({ task, resolve, reject, name });
  return processQueue();
};

const pollResult = async (
  webElement: ScriptDriver,
  generatedKey: string,
): Promise<unknown> => {
  let result: unknown;
  // eslint-disable-next-line no-loop-func
  await new Promise((resolve, reject) => {
    addToQueue({
      name: 'pollResult',
      task: async () => {
        await TestHelpers.delay(500);
        const text = await webElement.runScript(
          (_el: unknown, g: string) => window[g],
          [generatedKey],
        );
        if (typeof text === 'string') {
          result = JSON.parse(text);
        } else {
          result = text;
        }
        if (result !== undefined) {
          await webElement.runScript(
            (_el: unknown, g: string) => {
              delete window[g];
            },
            [generatedKey],
          );
        }
        return result;
      },
      resolve,
      reject,
    });
  });
  if (result !== undefined) {
    return result;
  }
  return pollResult(webElement, generatedKey);
};

export const createDriverTransport =
  (webElement: ScriptDriver) =>
  (_: string, method: string, params: unknown): Promise<unknown> => {
    const generatedKey = uuid();
    return new Promise((resolve, reject) => {
      const execute = async () => {
        await addToQueue({
          name: 'transport',
          task: async () => {
            await webElement.runScript(
              (_el: unknown, m: string, p: unknown, g: string) => {
                window.ethereum
                  .request({ method: m, params: p })

                  .then((res) => {
                    window[g] = JSON.stringify({
                      result: res,
                    });
                  })
                  .catch(
                    (err: { code: number; message: string; data: unknown }) => {
                      window[g] = JSON.stringify({
                        error: {
                          code: err.code,
                          message: err.message,
                          data: err.data,
                        },
                      });
                    },
                  );
              },
              [method, params, generatedKey],
            );
          },
          resolve,
          reject,
        });
      };
      return execute();
    }).then(async () => {
      const result = await pollResult(webElement, generatedKey);
      return result;
    });
  };
