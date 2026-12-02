import React from 'react';
import { act } from '@testing-library/react-native';
import CollectibleContracts from './';
import CollectibleContractElement from '../CollectibleContractElement';
import renderWithProvider, {
  DeepPartial,
} from '../../../util/test/renderWithProvider';
import { backgroundState } from '../../../util/test/initial-root-state';
import { createMockAccountsControllerState } from '../../../util/test/accountsControllerTestUtils';
import { mockNetworkState } from '../../../util/test/network';
import { RootState } from '../../../reducers';
import { CHAIN_IDS } from '@metamask/transaction-controller';
import { PreferencesState } from '@metamask/preferences-controller';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { useMetrics } from '../../hooks/useMetrics';
import { MetricsEventBuilder } from '../../../core/Analytics/MetricsEventBuilder';
// eslint-disable-next-line import/no-namespace
import * as allSelectors from '../../../reducers/collectibles/index';
// eslint-disable-next-line import/no-namespace
import * as networkSelectors from '../../../selectors/networkController';

const createNavigation = () =>
  ({ navigate: jest.fn() } as unknown as NavigationProp<ParamListBase>);

jest.mock('../CollectibleContractElement', () => jest.fn(() => null));

jest.mock('../../../components/hooks/useMetrics');
(useMetrics as jest.MockedFn<typeof useMetrics>).mockReturnValue({
  trackEvent: jest.fn(),
  createEventBuilder: MetricsEventBuilder.createEventBuilder,
  enable: jest.fn(),
  addTraitsToUser: jest.fn(),
  createDataDeletionTask: jest.fn(),
  checkDataDeleteStatus: jest.fn(),
  getDeleteRegulationCreationDate: jest.fn(),
  getDeleteRegulationId: jest.fn(),
  isDataRecorded: jest.fn(),
  isEnabled: jest.fn(),
  getMetaMetricsId: jest.fn(),
});

jest.mock('../../../core/Engine', () => ({
  context: {
    NftController: {
      state: { allNfts: {}, allNftContracts: {}, ignoredNfts: [] },
      addNft: jest.fn(),
      updateNftMetadata: jest.fn(),
      checkAndUpdateAllNftsOwnershipStatus: jest.fn(),
    },
    NftDetectionController: { detectNfts: jest.fn() },
  },
}));

const MOCK_ADDRESS = '0xd018538C87232FF95acbCe4870629b75640a78E7';
const ADDRESS_A = '0x72b1FDb6443338A158DeC2FbF411B71aeB157A42';
const ADDRESS_B = '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D';

const contracts = [
  { address: ADDRESS_A, name: 'Pudgy' },
  { address: ADDRESS_B.toLowerCase(), name: 'Apes' },
  { address: '0x0000000000000000000000000000000000000001', name: 'Empty' },
];
const nfts = [
  { address: ADDRESS_A, tokenId: '1', isCurrentlyOwned: true },
  { address: ADDRESS_B, tokenId: '5', isCurrentlyOwned: true },
  { address: ADDRESS_A.toLowerCase(), tokenId: '2', isCurrentlyOwned: true },
  { address: ADDRESS_A, tokenId: '3', isCurrentlyOwned: false },
];
const favorites = [
  { address: ADDRESS_B, tokenId: '5' },
  { address: ADDRESS_A, tokenId: '3' },
];

const mockState: DeepPartial<RootState> = {
  collectibles: { favorites: {} },
  engine: {
    backgroundState: {
      ...backgroundState,
      NetworkController: {
        ...mockNetworkState({
          chainId: CHAIN_IDS.MAINNET,
          id: 'mainnet',
          nickname: 'Ethereum Mainnet',
          ticker: 'ETH',
        }),
      },
      PreferencesController: {
        displayNftMedia: false,
        isIpfsGatewayEnabled: false,
      } as unknown as PreferencesState,
      AccountsController: createMockAccountsControllerState([MOCK_ADDRESS]),
    },
  },
};

const mockElement = CollectibleContractElement as unknown as jest.Mock;

const propsByName = () => {
  const latest: Record<string, { contractCollectibles: unknown[] }> = {};
  mockElement.mock.calls.forEach(([props]) => {
    latest[props.asset.name] = props;
  });
  return latest;
};

describe('CollectibleContracts rows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(networkSelectors, 'selectIsAllNetworks').mockReturnValue(false);
    jest
      .spyOn(allSelectors, 'multichainCollectiblesSelector')
      .mockReturnValue({ '0x1': nfts } as unknown as ReturnType<
        typeof allSelectors.multichainCollectiblesSelector
      >);
    jest
      .spyOn(allSelectors, 'multichainCollectibleContractsSelector')
      .mockReturnValue({ '0x1': contracts });
    jest
      .spyOn(allSelectors, 'favoritesCollectiblesSelector')
      .mockReturnValue(favorites);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('passes each contract row its owned collectibles (case-insensitive) and favorites their owned match', () => {
    renderWithProvider(
      <CollectibleContracts navigation={createNavigation()} />,
      { state: mockState },
    );
    const props = propsByName();

    expect(props.Pudgy.contractCollectibles).toEqual([nfts[0], nfts[2]]);
    expect(props.Apes.contractCollectibles).toEqual([nfts[1]]);
    expect(props.Empty.contractCollectibles).toEqual([]);
    expect(props.Favorites.contractCollectibles).toEqual([nfts[1], undefined]);
  });

  it('keeps row props referentially stable when the list re-renders with unchanged NFTs', () => {
    const { rerender } = renderWithProvider(
      <CollectibleContracts navigation={createNavigation()} />,
      { state: mockState },
    );
    const before = propsByName();
    mockElement.mockClear();

    rerender(<CollectibleContracts navigation={createNavigation()} />);
    const after = propsByName();

    expect(Object.keys(after).length).toBeGreaterThan(0);
    Object.keys(after).forEach((name) => {
      expect(after[name].contractCollectibles).toBe(
        before[name].contractCollectibles,
      );
    });
  });
  it('gives rows new arrays after pull-to-refresh so failed images retry', async () => {
    jest
      .spyOn(global, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => {
        callback(0);
        return 0;
      });
    const { getByTestId } = renderWithProvider(
      <CollectibleContracts navigation={createNavigation()} />,
      { state: mockState },
    );
    const before = propsByName();
    mockElement.mockClear();

    await act(async () => {
      await getByTestId(
        'refreshControl',
      ).props.refreshControl.props.onRefresh();
    });
    const after = propsByName();

    expect(after.Pudgy.contractCollectibles).not.toBe(
      before.Pudgy.contractCollectibles,
    );
    expect(after.Pudgy.contractCollectibles).toEqual(
      before.Pudgy.contractCollectibles,
    );
    expect(after.Favorites.contractCollectibles).not.toBe(
      before.Favorites.contractCollectibles,
    );
  });
});
