import { renderHook, act } from '@testing-library/react-hooks';
import { useSelector } from 'react-redux';
import useIsOriginalNativeTokenSymbol, {
  resetSafeChainsListCache,
} from './useIsOriginalNativeTokenSymbol';
import { backgroundState } from '../../../../app/util/test/initial-root-state';
import axios from 'axios';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: jest.fn(),
}));

describe('useIsOriginalNativeTokenSymbol', () => {
  beforeEach(() => {
    resetSafeChainsListCache();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  // TODO: Replace "any" with type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mockSelectorState = (state: any) => {
    (useSelector as jest.MockedFn<typeof useSelector>).mockImplementation(
      (selector) => selector(state),
    );
  };
  it('should return the correct value when the native symbol matches the ticker', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });

    // Mock the safeChainsList response
    const safeChainsList = [
      {
        chainId: 1,
        nativeCurrency: {
          symbol: 'ETH',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('0x1', 'ETH', 'mainnet'),
      );
    });

    // Expect the hook to return true when the native symbol matches the ticker
    expect(result?.result.current).toBe(true);
    expect(spyFetch).not.toHaveBeenCalled();
  });

  it('should return the correct value when the native symbol does not match the ticker', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });
    // Mock the safeChainsList response with a different native symbol
    const safeChainsList = [
      {
        chainId: 1,
        nativeCurrency: {
          symbol: 'BTC',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
      );
    });

    // Expect the hook to return false when the native symbol does not match the ticker
    expect(result.result.current).toBe(false);
    expect(spyFetch).toHaveBeenCalled();
  });

  it('should return false if fetch chain list throw an error', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });

    // Mock the fetchWithCache function to throw an error
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() => {
      throw new Error('error');
    });

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
      );
    });

    // Expect the hook to return false when the native symbol does not match the ticker
    expect(result.result.current).toBe(false);
    expect(spyFetch).toHaveBeenCalled();
  });

  it('should return the correct value when the chainId is in the CURRENCY_SYMBOL_BY_CHAIN_ID', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });

    // Mock the safeChainsList response with a different native symbol
    const safeChainsList = [
      {
        chainId: 1,
        nativeCurrency: {
          symbol: 'BTC',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('0x5', 'GoerliETH', 'goerli'),
      );
    });
    // expect this to pass because the chainId is in the CURRENCY_SYMBOL_BY_CHAIN_ID
    expect(result.result.current).toBe(true);
    // expect that the chainlist API was not called
    expect(spyFetch).not.toHaveBeenCalled();
  });

  it('should return the correct value when the chainId is not in the CURRENCY_SYMBOL_BY_CHAIN_ID', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });

    // Mock the safeChainsList response
    const safeChainsList = [
      {
        chainId: 314,
        nativeCurrency: {
          symbol: 'FIL',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
      );
    });

    // Expect the hook to return true when the native symbol matches the ticker
    expect(result.result.current).toBe(true);
    // Expect the chainslist API to have been called
    expect(spyFetch).toHaveBeenCalled();
  });

  it('should return true if chain safe validation is disabled', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: false,
          },
        },
      },
    });

    // Mock the safeChainsList response with a different native symbol
    const safeChainsList = [
      {
        chainId: 1,
        nativeCurrency: {
          symbol: 'ETH',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('5', 'ETH', 'goerli'),
      );
    });

    expect(result.result.current).toBe(true);
    expect(spyFetch).not.toHaveBeenCalled();
  });

  it('should return the correct value for LineaGoerli testnet', async () => {
    mockSelectorState({
      engine: {
        backgroundState: {
          ...backgroundState,
          PreferencesController: {
            useSafeChainsListValidation: true,
          },
        },
      },
    });

    // Mock the safeChainsList response with a different native symbol
    const safeChainsList = [
      {
        chainId: 1,
        nativeCurrency: {
          symbol: 'BTC',
        },
      },
    ];

    // Mock the fetchWithCache function to return the safeChainsList
    const spyFetch = jest.spyOn(axios, 'get').mockImplementation(() =>
      Promise.resolve({
        data: safeChainsList,
      }),
    );

    // TODO: Replace "any" with type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any;

    await act(async () => {
      result = renderHook(() =>
        useIsOriginalNativeTokenSymbol('0xe704', 'LineaETH', 'linea'),
      );
    });
    // expect this to pass because the chainId is in the CURRENCY_SYMBOL_BY_CHAIN_ID
    expect(result.result.current).toBe(true);
    // expect that the chainlist API was not called
    expect(spyFetch).not.toHaveBeenCalled();
  });

  describe('shared chains list request', () => {
    const flushPromises = () =>
      new Promise<void>((resolve) => setTimeout(resolve, 0));

    const enableSafeChainsValidation = () =>
      mockSelectorState({
        engine: {
          backgroundState: {
            ...backgroundState,
            PreferencesController: {
              useSafeChainsListValidation: true,
            },
          },
        },
      });

    const filChainsList = [
      { chainId: 314, nativeCurrency: { symbol: 'FIL' } },
      { chainId: 314, nativeCurrency: { symbol: 'NOT_FIRST' } },
    ];

    it('fetches chains.json once for many concurrently mounted rows', async () => {
      enableSafeChainsValidation();
      const spyFetch = jest
        .spyOn(axios, 'get')
        .mockImplementation(() => Promise.resolve({ data: filChainsList }));

      const rows = Array.from({ length: 20 }, () =>
        renderHook(() =>
          useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
        ),
      );
      await act(flushPromises);

      rows.forEach(({ result }) => expect(result.current).toBe(true));
      expect(spyFetch).toHaveBeenCalledTimes(1);
    });

    it('does not refetch after its own result changes or on later mounts', async () => {
      enableSafeChainsValidation();
      const spyFetch = jest
        .spyOn(axios, 'get')
        .mockImplementation(() => Promise.resolve({ data: filChainsList }));

      const first = renderHook(() =>
        useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
      );
      await act(flushPromises);
      expect(first.result.current).toBe(true);

      const second = renderHook(() =>
        useIsOriginalNativeTokenSymbol('314', 'fil', 'mainnet'),
      );
      await act(flushPromises);
      expect(second.result.current).toBe(true);
      expect(spyFetch).toHaveBeenCalledTimes(1);
    });

    it('uses the first matching chain entry like Array.find', async () => {
      enableSafeChainsValidation();
      jest
        .spyOn(axios, 'get')
        .mockImplementation(() => Promise.resolve({ data: filChainsList }));

      // TODO: Replace "any" with type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let result: any;
      await act(async () => {
        result = renderHook(() =>
          useIsOriginalNativeTokenSymbol('314', 'NOT_FIRST', 'mainnet'),
        );
      });
      expect(result.result.current).toBe(false);
    });

    it('does not cache a failed request', async () => {
      enableSafeChainsValidation();
      const spyFetch = jest
        .spyOn(axios, 'get')
        .mockImplementationOnce(() => Promise.reject(new Error('offline')))
        .mockImplementationOnce(() => Promise.resolve({ data: 'not a list' }))
        .mockImplementation(() => Promise.resolve({ data: filChainsList }));

      for (const expected of [false, false, true]) {
        const { result, unmount } = renderHook(() =>
          useIsOriginalNativeTokenSymbol('314', 'FIL', 'mainnet'),
        );
        await act(flushPromises);
        expect(result.current).toBe(expected);
        unmount();
      }
      expect(spyFetch).toHaveBeenCalledTimes(3);
    });

    it('ignores a pending result after the chain changes', async () => {
      enableSafeChainsValidation();
      let resolveFetch: (value: { data: unknown }) => void = () => undefined;
      jest.spyOn(axios, 'get').mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveFetch = resolve;
          }),
      );

      const { result, rerender } = renderHook(
        ({ chainId, ticker }) =>
          useIsOriginalNativeTokenSymbol(chainId, ticker, 'mainnet'),
        { initialProps: { chainId: '314', ticker: 'FIL' } },
      );
      await act(async () => {
        rerender({ chainId: '0x5', ticker: 'BTC' });
      });
      expect(result.current).toBe(false);

      await act(async () => {
        resolveFetch({ data: filChainsList });
      });
      expect(result.current).toBe(false);
    });
  });
});
