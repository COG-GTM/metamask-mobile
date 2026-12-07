/* eslint-disable no-console */
import { getFixturesServerPort } from './utils';
// eslint-disable-next-line import/no-nodejs-modules
import type { Server } from 'http';
import { isObject, mapValues } from 'lodash';

// koa ships no type declarations and @types/koa is not installed
interface KoaContext {
  method: string;
  path: string;
  body: unknown;
  set(field: string, value: string): void;
}
interface KoaApp {
  use(middleware: (ctx: KoaContext) => Promise<void>): KoaApp;
  listen(options: { host: string; port: number; exclusive: boolean }): Server;
}
// eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports, import/no-commonjs
const Koa: new () => KoaApp = require('koa');

interface ContractRegistry {
  getContractAddress(contractName: string): unknown;
}

const CURRENT_STATE_KEY = '__CURRENT__';
const DEFAULT_STATE_KEY = '__DEFAULT__';

const FIXTURE_SERVER_HOST = 'localhost';
export const DEFAULT_FIXTURE_SERVER_PORT = 12345;

const fixtureSubstitutionPrefix = '__FIXTURE_SUBSTITUTION__';
const CONTRACT_KEY = 'CONTRACT';
const fixtureSubstitutionCommands = {
  currentDateInMilliseconds: 'currentDateInMilliseconds',
};

/**
 * Perform substitutions on a single piece of state.
 *
 * @param partialState - The piece of state to perform substitutions on.
 * @param contractRegistry - The smart contract registry.
 * @returns The partial state with substitutions performed.
 */
function performSubstitution(
  partialState: unknown,
  contractRegistry?: ContractRegistry,
): unknown {
  if (Array.isArray(partialState)) {
    return partialState.map((item) =>
      performSubstitution(item, contractRegistry),
    );
  } else if (isObject(partialState)) {
    return mapValues(partialState, (item) =>
      performSubstitution(item, contractRegistry),
    );
  } else if (
    typeof partialState === 'string' &&
    partialState.startsWith(fixtureSubstitutionPrefix)
  ) {
    const substitutionCommand = partialState.substring(
      fixtureSubstitutionPrefix.length,
    );
    if (
      substitutionCommand ===
      fixtureSubstitutionCommands.currentDateInMilliseconds
    ) {
      return new Date().getTime();
    } else if (partialState.includes(CONTRACT_KEY)) {
      const contract = partialState.split(CONTRACT_KEY).pop();
      return (contractRegistry as ContractRegistry).getContractAddress(
        contract as string,
      );
    }
    throw new Error(`Unknown substitution command: ${substitutionCommand}`);
  }
  return partialState;
}

/**
 * Substitute values in the state fixture.
 *
 * @param rawState - The state fixture.
 * @param contractRegistry - The smart contract registry.
 * @returns The state fixture with substitutions performed.
 */
function performStateSubstitutions(
  rawState: object,
  contractRegistry?: ContractRegistry,
) {
  return mapValues(rawState, (item) =>
    performSubstitution(item, contractRegistry),
  );
}

class FixtureServer {
  _app: KoaApp;
  _stateMap: Map<string, unknown>;
  _server?: Server;

  constructor() {
    this._app = new Koa();
    this._stateMap = new Map<string, unknown>([
      [DEFAULT_STATE_KEY, Object.create(null)],
    ]);

    this._app.use(async (ctx) => {
      // Middleware to handle requests
      ctx.set('Access-Control-Allow-Origin', '*');
      ctx.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      ctx.set(
        'Access-Control-Allow-Headers',
        'Origin, X-Requested-With, Content-Type, Accept',
      );
      // Check if it's a request for the current state
      if (this._isStateRequest(ctx)) {
        ctx.body = this._stateMap.get(CURRENT_STATE_KEY);
      }
    });
  }

  // Start the fixture server
  async start(): Promise<unknown> {
    const options = {
      host: FIXTURE_SERVER_HOST,
      port: getFixturesServerPort(),
      exclusive: true,
    };

    return new Promise((resolve, reject) => {
      console.log('Starting fixture server...');
      const server = this._app.listen(options);
      this._server = server;
      server.once('error', reject);
      server.once('listening', resolve);
    });
  }
  // Stop the fixture server
  async stop(): Promise<void> {
    const server = this._server;
    if (!server) {
      return;
    }

    await new Promise((resolve, reject) => {
      console.log('Stopping fixture server...');
      server.close();
      server.once('error', reject);
      server.once('close', resolve);
      this._server = undefined;
    });
  }
  // Load JSON state into the server
  loadJsonState(rawState: object, contractRegistry?: ContractRegistry): void {
    console.log('Loading JSON state...');
    const state = performStateSubstitutions(rawState, contractRegistry);
    this._stateMap.set(CURRENT_STATE_KEY, state);
    console.log('JSON state loaded');
  }
  // Check if the request is for the current state
  _isStateRequest(ctx: KoaContext): boolean {
    return ctx.method === 'GET' && ctx.path === '/state.json';
  }
}

export default FixtureServer;
