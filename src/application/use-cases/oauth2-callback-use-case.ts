import { createHash, randomUUID } from 'node:crypto';

import { RefreshToken } from '../../domain/entities/refresh-token.js';
import { User } from '../../domain/entities/user.js';
import { ApplicationError } from '../errors/application-error.js';
import type { HashService } from '../ports/hash-service.js';
import type { OAuth2IdentityRepository } from '../ports/oauth2-identity-repository.js';
import type { OAuth2Provider, OAuth2ProviderName } from '../ports/oauth2-provider.js';
import type { OAuth2StateStore } from '../ports/oauth2-state-store.js';
import type { RefreshTokenRepository } from '../ports/refresh-token-repository.js';
import type { TokenService } from '../ports/token-service.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface OAuth2CallbackInput {
  provider: OAuth2ProviderName;
  code: string;
  state: string;
  clientIp: string;
  userAgent: string;
}

export interface OAuth2CallbackOutput {
  accessToken: string;
  refreshToken: string;
}

export class OAuth2CallbackUseCase {
  constructor(
    private readonly providers: ReadonlyMap<OAuth2ProviderName, OAuth2Provider>,
    private readonly stateStore: OAuth2StateStore,
    private readonly userRepository: UserRepository,
    private readonly oauth2IdentityRepository: OAuth2IdentityRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: TokenService,
    private readonly hashService: HashService,
    private readonly refreshTokenTtlInSeconds: number,
    private readonly callbackBaseUrl: string,
    private readonly callbackBaseAllowlist: readonly string[],
  ) { }

  public async execute(input: OAuth2CallbackInput): Promise<OAuth2CallbackOutput> {
    const provider = this.providers.get(input.provider);

    if (!provider) {
      throw new ApplicationError('OAuth provider is not available', 'OAUTH2_PROVIDER_UNAVAILABLE', 400);
    }

    const stateData = await this.stateStore.consume(input.state);

    if (!stateData || stateData.provider !== input.provider || stateData.expiresAt.getTime() < Date.now()) {
      throw new ApplicationError('Invalid or expired OAuth state', 'INVALID_OAUTH2_STATE', 401);
    }

    const redirectUri = this.getProviderRedirectUri(input.provider);

    this.assertRedirectAllowed(redirectUri);

    const profile = await provider.exchangeCodeForProfile({
      code: input.code,
      codeVerifier: stateData.codeVerifier,
      redirectUri,
    });

    if (profile.provider !== input.provider) {
      throw new ApplicationError('OAuth2 provider mismatch', 'OAUTH2_PROFILE_INVALID', 401);
    }

    const user = await this.resolveUser(profile.provider, profile.providerUserId, profile.email);

    const accessToken = await this.tokenService.generateAccessToken({
      sub: user.id,
      email: user.email,
      roles: user.roles,
    });

    const refreshTokenValue = await this.tokenService.generateRefreshToken({ sub: user.id });
    const clientFingerprintHash = OAuth2CallbackUseCase.generateClientFingerprintHash(
      input.clientIp,
      input.userAgent,
    );

    const refreshToken = RefreshToken.issue({
      userId: user.id,
      token: refreshTokenValue,
      clientFingerprintHash,
      ttlInSeconds: this.refreshTokenTtlInSeconds,
    });

    await this.refreshTokenRepository.save(refreshToken);

    return {
      accessToken,
      refreshToken: refreshToken.token,
    };
  }

  private static generateClientFingerprintHash(clientIp: string, userAgent: string): string {
    const normalizedIp = clientIp.trim() || 'unknown-ip';
    const normalizedUserAgent = userAgent.trim().toLowerCase() || 'unknown-ua';

    return createHash('sha256').update(`${normalizedIp}|${normalizedUserAgent}`).digest('hex');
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

  private async resolveUser(provider: OAuth2ProviderName, providerUserId: string, email: string): Promise<User> {
    const linkedIdentity = await this.oauth2IdentityRepository.findByProviderAccount(provider, providerUserId);

    if (linkedIdentity) {
      const linkedUser = await this.userRepository.findById(linkedIdentity.userId);

      if (!linkedUser) {
        throw new ApplicationError('OAuth2 identity is linked to missing user', 'OAUTH2_IDENTITY_INVALID', 401);
      }

      await this.oauth2IdentityRepository.upsert({
        provider,
        providerUserId,
        userId: linkedUser.id,
        email,
      });

      return linkedUser;
    }

    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      const existingProviderIdentity = await this.oauth2IdentityRepository.findByUserProvider(existingUser.id, provider);

      if (existingProviderIdentity && existingProviderIdentity.providerUserId !== providerUserId) {
        throw new ApplicationError('OAuth2 identity conflict for user', 'OAUTH2_IDENTITY_CONFLICT', 409);
      }

      await this.oauth2IdentityRepository.upsert({
        provider,
        providerUserId,
        userId: existingUser.id,
        email,
      });

      return existingUser;
    }

    const pseudoPasswordHash = await this.hashService.hash(`oauth2:${randomUUID()}`);

    const newUser = User.create({
      email,
      passwordHash: pseudoPasswordHash,
      roles: ['user'],
    });

    await this.userRepository.save(newUser);
    await this.oauth2IdentityRepository.upsert({
      provider,
      providerUserId,
      userId: newUser.id,
      email,
    });

    return newUser;
  }
}
