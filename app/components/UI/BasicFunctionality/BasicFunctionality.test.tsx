// Third party dependencies.
import React from 'react';

// Internal dependencies.
import BasicFunctionality from './BasicFunctionality';

// Tests render the component with only the props they exercise
const BasicFunctionalityUnderTest =
  BasicFunctionality as unknown as React.ComponentType<
    Partial<React.ComponentProps<typeof BasicFunctionality>> &
      Record<string, unknown>
  >;
import renderWithProvider from '../../../util/test/renderWithProvider';

describe('BasicFunctionality', () => {
  it('should render correctly', () => {
    const { toJSON } = renderWithProvider(<BasicFunctionalityUnderTest />);
    expect(toJSON()).toMatchSnapshot();
  });
});
