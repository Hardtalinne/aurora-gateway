import { describe, expect, it } from 'vitest';

import { InMemoryOAuth2IdentityRepository } from '../../../../src/infrastructure/repositories/in-memory-oauth2-identity-repository.js';

describe('InMemoryOAuth2IdentityRepository', () => {
  it('stores and retrieves oauth2 identities by provider account', async () => {
    const repository = new InMemoryOAuth2IdentityRepository();

    await repository.upsert({
      provider: 'google',
      providerUserId: 'google-123',
      userId: 'user-1',
      email: 'user@example.com',
    });

    const identity = await repository.findByProviderAccount('google', 'google-123');

    expect(identity).toEqual({
      provider: 'google',
      providerUserId: 'google-123',
      userId: 'user-1',
      email: 'user@example.com',
    });
  });

  it('updates existing identity on upsert', async () => {
    const repository = new InMemoryOAuth2IdentityRepository();

    await repository.upsert({
      provider: 'google',
      providerUserId: 'google-123',
      userId: 'user-1',
      email: 'first@example.com',
    });

    await repository.upsert({
      provider: 'google',
      providerUserId: 'google-123',
      userId: 'user-2',
      email: 'second@example.com',
    });

    const identity = await repository.findByProviderAccount('google', 'google-123');

    expect(identity?.userId).toBe('user-2');
    expect(identity?.email).toBe('second@example.com');
  });

  it('retrieves identity by user and provider', async () => {
    const repository = new InMemoryOAuth2IdentityRepository();

    await repository.upsert({
      provider: 'github',
      providerUserId: 'gh-77',
      userId: 'user-9',
      email: 'dev@example.com',
    });

    const identity = await repository.findByUserProvider('user-9', 'github');

    expect(identity).toEqual({
      provider: 'github',
      providerUserId: 'gh-77',
      userId: 'user-9',
      email: 'dev@example.com',
    });
  });
});
