import { randomUUID } from 'node:crypto';

import { decodeProtectedHeader, exportJWK, generateKeyPair, jwtVerify, SignJWT } from 'jose';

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
  createdAt: number;
}

export class JwtTokenService implements TokenService {
  private keyRingPromise: Promise<SigningKeyPair[]>;
  private rotationPromise: Promise<void> | null = null;
  private readonly keyRetentionInSeconds: number;

  constructor(
    private readonly accessTokenTtlInSeconds: number,
    private readonly refreshTokenTtlInSeconds: number,
    private readonly keyRotationIntervalInSeconds: number,
  ) {
    this.keyRingPromise = this.generateSigningKeyPair().then((keyPair) => [keyPair]);
    this.keyRetentionInSeconds = Math.max(this.accessTokenTtlInSeconds, this.refreshTokenTtlInSeconds);
  }

  private async generateSigningKeyPair(): Promise<SigningKeyPair> {
    const { publicKey, privateKey } = await generateKeyPair('RS256');

    return {
      publicKey,
      privateKey,
      kid: randomUUID(),
      createdAt: Date.now(),
    };
  }

  private async ensureActiveKeyIsFresh(): Promise<void> {
    const keyRing = await this.keyRingPromise;
    const activeKey = keyRing[keyRing.length - 1];

    if (!activeKey) {
      return;
    }

    const rotationWindowInMs = this.keyRotationIntervalInSeconds * 1000;
    const shouldRotate = Date.now() - activeKey.createdAt >= rotationWindowInMs;

    if (!shouldRotate) {
      return;
    }

    if (!this.rotationPromise) {
      this.rotationPromise = (async () => {
        const currentKeyRing = await this.keyRingPromise;
        const newKey = await this.generateSigningKeyPair();
        const retentionCutoff = Date.now() - this.keyRetentionInSeconds * 1000;

        const retainedKeys = currentKeyRing.filter((key) => key.createdAt >= retentionCutoff);

        this.keyRingPromise = Promise.resolve([...retainedKeys, newKey]);
      })().finally(() => {
        this.rotationPromise = null;
      });
    }

    await this.rotationPromise;
  }

  private async getActiveKey(): Promise<SigningKeyPair> {
    await this.ensureActiveKeyIsFresh();
    const keyRing = await this.keyRingPromise;
    const activeKey = keyRing[keyRing.length - 1];

    if (!activeKey) {
      throw new Error('Signing key is not available');
    }

    return activeKey;
  }

  public async generateAccessToken(payload: AccessTokenPayload): Promise<string> {
    const { privateKey, kid } = await this.getActiveKey();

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
    const { privateKey, kid } = await this.getActiveKey();

    return new SignJWT({})
      .setProtectedHeader({ alg: 'RS256', kid })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.refreshTokenTtlInSeconds}s`)
      .sign(privateKey);
  }

  public async verifyAccessToken(token: string): Promise<ValidatedAccessToken> {
    await this.ensureActiveKeyIsFresh();
    const keyRing = await this.keyRingPromise;
    const protectedHeader = decodeProtectedHeader(token);
    const kid = typeof protectedHeader.kid === 'string' ? protectedHeader.kid : '';
    const matchingKey = keyRing.find((keyPair) => keyPair.kid === kid);

    if (!matchingKey) {
      throw new Error('Token signing key not found');
    }

    const { payload } = await jwtVerify(token, matchingKey.publicKey, {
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
    await this.ensureActiveKeyIsFresh();
    const keyRing = await this.keyRingPromise;

    const keys = await Promise.all(
      keyRing.map(async ({ publicKey, kid }) => {
        const jwk = await exportJWK(publicKey);

        return {
          ...jwk,
          use: 'sig',
          alg: 'RS256',
          kid,
        };
      }),
    );

    return { keys };
  }
}
