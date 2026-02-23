import type { RefreshToken } from '../../domain/entities/refresh-token.js';

export interface RefreshTokenRepository {
  findByToken(token: string): Promise<RefreshToken | null>;
  save(token: RefreshToken): Promise<void>;
  revokeByToken(token: string): Promise<void>;
  revokeByUserId(userId: string): Promise<void>;
}
