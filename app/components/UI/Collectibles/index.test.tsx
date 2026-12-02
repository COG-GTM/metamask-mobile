import React from 'react';
import CollectiblesComponent from './';

// rendered without props, as before the TS migration
const Collectibles = CollectiblesComponent as unknown as React.ComponentType<
  Record<string, unknown>
>;
import renderWithProvider from '../../../util/test/renderWithProvider';

describe('Collectibles', () => {
  it('should render correctly', () => {
    const { toJSON } = renderWithProvider(<Collectibles />);
    expect(toJSON()).toMatchSnapshot();
  });
});
