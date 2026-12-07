import nock from 'nock';

export const gasApiDown = (): nock.Scope => {
  // nock accepts WHATWG URL objects at runtime; its typings only list the legacy url.Url.
  const mockServer = nock(
    new URL('https://gas.api.cx.metamask.io') as unknown as Parameters<
      typeof nock
    >[0],
  )
    .persist()
    .get('/networks/1/suggestedGasFees')
    .reply(500);
  return mockServer;
};

export const cleanAllMocks = (): void => {
  nock.cleanAll();
};
