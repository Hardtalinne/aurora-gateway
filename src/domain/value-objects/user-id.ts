import { randomUUID } from 'node:crypto';

import { DomainError } from '../errors/domain-error.js';

export class UserId {
  private constructor(public readonly value: string) { }

  public static create(rawId: string): UserId {
    const normalizedId = rawId.trim();

    if (!normalizedId) {
      throw new DomainError('User id cannot be empty', 'INVALID_USER_ID');
    }

    return new UserId(normalizedId);
  }

  public static generate(): UserId {
    return new UserId(randomUUID());
  }
}
