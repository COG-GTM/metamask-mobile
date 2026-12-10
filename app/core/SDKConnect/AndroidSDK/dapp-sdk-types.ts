import { OriginatorInfo } from '@metamask/sdk-communication-layer';

export interface DappClient {
  originatorInfo: OriginatorInfo;
  clientId: string;
  connected: boolean;
  validUntil?: number;
  scheme?: string;
  // Set by the native MessageService when this session id was just bound to the calling app
  newBinding?: boolean;
}

export interface DappConnections {
  [clientId: string]: DappClient;
}
