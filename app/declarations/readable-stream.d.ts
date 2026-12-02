// readable-stream@2 ships no type declarations; it mirrors Node's `stream` API.
declare module 'readable-stream' {
  // eslint-disable-next-line import/no-nodejs-modules
  export { Duplex } from 'stream';
}
