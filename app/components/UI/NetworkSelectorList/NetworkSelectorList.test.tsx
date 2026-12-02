jest.mock('react-native/Libraries/Linking/Linking', () => ({
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  openURL: jest.fn(),
  canOpenURL: jest.fn(),
  getInitialURL: jest.fn(),
}));

// Third party dependencies.
import React from 'react';
import { fireEvent } from '@testing-library/react-native';
import { FlatList, View } from 'react-native';
import renderWithProvider from '../../../util/test/renderWithProvider';

// Internal dependencies
import NetworkSelectorList from './NetworkSelectorList';

const mockNetworks = [
  {
    id: 'network-1',
    name: 'Ethereum Mainnet',
    imageSource: { uri: 'https://ethereum.org/icon.png' },
    isSelected: false,
    yOffset: 0,
    rpcUrl: 'https://mainnet.infura.io/v3',
  },
  {
    id: 'network-2',
    name: 'Polygon',
    imageSource: { uri: 'https://polygon.org/icon.png' },
    isSelected: true,
    yOffset: 100,
    rpcUrl: 'https://polygon-rpc.com',
  },
];

describe('NetworkSelectorList', () => {
  const mockOnSelectNetwork = jest.fn();
  const mockRenderRightAccessory = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with default props', () => {
    const { toJSON } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
      />,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('renders all networks in the list', () => {
    const { getByText } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
      />,
    );

    expect(getByText('Ethereum Mainnet')).toBeTruthy();
    expect(getByText('Polygon')).toBeTruthy();
  });

  it('handles network selection correctly', () => {
    const { getByText } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
      />,
    );

    fireEvent.press(getByText('Ethereum Mainnet'));
    expect(mockOnSelectNetwork).toHaveBeenCalledWith('network-1', false);
  });

  it('handles selectedChainIds prop correctly', () => {
    const selectedChainIds = ['network-1'];
    const { getByTestId } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
        selectedChainIds={selectedChainIds}
      />,
    );

    expect(getByTestId('Ethereum Mainnet-selected')).toBeTruthy();
    expect(getByTestId('Polygon-not-selected')).toBeTruthy();
  });

  it('renders right accessory when provided', () => {
    mockRenderRightAccessory.mockReturnValue(<View testID="right-accessory" />);
    const { getAllByTestId } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
        renderRightAccessory={mockRenderRightAccessory}
      />,
    );

    expect(getAllByTestId('right-accessory')).toHaveLength(2);
    expect(mockRenderRightAccessory).toHaveBeenCalledWith(
      'network-1',
      'Ethereum Mainnet',
    );
    expect(mockRenderRightAccessory).toHaveBeenCalledWith(
      'network-2',
      'Polygon',
    );
  });

  it('virtualizes rows instead of eagerly rendering every network', () => {
    const manyNetworks = Array.from({ length: 50 }, (_, index) => ({
      id: `network-${index}`,
      name: `Network ${index}`,
      imageSource: { uri: `https://example.com/${index}.png` },
      isSelected: false,
      rpcUrl: `https://rpc-${index}.example.com`,
    }));
    const { getByText, queryByText, UNSAFE_getByType } = renderWithProvider(
      <NetworkSelectorList
        networks={manyNetworks}
        onSelectNetwork={mockOnSelectNetwork}
      />,
    );

    expect(UNSAFE_getByType(FlatList).props.initialNumToRender).not.toBe(999);
    expect(getByText('Network 0')).toBeTruthy();
    expect(queryByText('Network 49')).toBeNull();
  });

  it('auto-scrolls to the selected network offset on content size change', () => {
    const scrollToOffsetSpy = jest
      .spyOn(FlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => undefined);
    const { UNSAFE_getByType } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
      />,
    );

    UNSAFE_getByType(FlatList).props.onContentSizeChange(0, 200);

    expect(scrollToOffsetSpy).toHaveBeenCalledWith({
      offset: 100,
      animated: false,
    });
    scrollToOffsetSpy.mockRestore();
  });

  it('does not auto-scroll when isAutoScrollEnabled is false', () => {
    const scrollToOffsetSpy = jest
      .spyOn(FlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => undefined);
    const { UNSAFE_getByType } = renderWithProvider(
      <NetworkSelectorList
        networks={mockNetworks}
        onSelectNetwork={mockOnSelectNetwork}
        isAutoScrollEnabled={false}
      />,
    );

    UNSAFE_getByType(FlatList).props.onContentSizeChange(0, 200);

    expect(scrollToOffsetSpy).not.toHaveBeenCalled();
    scrollToOffsetSpy.mockRestore();
  });
});
