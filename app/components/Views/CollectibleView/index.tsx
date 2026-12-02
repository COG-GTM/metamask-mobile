import React, { PureComponent } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  Text,
  SafeAreaView,
  type ViewStyle,
} from 'react-native';
import type {
  NavigationProp,
  ParamListBase,
  RouteProp,
} from '@react-navigation/native';
import type { Dispatch } from 'redux';
import CollectibleOverview from '../../UI/CollectibleOverview';
import { getNetworkNavbarOptions } from '../../UI/Navbar';
import StyledButton from '../../UI/StyledButton';
import { strings } from '../../../../locales/i18n';
import { fontStyles } from '../../../styles/common';
import { connect, type ConnectedProps } from 'react-redux';
import collectiblesTransferInformation from '../../../util/collectibles-transfer';
import {
  newAssetTransaction,
  type TransactionAsset,
} from '../../../actions/transaction';
import { ThemeContext, mockTheme } from '../../../util/theme';
import type { Theme, Colors } from '../../../util/theme/models';

type LegacyStyles = Record<string, ViewStyle | undefined>;

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background.default,
    },
    wrapper: {
      flex: 0.9,
    },
    buttons: {
      paddingVertical: 15,
      flex: 0.1,
      height: 4,
    },
    button: {
      marginHorizontal: 16,
      flexDirection: 'row',
    },
    buttonText: {
      marginLeft: 8,
      fontSize: 15,
      color: colors.primary.inverse,
      ...fontStyles.bold,
    },
  });

interface CollectibleViewParams extends TransactionAsset {
  address: string;
  contractName?: string;
  [key: string]: unknown;
}

interface CollectibleViewOwnProps {
  /**
  /* navigation object required to access the props
  /* passed by the parent component
  */
  navigation: NavigationProp<ParamListBase>;
  /**
   * Object that represents the current route info like params passed to it
   */
  route: RouteProp<
    { CollectibleView: CollectibleViewParams },
    'CollectibleView'
  >;
}

type CollectibleViewProps = CollectibleViewOwnProps &
  ConnectedProps<typeof connector>;

/**
 * View that displays a specific collectible asset
 */
class CollectibleView extends PureComponent<CollectibleViewProps> {
  updateNavBar = () => {
    const { navigation, route } = this.props;
    const colors = (this.context as Theme).colors || mockTheme.colors;
    getNetworkNavbarOptions(
      route.params?.contractName ?? '',
      false,
      navigation,
      colors,
    );
  };

  componentDidMount = () => {
    this.updateNavBar();
  };

  componentDidUpdate = () => {
    this.updateNavBar();
  };

  onSend = async () => {
    const {
      route: { params },
    } = this.props;
    this.props.newAssetTransaction(params);
    this.props.navigation.navigate('SendFlowView');
  };

  render() {
    const {
      route: { params },
      navigation,
    } = this.props;
    const collectible = params;
    const colors = (this.context as Theme).colors || mockTheme.colors;
    const styles = createStyles(colors);

    const lowerAddress = collectible.address.toLowerCase();
    const tradable =
      lowerAddress in collectiblesTransferInformation
        ? collectiblesTransferInformation[lowerAddress].tradable
        : true;

    return (
      <SafeAreaView style={styles.root}>
        <ScrollView
          style={styles.wrapper}
          // `scrollViewRef` is never assigned; kept from the JS implementation
          ref={
            (this as { scrollViewRef?: React.Ref<ScrollView> }).scrollViewRef
          }
        >
          <View
            // `assetOverviewWrapper` is not defined in the stylesheet; kept from the JS implementation
            style={(styles as LegacyStyles).assetOverviewWrapper}
          >
            <CollectibleOverview
              navigation={navigation}
              // @ts-expect-error route params are a loose collectible; openLink/onTranslation are not passed by this legacy view
              collectible={collectible}
            />
          </View>
        </ScrollView>
        {tradable && (
          <View style={styles.buttons}>
            <StyledButton
              type={'confirm'}
              onPress={this.onSend}
              containerStyle={styles.button}
              // `flexRow` is not defined in the stylesheet; kept from the JS implementation
              childGroupStyle={(styles as LegacyStyles).flexRow}
              testID="send-button"
            >
              <Text style={styles.buttonText}>
                {strings('asset_overview.send_button').toUpperCase()}
              </Text>
            </StyledButton>
          </View>
        )}
      </SafeAreaView>
    );
  }
}

CollectibleView.contextType = ThemeContext;

const mapDispatchToProps = (dispatch: Dispatch) => ({
  newAssetTransaction: (selectedAsset: TransactionAsset) =>
    dispatch(newAssetTransaction(selectedAsset)),
});

const connector = connect(null, mapDispatchToProps);

export default connector(CollectibleView);
