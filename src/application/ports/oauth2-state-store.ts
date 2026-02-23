import type { OAuth2ProviderName } from './oauth2-provider.js';

export interface OAuth2StateData {
  provider: OAuth2ProviderName;
  codeVerifier: string;
  expiresAt: Date;
}

export interface OAuth2StateStore {
  save(state: string, data: OAuth2StateData): Promise<void>;
  consume(state: string): Promise<OAuth2StateData | null>;
}
