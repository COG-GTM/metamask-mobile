import React from 'react';
import { shallow } from 'enzyme';
import RemoteImage from './';
import { getFormattedIpfsUrl } from '@metamask/assets-controllers';
import { act, render } from '@testing-library/react-native';
import { Image } from 'react-native';
import { useSelector } from 'react-redux';
import { backgroundState } from '../../../util/test/initial-root-state';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: jest.fn().mockImplementation(() => 'https://dweb.link/ipfs/'),
}));

jest.mock('../../../components/hooks/useIpfsGateway', () => jest.fn());

jest.mock('@metamask/assets-controllers', () => ({
  getFormattedIpfsUrl: jest.fn(),
}));

jest.mock('../../../util/networks', () => ({
  ...jest.requireActual('../../../util/networks'),
  isSolanaMainnet: jest.fn(),
}));

const mockGetFormattedIpfsUrl = getFormattedIpfsUrl as jest.Mock;

describe('RemoteImage', () => {
  it('should render svg correctly', () => {
    const wrapper = shallow(
      <RemoteImage
        source={{
          uri: 'https://raw.githubusercontent.com/MetaMask/contract-metadata/master/images/dai.svg',
        }}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });

  it('should render static sources', () => {
    const wrapper = shallow(
      <RemoteImage
        source={{
          uri: 'https://s3.amazonaws.com/airswap-token-images/OXT.png',
        }}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });

  it('should render ipfs sources', async () => {
    const testIpfsUri = 'ipfs://QmeE94srcYV9WwJb1p42eM4zncdLUai2N9zmMxxukoEQ23';
    mockGetFormattedIpfsUrl.mockResolvedValue(testIpfsUri);
    const wrapper = render(
      <RemoteImage
        source={{
          uri: testIpfsUri,
        }}
      />,
    );
    // eslint-disable-next-line no-empty-function
    await act(async () => {});
    expect(wrapper).toMatchSnapshot();
  });

  it('should render with Solana network badge when on Solana network', async () => {
    // @ts-expect-error - useSelector is mocked in the top of the file
    useSelector.mockImplementation((selector) => {
      const mockState = {
        engine: {
          backgroundState: {
            ...backgroundState,
            MultichainNetworkController: {
              ...backgroundState.MultichainNetworkController,
              isEvmSelected: false,
            },
          },
        },
      };
      return selector(mockState);
    });

    const wrapper = render(
      <RemoteImage
        fadeIn
        isTokenImage
        source={{
          uri: 'https://example.com/token.png',
        }}
      />,
    );

    // eslint-disable-next-line no-empty-function
    await act(async () => {});
    expect(wrapper).toMatchSnapshot();
  });

  describe('Image.getSize measurement', () => {
    const imageUri = 'https://example.com/nft.png';
    let getSizeSpy: jest.SpyInstance;

    beforeEach(() => {
      mockGetFormattedIpfsUrl.mockReset();
      mockGetFormattedIpfsUrl.mockResolvedValue(undefined);
      getSizeSpy = jest
        .spyOn(Image, 'getSize')
        .mockImplementation((_uri, success) => success?.(400, 200));
    });

    afterEach(() => {
      getSizeSpy.mockRestore();
    });

    it('does not measure the image when isFullRatio is not set', async () => {
      render(<RemoteImage fadeIn isTokenImage source={{ uri: imageUri }} />);
      // eslint-disable-next-line no-empty-function
      await act(async () => {});

      expect(getSizeSpy).not.toHaveBeenCalled();
    });

    it('does not measure plain (non fadeIn) images', async () => {
      render(<RemoteImage source={{ uri: imageUri }} />);
      // eslint-disable-next-line no-empty-function
      await act(async () => {});

      expect(getSizeSpy).not.toHaveBeenCalled();
    });

    it('does not measure full-ratio SVG images', async () => {
      const originalFetch = global.fetch;
      const fetchMock = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('<svg viewBox="0 0 10 10"></svg>'),
      });
      global.fetch = fetchMock as unknown as typeof fetch;
      try {
        render(
          <RemoteImage
            fadeIn
            isTokenImage
            isFullRatio
            source={{ uri: 'https://example.com/nft.svg' }}
          />,
        );
        // eslint-disable-next-line no-empty-function
        await act(async () => {});

        expect(fetchMock).toHaveBeenCalled();
        expect(getSizeSpy).not.toHaveBeenCalled();
      } finally {
        global.fetch = originalFetch;
      }
    });

    it('does not measure when the resolved uri is empty', async () => {
      mockGetFormattedIpfsUrl.mockRejectedValue(new Error('no gateway'));
      render(
        <RemoteImage
          fadeIn
          isTokenImage
          isFullRatio
          source={{
            uri: 'ipfs://QmeE94srcYV9WwJb1p42eM4zncdLUai2N9zmMxxukoEQ23',
          }}
        />,
      );
      // eslint-disable-next-line no-empty-function
      await act(async () => {});

      expect(getSizeSpy).not.toHaveBeenCalled();
    });

    it('measures the image once and renders it with computed dimensions when isFullRatio is set', async () => {
      const { UNSAFE_getAllByType } = render(
        <RemoteImage
          fadeIn
          isTokenImage
          isFullRatio
          source={{ uri: imageUri }}
        />,
      );
      // eslint-disable-next-line no-empty-function
      await act(async () => {});

      expect(getSizeSpy).toHaveBeenCalledTimes(1);
      expect(getSizeSpy).toHaveBeenCalledWith(
        imageUri,
        expect.any(Function),
        expect.any(Function),
      );
      const sizedImage = UNSAFE_getAllByType(Image).find(
        (img) => img.props.source?.uri === imageUri && img.props.style?.width,
      );
      expect(sizedImage).toBeDefined();
      expect(sizedImage?.props.style.width).toBeGreaterThan(
        sizedImage?.props.style.height,
      );
    });
  });
});
