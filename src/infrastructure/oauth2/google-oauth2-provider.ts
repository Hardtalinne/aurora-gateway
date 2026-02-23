import { ApplicationError } from '../../application/errors/application-error.js';
import type {
  OAuth2AuthorizationUrlInput,
  OAuth2ExchangeCodeInput,
  OAuth2Provider,
  OAuth2UserProfile,
} from '../../application/ports/oauth2-provider.js';

interface GoogleOAuth2ProviderConfig {
  clientId: string;
  clientSecret: string;
}

interface GoogleTokenResponse {
  access_token: string;
}

interface GoogleUserInfoResponse {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
}

export class GoogleOAuth2Provider implements OAuth2Provider {
  public readonly name = 'google' as const;

  constructor(private readonly config: GoogleOAuth2ProviderConfig) { }

  public getAuthorizationUrl(input: OAuth2AuthorizationUrlInput): string {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');

    url.searchParams.set('client_id', this.config.clientId);
    url.searchParams.set('redirect_uri', input.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', input.state);
    url.searchParams.set('code_challenge', input.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('prompt', 'select_account');

    return url.toString();
  }

  public async exchangeCodeForProfile(input: OAuth2ExchangeCodeInput): Promise<OAuth2UserProfile> {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        code: input.code,
        grant_type: 'authorization_code',
        redirect_uri: input.redirectUri,
        code_verifier: input.codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      throw new ApplicationError('Failed to exchange OAuth2 code', 'OAUTH2_CODE_EXCHANGE_FAILED', 401);
    }

    const tokenData = await tokenResponse.json() as GoogleTokenResponse;

    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: {
        authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!profileResponse.ok) {
      throw new ApplicationError('Failed to fetch OAuth2 profile', 'OAUTH2_PROFILE_FETCH_FAILED', 401);
    }

    const profile = await profileResponse.json() as GoogleUserInfoResponse;

    if (!profile.email) {
      throw new ApplicationError('OAuth2 profile email is required', 'OAUTH2_PROFILE_INVALID', 401);
    }

    return {
      provider: this.name,
      providerUserId: profile.sub,
      email: profile.email.toLowerCase(),
      emailVerified: profile.email_verified,
      displayName: profile.name,
    };
  }
}
