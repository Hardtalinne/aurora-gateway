import { DomainError } from '../errors/domain-error.js';

export class PasswordHash {
  private constructor(public readonly value: string) { }

  public static create(rawHash: string): PasswordHash {
    const normalizedHash = rawHash.trim();

    if (normalizedHash.length < 20) {
      throw new DomainError('Password hash is too short', 'INVALID_PASSWORD_HASH');
    }

    return new PasswordHash(normalizedHash);
  }
}
