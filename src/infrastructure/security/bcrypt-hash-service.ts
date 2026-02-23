import { compare, hash } from 'bcryptjs';

import type { HashService } from '../../application/ports/hash-service.js';

export class BcryptHashService implements HashService {
  constructor(private readonly saltRounds = 12) { }

  public async hash(plainValue: string): Promise<string> {
    return hash(plainValue, this.saltRounds);
  }

  public async compare(plainValue: string, hashedValue: string): Promise<boolean> {
    return compare(plainValue, hashedValue);
  }
}
