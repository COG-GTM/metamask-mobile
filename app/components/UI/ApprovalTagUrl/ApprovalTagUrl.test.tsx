import React from 'react';
import renderWithProvider from '../../../util/test/renderWithProvider';
import ApprovalTagUrl, { APPROVAL_TAG_URL_ORIGIN_PILL } from './ApprovalTagUrl';
import { backgroundState } from '../../../util/test/initial-root-state';
import { INTERNAL_ORIGINS } from '../../../constants/transaction';

const ADDRESS_MOCK = '0x1234567890abcdef1234567890abcdef12345678';
const DOMAIN_MOCK = 'metamask.github.io';

const mockInitialState = {
  settings: {},
  engine: {
    backgroundState: {
      ...backgroundState,
      PreferencesController: {
        selectedAddress: ADDRESS_MOCK,
      },
    },
  },
};

describe('ApprovalTagUrl', () => {
  it('renders correctly', () => {
    const { toJSON, getByTestId } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin={DOMAIN_MOCK}
        sdkDappMetadata={{ url: '', icon: '' }}
      />,
      { state: mockInitialState },
    );

    expect(toJSON()).toMatchSnapshot();
    expect(getByTestId(APPROVAL_TAG_URL_ORIGIN_PILL)).toBeDefined();
  });

  it('does not render when origin is an internal origin', () => {
    const { queryByTestId } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin={INTERNAL_ORIGINS[0]}
        sdkDappMetadata={{ url: '', icon: '' }}
      />,
      { state: mockInitialState },
    );

    expect(queryByTestId(APPROVAL_TAG_URL_ORIGIN_PILL)).toBeNull();
  });

  it('renders origin when only origin is provided', () => {
    const { toJSON, getByTestId } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin={DOMAIN_MOCK}
        sdkDappMetadata={{ url: '', icon: '' }}
      />,
      { state: mockInitialState },
    );

    expect(toJSON()).toMatchSnapshot();
    expect(getByTestId(APPROVAL_TAG_URL_ORIGIN_PILL)).toBeDefined();
  });

  it('labels the request with the transaction origin, not a browser tab url', () => {
    const spoofedTabUrl = { url: 'https://trusted-exchange.example' };
    const { getByText, queryByText } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin="evil.example"
        {...(spoofedTabUrl as object)}
      />,
      { state: mockInitialState },
    );

    expect(getByText('https://evil.example')).toBeDefined();
    expect(queryByText('https://trusted-exchange.example')).toBeNull();
  });

  it('labels WalletConnect v1 requests with the peer host', () => {
    const { getByText } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin="wc::https://wc-dapp.example/app"
      />,
      { state: mockInitialState },
    );

    expect(getByText('https://wc-dapp.example')).toBeDefined();
  });

  it('labels SDK requests with the dapp metadata bound to the origin', () => {
    const { getByText } = renderWithProvider(
      <ApprovalTagUrl
        from={ADDRESS_MOCK}
        origin="b3f5e4c2-sdk-channel-id"
        sdkDappMetadata={{ url: 'https://sdk-dapp.example', icon: '' }}
      />,
      { state: mockInitialState },
    );

    expect(getByText('https://sdk-dapp.example')).toBeDefined();
  });
});
