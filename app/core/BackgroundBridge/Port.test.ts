// eslint-disable-next-line import/no-nodejs-modules
import vm from 'vm';
import Port from './Port';

const runInjectedScript = (script: string) => {
  const sandbox = { window: { postMessage: jest.fn() } };
  vm.runInNewContext(script, sandbox);
  return sandbox.window;
};

describe('Port', () => {
  it('passes the origin to window.postMessage as a string literal', () => {
    const injectJavaScript = jest.fn();
    const port = new Port({ injectJavaScript }, true);
    const origin = "evil.example');window.pwned=true;('";

    port.postMessage({ name: 'metamask-provider' }, origin);

    const pageWindow = runInjectedScript(injectJavaScript.mock.calls[0][0]);
    expect(pageWindow.postMessage).toHaveBeenCalledTimes(1);
    expect(pageWindow.postMessage).toHaveBeenCalledWith(
      { name: 'metamask-provider' },
      origin,
    );
    expect(pageWindow).not.toHaveProperty('pwned');
  });

  it('keeps backslashes in the origin intact', () => {
    const injectJavaScript = jest.fn();
    const port = new Port({ injectJavaScript }, true);
    const origin = 'evil.example\\';

    port.postMessage({ name: 'metamask-provider' }, origin);

    const pageWindow = runInjectedScript(injectJavaScript.mock.calls[0][0]);
    expect(pageWindow.postMessage).toHaveBeenCalledWith(
      { name: 'metamask-provider' },
      origin,
    );
  });
});
