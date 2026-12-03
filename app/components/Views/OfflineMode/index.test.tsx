import React from 'react';
import renderWithProvider from '../../../util/test/renderWithProvider';
import OfflineModeComponent from './';

// fixtures only provide the navigation/route members exercised by these tests
const OfflineMode = OfflineModeComponent as unknown as React.ComponentType<
  Record<string, unknown>
>;

describe('OfflineMode', () => {
  it('should render correctly', () => {
    const { toJSON } = renderWithProvider(<OfflineMode />);
    expect(toJSON()).toMatchSnapshot();
  });
});
