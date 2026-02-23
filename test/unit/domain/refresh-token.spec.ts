import { describe, expect, it } from 'vitest';

import { RefreshToken } from '../../../src/domain/index.js';

describe('RefreshToken entity', () => {
  it('issues active refresh token', () => {
    const refreshToken = RefreshToken.issue({
      userId: 'user-1',
      token: 'refresh-token-123',
      clientFingerprintHash: 'fingerprint-hash-123',
      ttlInSeconds: 3600,
    });

    expect(refreshToken.id).toBeTypeOf('string');
    expect(refreshToken.userId).toBe('user-1');
    expect(refreshToken.isActive()).toBe(true);
  });

  it('revokes refresh token', () => {
    const refreshToken = RefreshToken.issue({
      userId: 'user-1',
      token: 'refresh-token-123',
      clientFingerprintHash: 'fingerprint-hash-123',
      ttlInSeconds: 3600,
    });

    refreshToken.revoke();

    expect(refreshToken.isRevoked()).toBe(true);
    expect(refreshToken.isActive()).toBe(false);
  });

  it('detects expiration', () => {
    const refreshToken = RefreshToken.issue({
      userId: 'user-1',
      token: 'refresh-token-123',
      clientFingerprintHash: 'fingerprint-hash-123',
      ttlInSeconds: 1,
    });

    const futureReference = new Date(Date.now() + 2_000);

    expect(refreshToken.isExpired(futureReference)).toBe(true);
  });
});
