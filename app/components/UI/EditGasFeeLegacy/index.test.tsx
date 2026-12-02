import { shallow } from 'enzyme';
import React from 'react';

import EditGasFeeLegacy from './';

// the fixture only provides the props needed for a shallow render
const EditGasFeeLegacyUnderTest =
  EditGasFeeLegacy as unknown as React.ComponentType<
    Partial<React.ComponentProps<typeof EditGasFeeLegacy>>
  >;

describe('EditGasFeeLegacy', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <EditGasFeeLegacyUnderTest
        gasFee={{
          maxWaitTimeEstimate: 150000,
          minWaitTimeEstimate: 0,
          suggestedGasLimit: '21000',
          suggestedGasPrice: '10',
        }}
        view={''}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
