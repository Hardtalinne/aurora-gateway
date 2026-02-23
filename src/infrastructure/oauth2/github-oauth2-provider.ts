import { ApplicationError } from '../../application/errors/application-error.js';
import type {
  OAuth2AuthorizationUrlInput,
  OAuth2ExchangeCodeInput,
  OAuth2Provider,
  OAuth2UserProfile,
} from '../../application/ports/oauth2-provider.js';

interface GitHubOAuth2ProviderConfig {
  clientId: string;
  clientSecret: string;
}

interface GitHubTokenResponse {
  access_token: string;
}

interface GitHubUserResponse {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
}

interface GitHubEmailResponse {
  email: string;
  verified: boolean;
  primary: boolean;
}

export class GitHubOAuth2Provider implements OAuth2Provider {
  public readonly name = 'github' as const;

  constructor(private readonly config: GitHubOAuth2ProviderConfig) { }

  public getAuthorizationUrl(input: OAuth2AuthorizationUrlInput): string {
    const url = new URL('https://github.com/login/oauth/authorize');

    url.searchParams.set('client_id', this.config.clientId);
    url.searchParams.set('redirect_uri', input.redirectUri);
    url.searchParams.set('scope', 'read:user user:email');
    url.searchParams.set('state', input.state);
    url.searchParams.set('code_challenge', input.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');

    return url.toString();
  }

  public async exchangeCodeForProfile(input: OAuth2ExchangeCodeInput): Promise<OAuth2UserProfile> {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        code: input.code,
        redirect_uri: input.redirectUri,
        code_verifier: input.codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      throw new ApplicationError('Failed to exchange OAuth2 code', 'OAUTH2_CODE_EXCHANGE_FAILED', 401);
    }

    const tokenData = await tokenResponse.json() as GitHubTokenResponse;

    const profileResponse = await fetch('https://api.github.com/user', {
      headers: {
        authorization: `Bearer ${tokenData.access_token}`,
        accept: 'application/vnd.github+json',
      },
    });

    if (!profileResponse.ok) {
      throw new ApplicationError('Failed to fetch OAuth2 profile', 'OAUTH2_PROFILE_FETCH_FAILED', 401);
    }

    const profile = await profileResponse.json() as GitHubUserResponse;
    const email = profile.email ?? await this.fetchPrimaryEmail(tokenData.access_token);

    if (!email) {
      throw new ApplicationError('OAuth2 profile email is required', 'OAUTH2_PROFILE_INVALID', 401);
    }

    return {
      provider: this.name,
      providerUserId: String(profile.id),
      email: email.toLowerCase(),
      emailVerified: true,
      displayName: profile.name ?? profile.login,
    };
  }

  private async fetchPrimaryEmail(accessToken: string): Promise<string | null> {
    const response = await fetch('https://api.github.com/user/emails', {
      headers: {
        authorization: `Bearer ${accessToken}`,
        accept: 'application/vnd.github+json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const emails = await response.json() as GitHubEmailResponse[];
    const primary = emails.find((item) => item.primary && item.verified) ?? emails.find((item) => item.verified);

    return primary?.email ?? null;
  }
}
