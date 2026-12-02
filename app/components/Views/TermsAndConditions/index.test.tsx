import React from 'react';
import renderWithProvider from '../../../util/test/renderWithProvider';
import TermsAndConditionsComponent from './';

// fixtures only provide the navigation/route members exercised by these tests
const TermsAndConditions =
  TermsAndConditionsComponent as unknown as React.ComponentType<
    Record<string, unknown>
  >;

describe('TermsAndConditions', () => {
  it('should render correctly', () => {
    const { toJSON } = renderWithProvider(
      <TermsAndConditions action="import" />,
    );
    expect(toJSON()).toMatchSnapshot();
  });
});
