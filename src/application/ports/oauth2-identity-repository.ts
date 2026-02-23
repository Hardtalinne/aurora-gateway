import type { OAuth2ProviderName } from './oauth2-provider.js';

export interface OAuth2Identity {
  provider: OAuth2ProviderName;
  providerUserId: string;
  userId: string;
  email: string;
}

export interface OAuth2IdentityRepository {
  findByProviderAccount(provider: OAuth2ProviderName, providerUserId: string): Promise<OAuth2Identity | null>;
  findByUserProvider(userId: string, provider: OAuth2ProviderName): Promise<OAuth2Identity | null>;
  upsert(identity: OAuth2Identity): Promise<void>;
}