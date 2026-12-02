/* eslint-disable @typescript-eslint/no-shadow -- names kept verbatim from the JS implementation */
import React, { PureComponent } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fontStyles } from '../../../styles/common';
import { strings } from '../../../../locales/i18n';
import CollectibleMedia from '../CollectibleMedia';
import type { CollectibleMediaProps } from '../CollectibleMedia/CollectibleMedia.types';
import AssetActionButton from '../AssetOverview/AssetActionButton';
import Device from '../../../util/device';
import { toggleCollectibleContractModal } from '../../../actions/modals';
import { connect, ConnectedProps } from 'react-redux';
import { Dispatch } from 'redux';
import type { ParamListBase } from '@react-navigation/native';
import collectiblesTransferInformation from '../../../util/collectibles-transfer.json';
import {
  newAssetTransaction,
  TransactionAsset,
} from '../../../actions/transaction';
import type { StackNavigationProp } from '@react-navigation/stack';
import { toLowerCaseEquals } from '../../../util/general';
import { collectiblesSelector } from '../../../reducers/collectibles';
import { ThemeContext, mockTheme } from '../../../util/theme';
import type { Colors, Theme } from '../../../util/theme/models';
import type { RootState } from '../../../reducers';
import { TokenOverviewSelectorsIDs } from '../../../../e2e/selectors/wallet/TokenOverview.selectors';
import { WalletViewSelectorsIDs } from '../../../../e2e/selectors/wallet/WalletView.selectors';

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    wrapper: {
      flex: 1,
      paddingHorizontal: 20,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.muted,
      alignContent: 'center',
      alignItems: 'center',
      paddingBottom: 30,
    },
    assetLogo: {
      marginTop: 20,
    },
    information: {
      flex: 1,
      flexDirection: 'row',
      marginTop: 10,
      marginBottom: 20,
    },
    name: {
      fontSize: 30,
      textAlign: 'center',
      color: colors.text.default,
      ...fontStyles.normal,
    },
    actions: {
      width: Device.isSmallDevice() ? '65%' : '50%',
      justifyContent: 'space-around',
      alignItems: 'flex-start',
      flexDirection: 'row',
    },
  });

/**
 * View that displays a specific collectible contract
 * including the overview (name, address, symbol, logo, description, total supply)
 */
interface CollectibleContract {
  name?: string;
  address: string;
  logo?: string;
  [key: string]: unknown;
}

interface CollectibleContractOverviewOwnProps {
  /**
   * Object that represents the asset to be displayed
   */
  collectibleContract: CollectibleContract;
  /**
   * Navigation object required to push
   * the Asset detail view
   */
  navigation?: StackNavigationProp<ParamListBase>;
  /**
   * How many collectibles are owned by the user
   */
  ownerOf?: number;
}

const transferInformation = collectiblesTransferInformation as Record<
  string,
  { tradable?: boolean }
>;

class CollectibleContractOverview extends PureComponent<CollectibleContractOverviewProps> {
  onAdd = () => {
    const { navigation, collectibleContract } = this.props;
    (navigation as StackNavigationProp<ParamListBase>).push('AddAsset', {
      assetType: 'collectible',
      collectibleContract,
    });
  };

  onSend = () => {
    const { collectibleContract, collectibles } = this.props;
    const collectible = collectibles.find((collectible: { address: string }) =>
      toLowerCaseEquals(collectible.address, collectibleContract.address),
    );
    this.props.newAssetTransaction(collectible as TransactionAsset);
    (this.props.navigation as StackNavigationProp<ParamListBase>).navigate(
      'SendFlowView',
    );
  };

  onInfo = () => this.props.toggleCollectibleContractModal();

  renderLogo = () => {
    const {
      collectibleContract: { logo, address },
    } = this.props;
    return (
      <CollectibleMedia
        small
        collectible={
          {
            address,
            image: logo,
          } as unknown as CollectibleMediaProps['collectible']
        }
      />
    );
  };

  render() {
    const {
      collectibleContract: { name, address },
      ownerOf,
    } = this.props;
    const colors = (this.context as Theme).colors || mockTheme.colors;
    const styles = createStyles(colors);
    const lowerAddress = address.toLowerCase();
    const leftActionButtonText =
      lowerAddress in collectiblesTransferInformation
        ? transferInformation[lowerAddress].tradable &&
          strings('asset_overview.send_button')
        : strings('asset_overview.send_button');
    return (
      <View style={styles.wrapper} testID={'collectible-overview-screen'}>
        <View style={styles.assetLogo}>{this.renderLogo()}</View>
        <View style={styles.information}>
          <Text
            style={styles.name}
            testID={WalletViewSelectorsIDs.NFT_CONTAINER}
          >
            {ownerOf} {name}
          </Text>
        </View>

        <View style={styles.actions}>
          <AssetActionButton
            icon="send"
            onPress={this.onSend}
            label={leftActionButtonText}
            testID={TokenOverviewSelectorsIDs.SEND_BUTTON}
          />
          <AssetActionButton
            icon="add"
            onPress={this.onAdd}
            label={strings('asset_overview.add_collectible_button')}
            testID={TokenOverviewSelectorsIDs.ADD_BUTTON}
          />
          <AssetActionButton
            testID={'collectible-info-button'}
            icon="add"
            onPress={this.onInfo}
            label={strings('asset_overview.info')}
          />
        </View>
      </View>
    );
  }
}

const mapStateToProps = (state: RootState) => ({
  collectibles: collectiblesSelector(state),
});

const mapDispatchToProps = (dispatch: Dispatch) => ({
  toggleCollectibleContractModal: () =>
    dispatch(toggleCollectibleContractModal()),
  newAssetTransaction: (selectedAsset: TransactionAsset) =>
    dispatch(newAssetTransaction(selectedAsset)),
});

const connector = connect(mapStateToProps, mapDispatchToProps);

type CollectibleContractOverviewProps = CollectibleContractOverviewOwnProps &
  ConnectedProps<typeof connector>;

CollectibleContractOverview.contextType = ThemeContext;

export default connector(CollectibleContractOverview);
