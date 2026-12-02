import React from 'react';
import Login from './';
import renderWithProvider from '../../../util/test/renderWithProvider';
// eslint-disable-next-line import/no-namespace
import * as traceObj from '../../../util/trace';
// eslint-disable-next-line import/no-namespace
import * as sentryTagsObj from '../../../util/sentry/tags';
import { fireEvent } from '@testing-library/react-native';
import { LoginViewSelectors } from '../../../../e2e/selectors/wallet/LoginView.selectors';
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
    }),
    useRoute: () => ({
      params: {
        locked: false,
      },
    }),
  };
});

describe('Login', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render correctly', () => {
    const spyFetch = jest
      .spyOn(traceObj, 'trace')
      .mockImplementation(() => undefined);
    const { toJSON } = renderWithProvider(<Login />);
    expect(toJSON()).toMatchSnapshot();
    expect(spyFetch).toHaveBeenCalledTimes(2);
  });

  it('starts the Login trace and computes trace tags only once across re-renders', () => {
    const parentSpan = { id: 'login-parent-span' };
    const spyTrace = jest
      .spyOn(traceObj, 'trace')
      .mockImplementation((request) =>
        request.name === traceObj.TraceName.Login ? parentSpan : undefined,
      );
    const spyGetTraceTags = jest.spyOn(sentryTagsObj, 'getTraceTags');

    const { getByTestId } = renderWithProvider(<Login />);
    const passwordInput = getByTestId(LoginViewSelectors.PASSWORD_INPUT);
    ['p', 'pa', 'pas', 'pass', 'passw', 'passwo'].forEach((value) =>
      fireEvent.changeText(passwordInput, value),
    );

    const loginTraceCalls = spyTrace.mock.calls.filter(
      ([request]) => request.name === traceObj.TraceName.Login,
    );
    expect(loginTraceCalls).toHaveLength(1);
    expect(spyGetTraceTags).toHaveBeenCalledTimes(1);
    expect(spyTrace).toHaveBeenCalledWith(
      expect.objectContaining({
        name: traceObj.TraceName.LoginUserInteraction,
        parentContext: parentSpan,
      }),
    );
  });

  it('starts the Login trace only once even when trace returns no context', () => {
    const spyTrace = jest
      .spyOn(traceObj, 'trace')
      .mockImplementation(() => undefined);

    const { getByTestId } = renderWithProvider(<Login />);
    const passwordInput = getByTestId(LoginViewSelectors.PASSWORD_INPUT);
    ['a', 'ab', 'abc'].forEach((value) =>
      fireEvent.changeText(passwordInput, value),
    );

    expect(
      spyTrace.mock.calls.filter(
        ([request]) => request.name === traceObj.TraceName.Login,
      ),
    ).toHaveLength(1);
  });
});
