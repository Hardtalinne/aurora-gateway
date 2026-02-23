import { SignJWT, jwtVerify } from 'jose';

import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  TokenService,
  ValidatedAccessToken,
} from '../../application/ports/token-service.js';

export class JwtTokenService implements TokenService {
  private readonly secret: Uint8Array;

  constructor(
    secret: string,
    private readonly accessTokenTtlInSeconds: number,
    private readonly refreshTokenTtlInSeconds: number,
  ) {
    this.secret = new TextEncoder().encode(secret);
  }

  public async generateAccessToken(payload: AccessTokenPayload): Promise<string> {
    return new SignJWT({
      email: payload.email,
      roles: payload.roles,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.accessTokenTtlInSeconds}s`)
      .sign(this.secret);
  }

  public async generateRefreshToken(payload: RefreshTokenPayload): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.refreshTokenTtlInSeconds}s`)
      .sign(this.secret);
  }

  public async verifyAccessToken(token: string): Promise<ValidatedAccessToken> {
    const { payload } = await jwtVerify(token, this.secret, {
      algorithms: ['HS256'],
    });

    const email = typeof payload.email === 'string' ? payload.email : '';

    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((role): role is string => typeof role === 'string')
      : [];

    return {
      sub: payload.sub ?? '',
      email,
      roles,
      iat: Number(payload.iat ?? 0),
      exp: Number(payload.exp ?? 0),
    };
  }
}
