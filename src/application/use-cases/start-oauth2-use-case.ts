import { createHash, randomBytes } from 'node:crypto';

import { ApplicationError } from '../errors/application-error.js';
import type { OAuth2Provider, OAuth2ProviderName } from '../ports/oauth2-provider.js';
import type { OAuth2StateStore } from '../ports/oauth2-state-store.js';

const OAUTH2_STATE_TTL_MS = 5 * 60 * 1000;

export interface StartOAuth2Input {
  provider: OAuth2ProviderName;
}

export interface StartOAuth2Output {
  authorizationUrl: string;
}

export class StartOAuth2UseCase {
  constructor(
    private readonly providers: ReadonlyMap<OAuth2ProviderName, OAuth2Provider>,
    private readonly stateStore: OAuth2StateStore,
    private readonly callbackBaseUrl: string,
    private readonly callbackBaseAllowlist: readonly string[],
  ) { }

  public async execute(input: StartOAuth2Input): Promise<StartOAuth2Output> {
    const provider = this.providers.get(input.provider);

    if (!provider) {
      throw new ApplicationError('OAuth provider is not available', 'OAUTH2_PROVIDER_UNAVAILABLE', 400);
    }

    const state = randomBytes(24).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    const redirectUri = this.getProviderRedirectUri(input.provider);

    this.assertRedirectAllowed(redirectUri);

    await this.stateStore.save(state, {
      provider: input.provider,
      codeVerifier,
      expiresAt: new Date(Date.now() + OAUTH2_STATE_TTL_MS),
    });

    return {
      authorizationUrl: provider.getAuthorizationUrl({
        state,
        codeChallenge,
        redirectUri,
      }),
    };
  }

  private getProviderRedirectUri(provider: OAuth2ProviderName): string {
    return `${this.callbackBaseUrl.replace(/\/$/, '')}/v1/auth/oauth2/${provider}/callback`;
  }

  private assertRedirectAllowed(redirectUri: string): void {
    if (this.callbackBaseAllowlist.length === 0) {
      throw new ApplicationError('OAuth2 redirect allowlist is empty', 'OAUTH2_REDIRECT_NOT_ALLOWED', 400);
    }

    const redirectOrigin = new URL(redirectUri).origin;
    const isAllowed = this.callbackBaseAllowlist.some((allowedBaseUrl) => {
      const allowedOrigin = new URL(allowedBaseUrl).origin;
      return allowedOrigin === redirectOrigin;
    });

    if (!isAllowed) {
      throw new ApplicationError('OAuth2 redirect URI is not allowed', 'OAUTH2_REDIRECT_NOT_ALLOWED', 400);
    }
  }
}
