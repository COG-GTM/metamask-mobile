declare module '@metamask/react-native-button' {
  import { Component, ReactNode } from 'react';
  import {
    StyleProp,
    TextStyle,
    TouchableOpacityProps,
    ViewStyle,
  } from 'react-native';

  export interface ButtonProps extends TouchableOpacityProps {
    allowFontScaling?: boolean;
    children?: ReactNode;
    containerStyle?: StyleProp<ViewStyle>;
    disabledContainerStyle?: StyleProp<ViewStyle> | null;
    style?: StyleProp<TextStyle>;
    styleDisabled?: StyleProp<TextStyle> | null;
    childGroupStyle?: StyleProp<ViewStyle>;
  }

  export default class Button extends Component<ButtonProps> {}
}

declare module '@metamask/react-native-button/coalesceNonElementChildren' {
  // separate ambient module scope; it cannot share the import above
  // eslint-disable-next-line no-duplicate-imports
  import { ReactNode } from 'react';

  export default function coalesceNonElementChildren(
    children: ReactNode,
    coalesceNodes: (children: ReactNode[], index: number) => ReactNode,
  ): ReactNode[];
}
