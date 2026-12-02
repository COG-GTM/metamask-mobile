import { shallow } from 'enzyme';
import React from 'react';

import EditGasFee1559 from './';

// the fixture only provides the props needed for a shallow render
const EditGasFee1559UnderTest =
  EditGasFee1559 as unknown as React.ComponentType<
    Partial<React.ComponentProps<typeof EditGasFee1559>>
  >;

describe('EditGasFee1559', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <EditGasFee1559UnderTest
        gasFee={{
          maxWaitTimeEstimate: 150000,
          minWaitTimeEstimate: 0,
          suggestedMaxFeePerGas: '50',
          suggestedMaxPriorityFeePerGas: '2',
        }}
        view={''}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
