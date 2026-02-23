export type OAuth2ProviderName = 'google' | 'github';

export interface OAuth2UserProfile {
  provider: OAuth2ProviderName;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
}

export interface OAuth2AuthorizationUrlInput {
  state: string;
  codeChallenge: string;
  redirectUri: string;
}

export interface OAuth2ExchangeCodeInput {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}

export interface OAuth2Provider {
  readonly name: OAuth2ProviderName;
  getAuthorizationUrl(input: OAuth2AuthorizationUrlInput): string;
  exchangeCodeForProfile(input: OAuth2ExchangeCodeInput): Promise<OAuth2UserProfile>;
}
