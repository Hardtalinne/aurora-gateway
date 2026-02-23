import type { PrismaClient, RefreshToken as PrismaRefreshTokenModel } from '@prisma/client';

import type { RefreshTokenRepository } from '../../../application/ports/refresh-token-repository.js';
import { RefreshToken } from '../../../domain/entities/refresh-token.js';
import { TokenId } from '../../../domain/value-objects/token-id.js';
import { UserId } from '../../../domain/value-objects/user-id.js';

export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly prismaClient: PrismaClient) { }

  public async findByToken(token: string): Promise<RefreshToken | null> {
    const tokenRecord = await this.prismaClient.refreshToken.findUnique({
      where: { token },
    });

    return tokenRecord ? this.toDomain(tokenRecord) : null;
  }

  public async save(token: RefreshToken): Promise<void> {
    await this.prismaClient.refreshToken.upsert({
      where: { token: token.token },
      create: {
        id: token.id,
        userId: token.userId,
        token: token.token,
        clientFingerprintHash: token.clientFingerprintHash,
        expiresAt: token.expiresAt,
        revokedAt: token.revokedAt,
      },
      update: {
        userId: token.userId,
        clientFingerprintHash: token.clientFingerprintHash,
        expiresAt: token.expiresAt,
        revokedAt: token.revokedAt,
      },
    });
  }

  public async revokeByToken(token: string): Promise<void> {
    await this.prismaClient.refreshToken.updateMany({
      where: { token },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  public async revokeByUserId(userId: string): Promise<void> {
    await this.prismaClient.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  private toDomain(tokenRecord: PrismaRefreshTokenModel): RefreshToken {
    return RefreshToken.rehydrate({
      id: TokenId.create(tokenRecord.id),
      userId: UserId.create(tokenRecord.userId),
      token: tokenRecord.token,
      clientFingerprintHash: tokenRecord.clientFingerprintHash,
      expiresAt: tokenRecord.expiresAt,
      revokedAt: tokenRecord.revokedAt ?? undefined,
    });
  }
}
