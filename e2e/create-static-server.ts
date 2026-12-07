/* eslint-disable import/no-nodejs-modules */
import http from 'http';
import path from 'path';

// serve-handler ships no type declarations
type ServeHandler = (
  request: http.IncomingMessage,
  response: http.ServerResponse,
  config: { directoryListing: boolean; public: string },
) => Promise<void>;
// eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports, import/no-commonjs
const serveHandler: ServeHandler = require('serve-handler');

const createStaticServer = function (rootDirectory: string): http.Server {
  return http.createServer((request, response) => {
    if (request.url?.startsWith('/node_modules/')) {
      request.url = request.url.substr(14);
      return serveHandler(request, response, {
        directoryListing: false,
        public: path.resolve('./node_modules'),
      });
    }
    return serveHandler(request, response, {
      directoryListing: false,
      public: rootDirectory,
    });
  });
};

export default createStaticServer;
