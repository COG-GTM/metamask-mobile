import React, { PureComponent, type ComponentType } from 'react';
import { connect, type ConnectedProps } from 'react-redux';
import {
  StyleSheet,
  View,
  Text,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import type { Hex } from '@metamask/utils';
import type { RootState } from '../../../../../../reducers';
import type { IWithMetricsAwarenessProps } from '../../../../../hooks/useMetrics/withMetricsAwareness.types';
import { fontStyles } from '../../../../../../styles/common';
import SignatureRequest from '../SignatureRequest';
import ExpandedMessage from '../SignatureRequest/ExpandedMessage';
import Device from '../../../../../../util/device';
import { MetaMetricsEvents } from '../../../../../../core/Analytics';
import { MetricsEventBuilder } from '../../../../../../core/Analytics/MetricsEventBuilder';
import { KEYSTONE_TX_CANCELED } from '../../../../../../constants/error';
import { ThemeContext, mockTheme } from '../../../../../../util/theme';
import type { Colors, Theme } from '../../../../../../util/theme/models';
import { escapeSpecialUnicode } from '../../../../../../util/string';
import { parseAndSanitizeSignTypedData } from '../../../../../../components/Views/confirmations/utils/signature';

import {
  addSignatureErrorListener,
  getAnalyticsParams,
  handleSignatureAction,
  removeSignatureErrorListener,
  shouldTruncateMessage,
  showWalletConnectNotification,
  typedSign,
} from '../../../../../../util/confirmation/signatureUtils';
import { isExternalHardwareAccount } from '../../../../../../util/address';
import createExternalSignModelNav from '../../../../../../util/hardwareWallet/signatureUtils';
import { SigningBottomSheetSelectorsIDs } from '../../../../../../../e2e/selectors/Browser/SigningBottomSheet.selectors';
import { withMetricsAwareness } from '../../../../../../components/hooks/useMetrics';
import { selectProviderTypeByChainId } from '../../../../../../selectors/networkController';
import { selectSignatureRequestById } from '../../../../../../selectors/signatureController';

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    messageText: {
      color: colors.text.default,
      ...fontStyles.normal,
      fontFamily: Device.isIos() ? 'Courier' : 'Roboto',
    },
    message: {
      marginLeft: 10,
    },
    truncatedMessageWrapper: {
      marginBottom: 4,
      overflow: 'hidden',
    },
    iosHeight: {
      height: 70,
    },
    androidHeight: {
      height: 97,
    },
    msgKey: {
      ...fontStyles.bold,
    },
  });

