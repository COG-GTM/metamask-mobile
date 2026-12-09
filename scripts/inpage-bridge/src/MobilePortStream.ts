import { Duplex } from 'readable-stream';

interface Port {
  name: string;
}

interface InpageMessage {
  target?: string;
  data?: {
    data?: {
      toNative?: boolean;
    };
    toNative?: boolean;
  };
}

type BufferJSON = ReturnType<Buffer['toJSON']> & { _isBuffer?: boolean };

/**
 * Creates a stream that's both readable and writable.
 * The stream supports arbitrary objects.
 */
export default class MobilePortStream extends Duplex {
  _name: string;
  _targetWindow: Window;
  _port: Port;
  _origin: string;

  /**
   * @param port Remote Port object
   */
  constructor(port: Port) {
    super({
      objectMode: true,
    });
    this._name = port.name;
    this._targetWindow = window;
    this._port = port;
    this._origin = location.origin;
    window.addEventListener('message', this._onMessage.bind(this), false);
  }

  /**
   * Callback triggered when a message is received from
   * the remote Port associated with this Stream.
   *
   * @param event - Payload from the onMessage listener of Port
   */
  _onMessage(event: MessageEvent): void {
    const msg = event.data;

    // validate message
    if (this._origin !== '*' && event.origin !== this._origin) {
      return;
    }
    if (!msg || typeof msg !== 'object') {
      return;
    }
    if (!msg.data || typeof msg.data !== 'object') {
      return;
    }
    if (msg.target && msg.target !== this._name) {
      return;
    }
    // Filter outgoing messages
    if (msg.data.data && msg.data.data.toNative) {
      return;
    }

    if (Buffer.isBuffer(msg)) {
      delete (msg as Buffer & { _isBuffer?: boolean })._isBuffer;
      const data = Buffer.from(msg);
      this.push(data);
    } else {
      this.push(msg);
    }
  }

  /**
   * Callback triggered when the remote Port
   * associated with this Stream disconnects.
   */
  _onDisconnect(): void {
    this.destroy();
  }

  /**
   * Explicitly sets read operations to a no-op
   */
  _read(): undefined {
    return undefined;
  }

  /**
   * Called internally when data should be written to
   * this writable stream.
   *
   * @param msg Arbitrary object to write
   * @param _encoding Encoding to use when writing payload
   * @param cb Called when writing is complete or an error occurs
   */
  _write(
    msg: InpageMessage | Buffer,
    _encoding: BufferEncoding,
    cb: (error?: Error | null) => void,
  ): void {
    try {
      if (Buffer.isBuffer(msg)) {
        const data: BufferJSON = msg.toJSON();
        data._isBuffer = true;
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ ...data, origin: window.location.href }),
        );
      } else {
        if (msg.data) {
          msg.data.toNative = true;
        }
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ ...msg, origin: window.location.href }),
        );
      }
    } catch (err) {
      return cb(new Error('MobilePortStream - disconnected'));
    }
    return cb();
  }
}
