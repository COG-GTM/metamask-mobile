import type { IMessager } from 'react-native-webview-invoke/factory';

type SerializedError = Record<string, unknown>;

interface TriggerPayload<Args extends unknown[]> {
  id: string;
  args: Args;
}

interface ResolvePayload {
  id: string;
  args: [unknown];
}

interface RejectPayload {
  id: string;
  error: SerializedError;
}

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
}

export interface AsyncMessager extends IMessager {
  defineAsync<Args extends unknown[]>(
    name: string,
    func: (...args: Args) => Promise<unknown>,
  ): void;
  bindAsync(name: string): (...args: unknown[]) => Promise<unknown>;
}

function serializeError(error: Error): SerializedError {
  const serialized: SerializedError = {};
  Object.getOwnPropertyNames(error).forEach((key) => {
    serialized[key] = (error as unknown as SerializedError)[key];
  });
  return serialized;
}

function deserializeError(data: SerializedError): Error {
  const error = new Error(data.message as string);
  Object.getOwnPropertyNames(data).forEach((key) => {
    (error as unknown as SerializedError)[key] = data[key];
  });
  return error;
}

const asyncInvoke: (invoke: IMessager) => asserts invoke is AsyncMessager = (
  invoke,
) => {
  (invoke as AsyncMessager).defineAsync = <Args extends unknown[]>(
    name: string,
    func: (...args: Args) => Promise<unknown>,
  ) => {
    const resolveCallback = invoke.bind(`${name}_resolve`);
    const rejectCallback = invoke.bind(`${name}_reject`);

    invoke.define(`${name}_trigger`, ({ id, args }: TriggerPayload<Args>) => {
      func(...args)
        .then((...args: [unknown]) => resolveCallback({ id, args }))
        .catch((e: Error) => rejectCallback({ id, error: serializeError(e) }));
    });
  };

  (invoke as AsyncMessager).bindAsync = (name: string) => {
    const callbacks: Record<string, PendingCall> = {};
    const trigger = invoke.bind(`${name}_trigger`);

    invoke.define(`${name}_resolve`, ({ id, args }: ResolvePayload) => {
      const { resolve } = callbacks[id];
      delete callbacks[id];
      resolve(...args);
    });

    invoke.define(`${name}_reject`, ({ id, error }: RejectPayload) => {
      const { reject } = callbacks[id];
      delete callbacks[id];
      reject(deserializeError(error));
    });

    return (...args: unknown[]) => {
      const id = Math.random().toString(36).substring(2, 15);
      return new Promise((resolve, reject) => {
        callbacks[id] = { resolve, reject };
        trigger({ id, args }).catch(reject);
      });
    };
  };
};

export default asyncInvoke;
