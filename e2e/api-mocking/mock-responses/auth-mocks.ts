import { AuthenticationController } from '@metamask/profile-sync-controller';

const AuthMocks = AuthenticationController.Mocks;

interface MockResponse {
  /** The URL endpoint for the mock response */
  urlEndpoint: string;
  /** The mock response data */
  response: unknown;
  /** The HTTP response code */
  responseCode: number;
}

interface AuthMocksByMethod {
  GET: MockResponse[];
  POST: MockResponse[];
}

interface AuthMocksOptions {
  nonceResponse?: ReturnType<typeof AuthMocks.getMockAuthNonceResponse>;
  loginResponse?: ReturnType<typeof AuthMocks.getMockAuthLoginResponse>;
  accessTokenResponse?: ReturnType<
    typeof AuthMocks.getMockAuthAccessTokenResponse
  >;
}

/**
 * Get authentication related mocks with optional custom responses
 * @param options - Configuration options
 * @param options.nonceResponse - Custom nonce response
 * @param options.loginResponse - Custom login response
 * @param options.accessTokenResponse - Custom access token response
 * @returns Authentication mocks organized by HTTP method
 */
export const getAuthMocks = ({
  nonceResponse,
  loginResponse,
  accessTokenResponse,
}: AuthMocksOptions = {}): AuthMocksByMethod => {
  const authNonceResponse =
    nonceResponse || AuthMocks.getMockAuthNonceResponse();
  const authLoginResponse =
    loginResponse || AuthMocks.getMockAuthLoginResponse();
  const authAccessTokenResponse =
    accessTokenResponse || AuthMocks.getMockAuthAccessTokenResponse();

  return {
    GET: [
      {
        urlEndpoint: authNonceResponse.url,
        response: authNonceResponse.response,
        responseCode: 200,
      },
    ],
    POST: [
      {
        urlEndpoint: authLoginResponse.url,
        response: authLoginResponse.response,
        responseCode: 200,
      },
      {
        urlEndpoint: authAccessTokenResponse.url,
        response: authAccessTokenResponse.response,
        responseCode: 200,
      },
    ],
  };
};