type TypedSignVersion = keyof typeof typedSign;

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- a type alias is assignable to Record<string, unknown>, an interface is not
type TypedSignMessageParams = {
  metamaskId: string;
  from?: string;
  origin?: string;
  version?: string;
  data?: unknown;
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- a type alias is assignable to Record<string, unknown>, an interface is not
type CurrentPageInformation = {
  url: string;
  icon?: string;
  title?: string;
};

interface TypedSignOwnProps {
  /**
   * react-navigation object used for switching between screens
   */
  navigation?: NavigationProp<ParamListBase>;
  /**
   * Callback triggered when this message signature is rejected
   */
  onReject?: () => void;
  /**
   * Callback triggered when this message signature is approved
   */
  onConfirm?: () => void;
  /**
   * Typed message to be displayed to the user
   */
  messageParams: TypedSignMessageParams;
  /**
   * Object containing current page title and url
   */
  currentPageInformation?: CurrentPageInformation;
  /**
   * Hides or shows the expanded signing message
   */
  toggleExpandedMessage?: () => void;
  /**
   * Indicated whether or not the expanded message is shown
   */
  showExpandedMessage?: boolean;
}

type TypedSignProps = TypedSignOwnProps &
  IWithMetricsAwarenessProps &
  ConnectedProps<typeof connector>;

/**
 * Component that supports eth_signTypedData and eth_signTypedData_v3
 */
class TypedSign extends PureComponent<TypedSignProps> {
  state = {
    truncateMessage: false,
  };

  componentDidMount = () => {
    const {
      messageParams: { metamaskId },
      messageParams,
      metrics,
    } = this.props;

    metrics.trackEvent(
      MetricsEventBuilder.createEventBuilder(
        MetaMetricsEvents.SIGNATURE_REQUESTED,
      )
        .addProperties(getAnalyticsParams(messageParams, 'typed_sign'))
        .build(),
    );
    addSignatureErrorListener(
      metamaskId,
      this.onSignatureError as (...args: unknown[]) => void,
    );
  };

  componentWillUnmount = () => {
    const {
      messageParams: { metamaskId },
    } = this.props;
    removeSignatureErrorListener(
      metamaskId,
      this.onSignatureError as (...args: unknown[]) => void,
    );
  };

  onSignatureError = ({ error }: { error?: Error }) => {
    const { metrics } = this.props;
    if (error?.message.startsWith(KEYSTONE_TX_CANCELED)) {
      metrics.trackEvent(
        MetricsEventBuilder.createEventBuilder(
          MetaMetricsEvents.QR_HARDWARE_TRANSACTION_CANCELED,
        )
          // Called without arguments, as in the JS implementation
          .addProperties(
            (
              getAnalyticsParams as () => ReturnType<typeof getAnalyticsParams>
            )(),
          )
          .build(),
      );
    }
    showWalletConnectNotification(this.props.messageParams, false, true);
  };

  rejectSignature = async () => {
    const { messageParams, onReject, securityAlertResponse } = this.props;
    await handleSignatureAction(
      onReject as () => void,
      messageParams,
      typedSign[messageParams.version as TypedSignVersion],
      securityAlertResponse,
      false,
    );
  };

  confirmSignature = async () => {
    const {
      messageParams,
      onConfirm,
      onReject,
      navigation,
      securityAlertResponse,
    } = this.props;
    if (!isExternalHardwareAccount(messageParams.from as string)) {
      await handleSignatureAction(
        onConfirm as () => void,
        messageParams,
        typedSign[messageParams.version as TypedSignVersion],
        securityAlertResponse,
        true,
      );
    } else {
      (navigation as NavigationProp<ParamListBase>).navigate(
        ...(await createExternalSignModelNav(
          onReject as () => void,
          onConfirm as () => void,
          messageParams,
          typedSign[messageParams.version as TypedSignVersion],
        )),
      );
    }
  };

  updateShouldTruncateMessage = (e: LayoutChangeEvent) => {
    const truncateMessage = shouldTruncateMessage(e);
    this.setState({ truncateMessage });
  };

  getStyles = () => {
    const colors = (this.context as Theme).colors || mockTheme.colors;
    return createStyles(colors);
  };

  renderTypedMessageV3 = (obj: Record<string, unknown>): React.ReactNode => {
    const styles = this.getStyles();
    return Object.keys(obj).map((key) => (
      <View style={styles.message} key={key}>
        {obj[key] && typeof obj[key] === 'object' ? (
          <View>
            <Text style={[styles.messageText, styles.msgKey]}>
              {escapeSpecialUnicode(key)}:
            </Text>
            <View>
              {this.renderTypedMessageV3(obj[key] as Record<string, unknown>)}
            </View>
          </View>
        ) : (
          <Text style={styles.messageText}>
            <Text style={styles.msgKey}>{escapeSpecialUnicode(key)}:</Text>{' '}
            {escapeSpecialUnicode(`${obj[key]}`)}
          </Text>
        )}
      </View>
    ));
  };

  renderTypedMessage = () => {
    const { messageParams } = this.props;
    const styles = this.getStyles();

    if (messageParams.version === 'V1') {
      return (
        <View style={styles.message}>
          {(messageParams.data as { name: string; value: unknown }[]).map(
            (obj, i) => (
              <View key={`${obj.name}_${i}`}>
                <Text style={[styles.messageText, styles.msgKey]}>
                  {escapeSpecialUnicode(obj.name)}:
                </Text>
                <Text style={styles.messageText} key={obj.name}>
                  {escapeSpecialUnicode(` ${obj.value}`)}
                </Text>
              </View>
            ),
          )}
        </View>
      );
    }
    if (messageParams.version === 'V3' || messageParams.version === 'V4') {
      const { sanitizedMessage } = parseAndSanitizeSignTypedData(
        messageParams.data as string,
      );
      return this.renderTypedMessageV3(
        sanitizedMessage as unknown as Record<string, unknown>,
      );
    }
  };

  render() {
    const {
      messageParams,
      currentPageInformation,
      showExpandedMessage,
      toggleExpandedMessage,
      messageParams: { from },
      networkType,
    } = this.props;
    const { truncateMessage } = this.state;
    const messageWrapperStyles: ViewStyle[] = [];
    let domain;
    const styles = this.getStyles();

    if (messageParams.version === 'V3') {
      domain = JSON.parse(messageParams.data as string).domain;
    }

    if (truncateMessage) {
      messageWrapperStyles.push(styles.truncatedMessageWrapper);
      if (Device.isIos()) {
        messageWrapperStyles.push(styles.iosHeight);
      } else {
        messageWrapperStyles.push(styles.androidHeight);
      }
    }

    const rootView = showExpandedMessage ? (
      <ExpandedMessage
        currentPageInformation={
          currentPageInformation as CurrentPageInformation
        }
        renderMessage={this.renderTypedMessage}
        toggleExpandedMessage={toggleExpandedMessage}
      />
    ) : (
      <SignatureRequest
        navigation={this.props.navigation}
        onReject={this.rejectSignature}
        onConfirm={this.confirmSignature}
        toggleExpandedMessage={toggleExpandedMessage}
        domain={domain}
        currentPageInformation={currentPageInformation}
        truncateMessage={truncateMessage}
        type={typedSign[messageParams.version as TypedSignVersion]}
        fromAddress={from}
        testID={SigningBottomSheetSelectorsIDs.TYPED_REQUEST}
        networkType={networkType}
      >
        <View
          style={messageWrapperStyles}
          onLayout={
            (truncateMessage ? null : this.updateShouldTruncateMessage) as
              | ((e: LayoutChangeEvent) => void)
              | undefined
          }
        >
          {this.renderTypedMessage()}
        </View>
      </SignatureRequest>
    );
    return rootView;
  }
}

TypedSign.contextType = ThemeContext;

const mapStateToProps = (state: RootState, ownProps: TypedSignOwnProps) => {
  const signatureRequest = selectSignatureRequestById(
    state,
    ownProps.messageParams.metamaskId,
  );

  return {
    networkType: selectProviderTypeByChainId(
      state,
      signatureRequest?.chainId as Hex,
    ),
    securityAlertResponse: state.signatureRequest.securityAlertResponse,
  };
};

const connector = connect(mapStateToProps);

export default connector(
  // withMetricsAwareness only declares the injected `metrics` prop and forwards the rest untyped
  withMetricsAwareness(
    TypedSign as unknown as ComponentType<IWithMetricsAwarenessProps>,
  ),
);
