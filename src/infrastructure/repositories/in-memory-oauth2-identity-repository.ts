import type {
  OAuth2Identity,
  OAuth2IdentityRepository,
} from '../../application/ports/oauth2-identity-repository.js';
import type { OAuth2ProviderName } from '../../application/ports/oauth2-provider.js';

function buildIdentityKey(provider: OAuth2ProviderName, providerUserId: string): string {
  return `${provider}:${providerUserId}`;
}

export class InMemoryOAuth2IdentityRepository implements OAuth2IdentityRepository {
  private readonly identities = new Map<string, OAuth2Identity>();

  public findByProviderAccount(provider: OAuth2ProviderName, providerUserId: string): Promise<OAuth2Identity | null> {
    const key = buildIdentityKey(provider, providerUserId);

    return Promise.resolve(this.identities.get(key) ?? null);
  }

  public upsert(identity: OAuth2Identity): Promise<void> {
    const key = buildIdentityKey(identity.provider, identity.providerUserId);
    this.identities.set(key, identity);

    return Promise.resolve();
  }
}