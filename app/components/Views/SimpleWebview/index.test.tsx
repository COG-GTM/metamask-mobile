import React from 'react';
import { shallow } from 'enzyme';
import SimpleWebviewComponent from './';

// fixtures only provide the navigation/route members exercised by these tests
const SimpleWebview = SimpleWebviewComponent as unknown as React.ComponentType<
  Record<string, unknown>
>;

describe('SimpleWebview', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <SimpleWebview
        navigation={{
          setParams: () => {
            ('');
          },
          setOptions: () => null,
        }}
        route={{ params: { url: 'https://etherscan.io', title: 'etherscan' } }}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
