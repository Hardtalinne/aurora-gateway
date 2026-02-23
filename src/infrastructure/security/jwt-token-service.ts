import { randomUUID } from 'node:crypto';

import { exportJWK, generateKeyPair, jwtVerify, SignJWT } from 'jose';

import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  TokenService,
  ValidatedAccessToken,
} from '../../application/ports/token-service.js';

type JoseKeyPair = Awaited<ReturnType<typeof generateKeyPair>>;

interface SigningKeyPair {
  publicKey: JoseKeyPair['publicKey'];
  privateKey: JoseKeyPair['privateKey'];
  kid: string;
}

export class JwtTokenService implements TokenService {
  private readonly keyPairPromise: Promise<SigningKeyPair>;

  constructor(
    private readonly accessTokenTtlInSeconds: number,
    private readonly refreshTokenTtlInSeconds: number,
  ) {
    this.keyPairPromise = this.generateSigningKeyPair();
  }

  private async generateSigningKeyPair(): Promise<SigningKeyPair> {
    const { publicKey, privateKey } = await generateKeyPair('RS256');

    return {
      publicKey,
      privateKey,
      kid: randomUUID(),
    };
  }

  public async generateAccessToken(payload: AccessTokenPayload): Promise<string> {
    const { privateKey, kid } = await this.keyPairPromise;

    return new SignJWT({
      jti: randomUUID(),
      email: payload.email,
      roles: payload.roles,
    })
      .setProtectedHeader({ alg: 'RS256', kid })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.accessTokenTtlInSeconds}s`)
      .sign(privateKey);
  }

  public async generateRefreshToken(payload: RefreshTokenPayload): Promise<string> {
    const { privateKey, kid } = await this.keyPairPromise;

    return new SignJWT({})
      .setProtectedHeader({ alg: 'RS256', kid })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.refreshTokenTtlInSeconds}s`)
      .sign(privateKey);
  }

  public async verifyAccessToken(token: string): Promise<ValidatedAccessToken> {
    const { publicKey } = await this.keyPairPromise;

    const { payload } = await jwtVerify(token, publicKey, {
      algorithms: ['RS256'],
    });

    const email = typeof payload.email === 'string' ? payload.email : '';

    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((role): role is string => typeof role === 'string')
      : [];

    const jti = typeof payload.jti === 'string' ? payload.jti : '';

    return {
      sub: payload.sub ?? '',
      jti,
      email,
      roles,
      iat: Number(payload.iat ?? 0),
      exp: Number(payload.exp ?? 0),
    };
  }

  public async getJwks(): Promise<{ keys: Array<Record<string, unknown>> }> {
    const { publicKey, kid } = await this.keyPairPromise;
    const jwk = await exportJWK(publicKey);

    return {
      keys: [
        {
          ...jwk,
          use: 'sig',
          alg: 'RS256',
          kid,
        },
      ],
    };
  }
}
