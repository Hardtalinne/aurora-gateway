import { describe, expect, it } from 'vitest';

import { KeyPair } from '../../../src/domain/index.js';

describe('KeyPair entity', () => {
  it('creates active key pair by default', () => {
    const keyPair = KeyPair.create({
      kid: 'key-1',
      publicKey: '-----BEGIN PUBLIC KEY-----abc',
      privateKey: '-----BEGIN PRIVATE KEY-----xyz',
    });

    expect(keyPair.kid).toBe('key-1');
    expect(keyPair.isActive).toBe(true);
  });

  it('toggles activation state', () => {
    const keyPair = KeyPair.create({
      kid: 'key-1',
      publicKey: '-----BEGIN PUBLIC KEY-----abc',
      privateKey: '-----BEGIN PRIVATE KEY-----xyz',
    });

    keyPair.deactivate();
    expect(keyPair.isActive).toBe(false);

    keyPair.activate();
    expect(keyPair.isActive).toBe(true);
  });

  it('throws when kid is empty', () => {
    expect(() =>
      KeyPair.create({
        kid: ' ',
        publicKey: '-----BEGIN PUBLIC KEY-----abc',
        privateKey: '-----BEGIN PRIVATE KEY-----xyz',
      }),
    ).toThrowError();
  });
});
