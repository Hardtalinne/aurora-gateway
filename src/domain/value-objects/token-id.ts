import { randomUUID } from 'node:crypto';

import { DomainError } from '../errors/domain-error.js';

export class TokenId {
  private constructor(public readonly value: string) { }

  public static create(rawId: string): TokenId {
    const normalizedId = rawId.trim();

    if (!normalizedId) {
      throw new DomainError('Token id cannot be empty', 'INVALID_TOKEN_ID');
    }

    return new TokenId(normalizedId);
  }

  public static generate(): TokenId {
    return new TokenId(randomUUID());
  }
}
