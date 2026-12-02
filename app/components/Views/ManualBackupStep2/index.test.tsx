import React from 'react';
import { shallow } from 'enzyme';
import ManualBackupStep2Connected from './';
import configureMockStore from 'redux-mock-store';
import { Provider } from 'react-redux';

// Fixtures render the screen without navigation, as in the JS tests
const ManualBackupStep2 =
  ManualBackupStep2Connected as unknown as React.ComponentType<{
    route: unknown;
  }>;

const mockStore = configureMockStore();
const initialState = {
  user: {
    passwordSet: true,
    seedphraseBackedUp: false,
  },
};
const store = mockStore(initialState);

describe('ManualBackupStep2', () => {
  it('should render correctly', () => {
    const wrapper = shallow(
      <Provider store={store}>
        <ManualBackupStep2
          route={{
            params: {
              words: [
                'abstract',
                'accident',
                'acoustic',
                'announce',
                'artefact',
                'attitude',
                'bachelor',
                'broccoli',
                'business',
                'category',
                'champion',
                'cinnamon',
              ],
              steps: ['one', 'two', 'three'],
            },
          }}
        />
      </Provider>,
    );
    expect(wrapper).toMatchSnapshot();
  });
});
