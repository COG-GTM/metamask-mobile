declare module 'react-native-confetti' {
  import { Component } from 'react';

  export default class Confetti extends Component<Record<string, unknown>> {
    startConfetti(): void;
    stopConfetti(): void;
  }
}
