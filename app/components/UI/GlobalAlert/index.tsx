/* eslint-disable @typescript-eslint/prefer-optional-chain -- `a && a.b` kept verbatim from JS; optional chaining would change falsy return values */
import React, { PureComponent } from 'react';
import Modal from 'react-native-modal';
import { StyleSheet, View, Text, TextStyle, ViewStyle } from 'react-native';
import { dismissAlert } from '../../../actions/alert';
import { connect, ConnectedProps } from 'react-redux';
import { Dispatch } from 'redux';
import { fontStyles } from '../../../styles/common';
import Icon from 'react-native-vector-icons/FontAwesome';
import ElevatedView from 'react-native-elevated-view';
import { ThemeContext, mockTheme } from '../../../util/theme';
import type { Colors, Theme } from '../../../util/theme/models';
import type { RootState } from '../../../reducers';
import type { AlertState } from '../../../reducers/alert';

// ElevatedView is typed against an older react-native ViewStyle
type ElevatedViewStyle = React.ComponentProps<typeof ElevatedView>['style'];

interface GlobalAlertStyles {
  modal: ViewStyle;
  copyAlert: (width?: number | null) => ElevatedViewStyle;
  copyAlertIcon: ViewStyle;
  copyAlertText: TextStyle;
}

// StyleSheet.create's typings don't allow the dynamic `copyAlert` style function
const createStyleSheet = StyleSheet.create as unknown as <T>(styles: T) => T;

const createStyles = (colors: Colors) =>
  createStyleSheet<GlobalAlertStyles>({
    modal: {
      margin: 0,
      width: '100%',
    },
    copyAlert: (width?: number | null): ElevatedViewStyle => ({
      width: width || 180,
      backgroundColor: colors.overlay.alternative,
      padding: 20,
      paddingTop: 30,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
    }),
    copyAlertIcon: {
      marginBottom: 20,
    },
    copyAlertText: {
      textAlign: 'center',
      color: colors.overlay.inverse,
      fontSize: 16,
      ...fontStyles.normal,
    },
  });

interface GlobalAlertData {
  width?: number;
  msg?: string;
}

/**
 * Wrapper component for a global alert
 * connected to redux
 */
class GlobalAlert extends PureComponent<GlobalAlertProps> {
  onClose = () => {
    this.props.dismissAlert();
  };

  componentDidUpdate(prevProps: GlobalAlertProps) {
    if (
      this.props.autodismiss &&
      !isNaN(this.props.autodismiss) &&
      !prevProps.isVisible &&
      this.props.isVisible
    ) {
      setTimeout(() => {
        this.props.dismissAlert();
      }, this.props.autodismiss);
    }
  }

  getComponent(content: GlobalAlertProps['content']) {
    switch (content) {
      case 'clipboard-alert':
        return this.renderClipboardAlert();
      default:
        return <View />;
    }
  }

  getStyles = () => {
    const colors = (this.context as Theme).colors || mockTheme.colors;
    return createStyles(colors);
  };

  renderClipboardAlert = () => {
    const colors = (this.context as Theme).colors || mockTheme.colors;
    const styles = this.getStyles();

    return (
      <ElevatedView
        style={styles.copyAlert(this.props.data && this.props.data.width)}
        elevation={5}
      >
        <View style={styles.copyAlertIcon}>
          <Icon
            name={'check-circle'}
            size={64}
            color={colors.overlay.inverse}
          />
        </View>
        <Text style={styles.copyAlertText}>
          {this.props.data && this.props.data.msg}
        </Text>
      </ElevatedView>
    );
  };

  render = () => {
    const { content, isVisible } = this.props;
    const styles = this.getStyles();

    return (
      <Modal
        style={styles.modal}
        isVisible={isVisible}
        onBackdropPress={this.onClose}
        onBackButtonPress={this.onClose}
        backdropOpacity={0}
        animationIn={'fadeIn'}
        animationOut={'fadeOut'}
        useNativeDriver
      >
        {this.getComponent(content)}
      </Modal>
    );
  };
}

const mapStateToProps = (state: RootState) => ({
  isVisible: (state.alert as AlertState).isVisible,
  autodismiss: (state.alert as AlertState).autodismiss,
  content: (state.alert as AlertState).content,
  data: (state.alert as AlertState).data as GlobalAlertData | null | undefined,
});

const mapDispatchToProps = (dispatch: Dispatch) => ({
  dismissAlert: () => dispatch(dismissAlert()),
});

const connector = connect(mapStateToProps, mapDispatchToProps);

type GlobalAlertProps = ConnectedProps<typeof connector>;

GlobalAlert.contextType = ThemeContext;

export default connector(GlobalAlert);
