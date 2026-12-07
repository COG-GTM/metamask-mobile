/* eslint-disable no-console */
import { getLocal, Headers as MockttpHeaders, Mockttp } from 'mockttp';
import portfinder from 'portfinder';
import _ from 'lodash';
// eslint-disable-next-line @typescript-eslint/no-shadow
import { device } from 'detox';

export interface MockEvent {
  urlEndpoint: string;
  response?: unknown;
  responseCode: number;
  requestBody?: object;
}

export type MockEventsByMethod = Record<string, MockEvent[] | undefined>;

/**
 * Utility function to handle direct fetch requests
 * @param url - The URL to fetch from
 * @param method - The HTTP method
 * @param headers - Request headers
 * @param requestBody - The request body
 * @returns Response object
 */
const handleDirectFetch = async (
  url: string,
  method: string,
  headers: MockttpHeaders,
  requestBody?: string,
): Promise<{ statusCode: number; body: string }> => {
  try {
    const response = await global.fetch(url, {
      method,
      headers: headers as Record<string, string>,
      body: ['POST', 'PUT', 'PATCH'].includes(method) ? requestBody : undefined,
    });

    const responseBody = await response.text();
    return {
      statusCode: response.status,
      body: responseBody,
    };
  } catch (error) {
    console.error('Error forwarding request:', url);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to forward request' }),
    };
  }
};

/**
 * Starts the mock server and sets up mock events.
 *
 * @param events - The events to mock, organised by method.
 * @param port - Optional port number. If not provided, a free port will be used.
 * @returns Resolves to the running mock server.
 */
export const startMockServer = async (
  events: MockEventsByMethod,
  port?: number,
): Promise<Mockttp> => {
  const mockServer = getLocal();
  port = port || (await portfinder.getPortPromise());

  await mockServer.start(port);
  console.log(`Mockttp server running at http://localhost:${port}`);

  await mockServer
    .forGet('/health-check')
    .thenReply(200, 'Mock server is running');

  // Handle all /proxy requests
  await mockServer
    .forAnyRequest()
    .matching((request) => request.path.startsWith('/proxy'))
    .thenCallback(async (request) => {
      const urlEndpoint = new URL(request.url).searchParams.get('url');
      const method = request.method;

      // Find matching mock event
      const methodEvents = events[method] || [];
      const matchingEvent = methodEvents.find(
        (event) => event.urlEndpoint === urlEndpoint,
      );

      if (matchingEvent) {
        console.log(`Mocking ${method} request to: ${urlEndpoint}`);
        console.log(`Response status: ${matchingEvent.responseCode}`);
        console.log('Response:', matchingEvent.response);

        // For POST requests, verify the request body if specified
        if (method === 'POST' && matchingEvent.requestBody) {
          const requestBodyJson = await request.body.getJson();

          // Ensure both objects exist before comparison
          if (!requestBodyJson || !matchingEvent.requestBody) {
            console.log('Request body validation failed: Missing request body');
            return {
              statusCode: 400,
              body: JSON.stringify({ error: 'Missing request body' }),
            };
          }

          // We don't use _.isEqual because we want to ignore extra fields in the request body
          const matches = _.isMatch(requestBodyJson, matchingEvent.requestBody);

          if (!matches) {
            console.log('Request body validation failed:');
            console.log(
              'Expected:',
              JSON.stringify(matchingEvent.requestBody, null, 2),
            );
            console.log('Received:', JSON.stringify(requestBodyJson, null, 2));
            console.log(
              'Differences:',
              JSON.stringify(
                _.differenceWith(
                  [requestBodyJson],
                  [matchingEvent.requestBody],
                  _.isEqual,
                ),
                null,
                2,
              ),
            );

            return {
              statusCode: 404,
              body: JSON.stringify({
                error: 'Request body validation failed',
                expected: matchingEvent.requestBody,
                received: requestBodyJson,
              }),
            };
          }
        }

        return {
          statusCode: matchingEvent.responseCode,
          body: JSON.stringify(matchingEvent.response),
        };
      }

      // If no matching mock found, pass through to actual endpoint
      const updatedUrl =
        device.getPlatform() === 'android'
          ? (urlEndpoint as string).replace('localhost', '127.0.0.1')
          : (urlEndpoint as string);

      return handleDirectFetch(
        updatedUrl,
        method,
        request.headers,
        method === 'POST' ? await request.body.getText() : undefined,
      );
    });

  // In case any other requests are made, pass them through to the actual endpoint
  await mockServer
    .forUnmatchedRequest()
    .thenCallback(async (request) =>
      handleDirectFetch(
        request.url,
        request.method,
        request.headers,
        await request.body.getText(),
      ),
    );

  return mockServer;
};

/**
 * Stops the mock server.
 * @param mockServer - The running mock server.
 */
export const stopMockServer = async (mockServer: Mockttp): Promise<void> => {
  await mockServer.stop();
  console.log('Mock server shutting down');
};
