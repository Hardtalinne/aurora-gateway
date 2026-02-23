import { describe, expect, it } from 'vitest';

import { Email, PasswordHash, Role, TokenId, UserId } from '../../../src/domain/index.js';

describe('Domain value objects', () => {
  it('creates normalized email', () => {
    const email = Email.create('  USER@Example.COM  ');

    expect(email.value).toBe('user@example.com');
  });

  it('throws for invalid email', () => {
    expect(() => Email.create('invalid')).toThrowError();
  });

  it('creates valid role', () => {
    const role = Role.create('admin');

    expect(role.value).toBe('admin');
  });

  it('throws for invalid role', () => {
    expect(() => Role.create('owner')).toThrowError();
  });

  it('creates valid password hash', () => {
    const hash = PasswordHash.create('$2b$12$1234567890123456789012345678901234567890');

    expect(hash.value.length).toBeGreaterThan(20);
  });

  it('throws for short password hash', () => {
    expect(() => PasswordHash.create('short')).toThrowError();
  });

  it('generates user and token ids', () => {
    const userId = UserId.generate();
    const tokenId = TokenId.generate();

    expect(userId.value).toBeTypeOf('string');
    expect(tokenId.value).toBeTypeOf('string');
    expect(userId.value).not.toHaveLength(0);
    expect(tokenId.value).not.toHaveLength(0);
  });
});
