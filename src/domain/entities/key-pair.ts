import { DomainError } from '../errors/domain-error.js';

export interface KeyPairProps {
  kid: string;
  publicKey: string;
  privateKey: string;
  createdAt: Date;
  isActive: boolean;
}

export class KeyPair {
  private constructor(private props: KeyPairProps) { }

  public static create(params: {
    kid: string;
    publicKey: string;
    privateKey: string;
    createdAt?: Date;
    isActive?: boolean;
  }): KeyPair {
    if (!params.kid.trim()) {
      throw new DomainError('Key id cannot be empty', 'INVALID_KID');
    }

    if (!params.publicKey.trim()) {
      throw new DomainError('Public key cannot be empty', 'INVALID_PUBLIC_KEY');
    }

    if (!params.privateKey.trim()) {
      throw new DomainError('Private key cannot be empty', 'INVALID_PRIVATE_KEY');
    }

    return new KeyPair({
      kid: params.kid,
      publicKey: params.publicKey,
      privateKey: params.privateKey,
      createdAt: params.createdAt ?? new Date(),
      isActive: params.isActive ?? true,
    });
  }

  public get kid(): string {
    return this.props.kid;
  }

  public get publicKey(): string {
    return this.props.publicKey;
  }

  public get privateKey(): string {
    return this.props.privateKey;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }

  public deactivate(): void {
    this.props.isActive = false;
  }

  public activate(): void {
    this.props.isActive = true;
  }
}
