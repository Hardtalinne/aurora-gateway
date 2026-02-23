import { DomainError } from '../errors/domain-error.js';
import { TokenId } from '../value-objects/token-id.js';
import { UserId } from '../value-objects/user-id.js';

export interface RefreshTokenProps {
  id: TokenId;
  userId: UserId;
  token: string;
  clientFingerprintHash: string;
  expiresAt: Date;
  revokedAt?: Date;
}

export class RefreshToken {
  private constructor(private props: RefreshTokenProps) { }

  public static issue(params: {
    userId: string;
    token: string;
    clientFingerprintHash: string;
    ttlInSeconds: number;
  }): RefreshToken {
    if (params.ttlInSeconds <= 0) {
      throw new DomainError('Refresh token TTL must be greater than zero', 'INVALID_REFRESH_TOKEN_TTL');
    }

    if (!params.token.trim()) {
      throw new DomainError('Refresh token value cannot be empty', 'INVALID_REFRESH_TOKEN');
    }

    if (!params.clientFingerprintHash.trim()) {
      throw new DomainError('Refresh token fingerprint cannot be empty', 'INVALID_REFRESH_TOKEN_FINGERPRINT');
    }

    return new RefreshToken({
      id: TokenId.generate(),
      userId: UserId.create(params.userId),
      token: params.token,
      clientFingerprintHash: params.clientFingerprintHash,
      expiresAt: new Date(Date.now() + params.ttlInSeconds * 1000),
    });
  }

  public static rehydrate(props: RefreshTokenProps): RefreshToken {
    return new RefreshToken(props);
  }

  public get id(): string {
    return this.props.id.value;
  }

  public get userId(): string {
    return this.props.userId.value;
  }

  public get token(): string {
    return this.props.token;
  }

  public get clientFingerprintHash(): string {
    return this.props.clientFingerprintHash;
  }

  public get expiresAt(): Date {
    return this.props.expiresAt;
  }

  public get revokedAt(): Date | undefined {
    return this.props.revokedAt;
  }

  public revoke(): void {
    this.props.revokedAt = new Date();
  }

  public isRevoked(): boolean {
    return Boolean(this.props.revokedAt);
  }

  public isExpired(referenceDate = new Date()): boolean {
    return this.props.expiresAt.getTime() <= referenceDate.getTime();
  }

  public isActive(referenceDate = new Date()): boolean {
    return !this.isRevoked() && !this.isExpired(referenceDate);
  }

  public matchesFingerprintHash(fingerprintHash: string): boolean {
    return this.props.clientFingerprintHash === fingerprintHash;
  }
}
