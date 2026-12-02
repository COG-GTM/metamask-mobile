import React from 'react';
import { shallow } from 'enzyme';
import ExpandedMessageComponent from '.';

// The fixture passes an extra prop (toggleExpandedMessageMock), as in the JS test
const ExpandedMessage =
  ExpandedMessageComponent as unknown as React.ComponentType<
    Record<string, unknown>
  >;

const renderMessageMock = jest.fn();
const toggleExpandedMessageMock = jest.fn();

describe('ExpandedMessage', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <ExpandedMessage
        currentPageInformation={{ title: 'title', url: 'url' }}
        renderMessage={renderMessageMock}
        toggleExpandedMessageMock={toggleExpandedMessageMock}
      />,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
