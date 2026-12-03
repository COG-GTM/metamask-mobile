import React, { PureComponent } from 'react';
import { Platform, StyleProp, Text, TextStyle } from 'react-native';
import { formatAddress } from '../../../util/address';
import generateTestId from '../../../../wdio/utils/generateTestId';
// eslint-disable-next-line import/no-namespace
import * as WalletViewTestIds from '../../../../wdio/screen-objects/testIDs/Screens/WalletView.testIds';

// Not exported by WalletView.testIds; resolves to undefined at runtime, as before.
const { WALLET_ACCOUNT_ADDRESS_LABEL } = WalletViewTestIds as unknown as Record<
  string,
  string | undefined
>;

/**
 * View that renders an ethereum address
 * or its ENS name when supports reverse lookup
 */
type FormatAddressType = Parameters<typeof formatAddress>[1];

interface EthereumAddressProps {
  /**
   * Styles to be applied to the text component
   */
  style?: StyleProp<TextStyle>;
  /**
   * Address to be rendered and resolved
   */
  address?: string;
  /**
   * Type of formatting for the address
   * can be "short", "mid" or "full"
   */
  type?: FormatAddressType;
}

interface EthereumAddressState {
  ensName: string | null;
  address: string;
}

class EthereumAddress extends PureComponent<
  EthereumAddressProps,
  EthereumAddressState
> {
  static defaultProps = {
    style: null,
    type: 'full',
  };

  ens = null;
  constructor(props: EthereumAddressProps) {
    super(props);
    const { address, type } = props;

    this.state = {
      ensName: null,
      address: formatAddress(address as string, type as FormatAddressType),
    };
  }

  componentDidUpdate(prevProps: EthereumAddressProps) {
    if (this.props.address && prevProps.address !== this.props.address) {
      requestAnimationFrame(() => {
        this.formatAndResolveIfNeeded();
      });
    }
  }

  formatAndResolveIfNeeded() {
    const { address, type } = this.props;
    const formattedAddress = formatAddress(
      address as string,
      type as FormatAddressType,
    );
    this.setState({ address: formattedAddress, ensName: null });
  }

  render() {
    return (
      <Text
        style={this.props.style}
        numberOfLines={1}
        {...generateTestId(Platform, WALLET_ACCOUNT_ADDRESS_LABEL)}
      >
        {this.state.address}
      </Text>
    );
  }
}

export default EthereumAddress;
