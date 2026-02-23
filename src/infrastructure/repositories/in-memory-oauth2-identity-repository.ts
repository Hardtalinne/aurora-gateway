import type {
  OAuth2Identity,
  OAuth2IdentityRepository,
} from '../../application/ports/oauth2-identity-repository.js';
import type { OAuth2ProviderName } from '../../application/ports/oauth2-provider.js';

function buildIdentityKey(provider: OAuth2ProviderName, providerUserId: string): string {
  return `${provider}:${providerUserId}`;
}

function buildUserProviderKey(userId: string, provider: OAuth2ProviderName): string {
  return `${userId}:${provider}`;
}

export class InMemoryOAuth2IdentityRepository implements OAuth2IdentityRepository {
  private readonly identities = new Map<string, OAuth2Identity>();
  private readonly userProviderIndex = new Map<string, string>();

  public findByProviderAccount(provider: OAuth2ProviderName, providerUserId: string): Promise<OAuth2Identity | null> {
    const key = buildIdentityKey(provider, providerUserId);

    return Promise.resolve(this.identities.get(key) ?? null);
  }

  public findByUserProvider(userId: string, provider: OAuth2ProviderName): Promise<OAuth2Identity | null> {
    const userProviderKey = buildUserProviderKey(userId, provider);
    const identityKey = this.userProviderIndex.get(userProviderKey);

    if (!identityKey) {
      return Promise.resolve(null);
    }

    return Promise.resolve(this.identities.get(identityKey) ?? null);
  }

  public upsert(identity: OAuth2Identity): Promise<void> {
    const key = buildIdentityKey(identity.provider, identity.providerUserId);
    const userProviderKey = buildUserProviderKey(identity.userId, identity.provider);

    const existingIdentityKey = this.userProviderIndex.get(userProviderKey);

    if (existingIdentityKey && existingIdentityKey !== key) {
      this.identities.delete(existingIdentityKey);
    }

    this.identities.set(key, identity);
    this.userProviderIndex.set(userProviderKey, key);

    return Promise.resolve();
  }
}