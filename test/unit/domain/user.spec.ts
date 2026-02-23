import { describe, expect, it } from 'vitest';

import { User } from '../../../src/domain/index.js';

describe('User entity', () => {
  it('creates a user with default role', () => {
    const user = User.create({
      email: 'user@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
    });

    expect(user.id).toBeTypeOf('string');
    expect(user.email).toBe('user@example.com');
    expect(user.roles).toEqual(['user']);
  });

  it('updates password hash and roles', () => {
    const user = User.create({
      email: 'admin@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
      roles: ['admin'],
    });

    user.updatePasswordHash('$2b$12$abcdefghijklmnopqrstuvwxyz0123456789ABCD');
    user.setRoles(['admin', 'service']);

    expect(user.passwordHash).toContain('$2b$12$');
    expect(user.roles).toEqual(['admin', 'service']);
  });
});
