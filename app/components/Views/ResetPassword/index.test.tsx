import React from 'react';
import { shallow } from 'enzyme';
import ChoosePasswordConnected from './';
import configureMockStore from 'redux-mock-store';
import { Provider } from 'react-redux';
import { backgroundState } from '../../../util/test/initial-root-state';

// Fixtures render the component without its required props, as in the JS tests
const ChoosePassword =
  ChoosePasswordConnected as unknown as React.ComponentType<
    Record<string, unknown>
  >;

const mockStore = configureMockStore();
const initialState = {
  user: {
    passwordSet: true,
    seedphraseBackedUp: false,
  },
  engine: {
    backgroundState,
  },
};
const store = mockStore(initialState);

describe('ChoosePassword', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <Provider store={store}>
        <ChoosePassword />
      </Provider>,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
