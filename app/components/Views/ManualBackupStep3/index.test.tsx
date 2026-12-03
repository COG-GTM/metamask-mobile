import React from 'react';
import ManualBackupStep3Component from './';
import configureMockStore from 'redux-mock-store';
import { shallow } from 'enzyme';
import { Provider } from 'react-redux';

// fixtures only provide the props exercised by these tests
const ManualBackupStep3 =
  ManualBackupStep3Component as unknown as React.ComponentType<
    Record<string, unknown>
  >;

const mockStore = configureMockStore();
const initialState = {};
const store = mockStore(initialState);

describe('ManualBackupStep3', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <Provider store={store}>
        <ManualBackupStep3 />
      </Provider>,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
