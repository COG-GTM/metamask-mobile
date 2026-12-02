import axios from 'axios';
import { getFixturesServerPortInApp } from './utils';

// Fixture state is passed straight to `configureStore` and storage values flow
// into StorageWrapper consumers that expect their own concrete types; typing
// these precisely trips TS's instantiation depth limit or forces caller changes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type E2EState = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoredString = any;

const FETCH_TIMEOUT = 40000; // Timeout in milliseconds

// Configure Axios with CORS headers
axios.defaults.headers.common['Access-Control-Allow-Origin'] = '*';
axios.defaults.headers.common['Access-Control-Allow-Methods'] =
  'GET, POST, PUT, DELETE';
axios.defaults.headers.common['Access-Control-Allow-Headers'] =
  'Origin, X-Requested-With, Content-Type, Accept';

interface FixtureResponse {
  status: number;
  data?: {
    state?: E2EState;
    asyncState?: Record<string, string>;
  };
}

const fetchWithTimeout = (url: string): Promise<FixtureResponse> =>
  new Promise((resolve, reject) => {
    axios
      .get(url)
      .then((response) => resolve(response))
      .catch((error) => reject(error));
    setTimeout(() => {
      reject(new Error('Request timeout'));
    }, FETCH_TIMEOUT);
  });

const FIXTURE_SERVER_HOST = 'localhost';
const BROWSERSTACK_LOCALHOST = 'bs-local.com';
const FIXTURE_SERVER_URL = `http://${FIXTURE_SERVER_HOST}:${getFixturesServerPortInApp()}/state.json`;

class ReadOnlyNetworkStore {
  _initialized: boolean;
  _state: E2EState | undefined;
  _asyncState: Record<string, string> | undefined;

  constructor() {
    this._initialized = false;
    this._state = undefined;
    this._asyncState = undefined;
  }

  // Redux Store
  async getState(): Promise<E2EState | undefined> {
    await this._initIfRequired();
    return this._state;
  }

  async setState(state: E2EState): Promise<void> {
    if (!state) {
      throw new Error('MetaMask - updated state is missing');
    }
    await this._initIfRequired();
    this._state = state;
  }

  // Async Storage
  async getString(key: string): Promise<StoredString> {
    await this._initIfRequired();
    const value = (this._asyncState as Record<string, string>)[key];
    return value !== undefined ? value : null;
  }

  async set(key: string, value: string): Promise<void> {
    await this._initIfRequired();
    (this._asyncState as Record<string, string>)[key] = value;
  }

  async delete(key: string): Promise<void> {
    await this._initIfRequired();
    delete (this._asyncState as Record<string, string>)[key];
  }

  async clearAll(): Promise<void> {
    await this._initIfRequired();
    delete this._asyncState;
  }

  async _initIfRequired(): Promise<void> {
    if (!this._initialized) {
      await this._init();
    }
  }

  async _init(): Promise<void> {
    // List of URLs to check for Fixture Server availability.
    // Browserstack requires that the HOST is bs-local.com instead of localhost.
    const urls = [
      FIXTURE_SERVER_URL,
      FIXTURE_SERVER_URL.replace(FIXTURE_SERVER_HOST, BROWSERSTACK_LOCALHOST),
    ];

    try {
      for (const url of urls) {
        try {
          const response = await fetchWithTimeout(url);
          if (response.status === 200) {
            this._state = response.data?.state;
            this._asyncState = response.data?.asyncState;
            return;
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.debug(`Error loading network state from ${url}: '${error}'`);
          // Continue to next URL if this one failed
        }
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.debug(`Error loading network state: '${error}'`);
    } finally {
      this._initialized = true;
    }
  }
}

export default new ReadOnlyNetworkStore();
