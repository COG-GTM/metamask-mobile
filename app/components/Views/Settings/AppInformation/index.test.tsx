import React from 'react';
import { renderScreen } from '../../../../util/test/renderWithProvider';
import AppInformationComponent from './';

// fixtures only provide the props exercised by these tests
const AppInformation =
  AppInformationComponent as unknown as React.ComponentType<
    Record<string, unknown>
  >;

describe('AppInformation', () => {
  it('should render correctly', () => {
    const { toJSON } = renderScreen(
      AppInformation,
      { name: 'AppInformation' },
      { state: {} },
    );
    expect(toJSON()).toMatchSnapshot();
  });
});
