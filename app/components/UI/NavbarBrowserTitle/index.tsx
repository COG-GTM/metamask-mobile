/* eslint-disable @typescript-eslint/prefer-optional-chain -- `a && a.b` kept verbatim from JS; optional chaining would change falsy return values */
import React, { PureComponent } from 'react';
import { connect, ConnectedProps } from 'react-redux';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { fontStyles } from '../../../styles/common';
import Networks from '../../../util/networks';
import Icon from 'react-native-vector-icons/FontAwesome';
import Device from '../../../util/device';
import { mockTheme, ThemeContext } from '../../../util/theme';
import type { Colors, Theme } from '../../../util/theme/models';
import type { RootState } from '../../../reducers';
import {
  ProviderConfig,
  selectProviderConfig,
} from '../../../selectors/networkController';
import { CommonSelectorsIDs } from '../../../../e2e/selectors/Common.selectors';

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    wrapper: {
      alignItems: 'center',
      flex: 1,
    },
    network: {
      flexDirection: 'row',
      marginBottom: 5,
    },
    networkName: {
      fontSize: 11,
      lineHeight: 11,
      color: colors.text.default,
      ...fontStyles.normal,
    },
    networkIcon: {
      marginTop: 3,
      width: 5,
      height: 5,
      borderRadius: 100,
      marginRight: 5,
    },
    currentUrlWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 1,
      marginBottom: Device.isAndroid() ? 5 : 0,
    },
    lockIcon: {
      marginTop: 2,
      marginLeft: 10,
      color: colors.text.default,
    },
    currentUrl: {
      ...fontStyles.normal,
      fontSize: 14,
      textAlign: 'center',
      color: colors.text.default,
    },
    currentUrlAndroid: {
      maxWidth: '60%',
    },
    siteIcon: {
      width: 16,
      height: 16,
      marginRight: 4,
    },
  });

/**
 * UI PureComponent that renders inside the navbar
 * showing the view title and the selected network
 */
interface NavbarBrowserTitleOwnProps {
  /**
   * hostname of the current webview
   */
  hostname: string;
  /**
   * Boolean that specifies if it is a secure website
   */
  https?: boolean;
  /**
   * Boolean that specifies if there is an error
   */
  error?: boolean;
  /**
   * Website icon
   */
  icon?: string;
  /**
   * Object that represents the current route info like params passed to it
   */
  route?: { params?: { showUrlModal?: () => void } };
}

type NetworkEntry = { name?: string; color?: string | null } | undefined;
const networksByType = Networks as unknown as Record<string, NetworkEntry> & {
  rpc: { name: string };
};

class NavbarBrowserTitle extends PureComponent<NavbarBrowserTitleProps> {
  onTitlePress = () => {
    (
      this.props.route as NonNullable<NavbarBrowserTitleProps['route']>
    ).params?.showUrlModal?.();
  };

  getNetworkName(providerConfig: ProviderConfig) {
    let name: string | undefined = { ...networksByType.rpc, color: null }.name;

    if (providerConfig) {
      if (providerConfig.nickname) {
        name = providerConfig.nickname;
      } else if (providerConfig.type) {
        const currentNetwork = networksByType[providerConfig.type];
        if (currentNetwork && currentNetwork.name) {
          name = currentNetwork.name;
        }
      }
    }

    return name;
  }

  render = () => {
    const { https, providerConfig, hostname, error, icon } = this.props;
    const colors = (this.context as Theme).colors || mockTheme.colors;
    const styles = createStyles(colors);
    const color =
      (networksByType[providerConfig.type] &&
        networksByType[providerConfig.type]?.color) ||
      null;
    const name = this.getNetworkName(providerConfig);

    return (
      <TouchableOpacity onPress={this.onTitlePress} style={styles.wrapper}>
        <View style={styles.currentUrlWrapper}>
          {Boolean(icon) && (
            <Image style={styles.siteIcon} source={{ uri: icon }} />
          )}
          <Text
            numberOfLines={1}
            ellipsizeMode={'head'}
            style={[
              styles.currentUrl,
              Device.isAndroid() ? styles.currentUrlAndroid : {},
            ]}
          >
            {hostname}
          </Text>
          {https && !error ? (
            <Icon name="lock" size={14} style={styles.lockIcon} />
          ) : null}
        </View>
        <View style={styles.network}>
          <View
            style={[
              styles.networkIcon,
              { backgroundColor: color || colors.error.default },
            ]}
          />
          <Text
            numberOfLines={1}
            style={styles.networkName}
            testID={CommonSelectorsIDs.NAVBAR_TITLE_NETWORKS_TEXT}
          >
            {name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };
}

const mapStateToProps = (state: RootState) => ({
  providerConfig: selectProviderConfig(state),
});

const connector = connect(mapStateToProps);

type NavbarBrowserTitleProps = NavbarBrowserTitleOwnProps &
  ConnectedProps<typeof connector>;

NavbarBrowserTitle.contextType = ThemeContext;

export default connector(NavbarBrowserTitle);
