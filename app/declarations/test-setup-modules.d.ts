declare module '@react-native-clipboard/clipboard/jest/clipboard-mock.js' {
  const mockClipboard: Record<string, unknown>;
  export default mockClipboard;
}

declare module 'enzyme-adapter-react-16' {
  import { EnzymeAdapter } from 'enzyme';

  class ReactSixteenAdapter extends EnzymeAdapter {}
  export = ReactSixteenAdapter;
}
