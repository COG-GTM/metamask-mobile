import React from 'react';
import { View, StyleSheet, GestureResponderEvent } from 'react-native';

import SelectorButton from '../../../Base/SelectorButton';
import Text from '../../../Base/Text';
import TokenIcon from './TokenIcon';

const styles = StyleSheet.create({
  icon: {
    marginRight: 8,
  },
});

interface TokenSelectButtonProps {
  icon?: string;
  symbol?: string;
  label?: string;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
}

function TokenSelectButton({
  icon,
  symbol,
  onPress,
  disabled,
  label,
}: TokenSelectButtonProps) {
  return (
    <SelectorButton
      // `onPress` is optional here, as in the JS implementation
      onPress={onPress as (event: GestureResponderEvent) => void}
      disabled={disabled}
    >
      <View style={styles.icon}>
        <TokenIcon icon={icon} symbol={symbol} />
      </View>
      <Text primary>{symbol || label}</Text>
    </SelectorButton>
  );
}

export default TokenSelectButton;
