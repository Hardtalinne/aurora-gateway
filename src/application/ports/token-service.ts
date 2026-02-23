export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: string[];
}

export interface RefreshTokenPayload {
  sub: string;
}

export interface ValidatedAccessToken {
  sub: string;
  jti: string;
  email: string;
  roles: string[];
  exp: number;
  iat: number;
}

export interface TokenService {
  generateAccessToken(payload: AccessTokenPayload): Promise<string>;
  generateRefreshToken(payload: RefreshTokenPayload): Promise<string>;
  verifyAccessToken(token: string): Promise<ValidatedAccessToken>;
  getJwks(): Promise<{ keys: Array<Record<string, unknown>> }>;
}
