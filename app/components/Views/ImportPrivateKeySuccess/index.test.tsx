import React from 'react';
import ImportPrivateKeySuccess from './';
import { renderScreen } from '../../../util/test/renderWithProvider';

describe('ImportPrivateKeySuccess', () => {
  it('should render correctly', () => {
    // the screen receives navigation from the stack navigator rendered by renderScreen
    const { toJSON } = renderScreen(
      ImportPrivateKeySuccess as unknown as React.ComponentType,
      {
        name: 'ImportPrivateKeySuccess',
      },
    );
    expect(toJSON()).toMatchSnapshot();
  });
});
