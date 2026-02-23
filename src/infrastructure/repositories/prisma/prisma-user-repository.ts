import type { PrismaClient, User as PrismaUserModel } from '@prisma/client';

import type { UserRepository } from '../../../application/ports/user-repository.js';
import { User } from '../../../domain/entities/user.js';
import { Email } from '../../../domain/value-objects/email.js';
import { PasswordHash } from '../../../domain/value-objects/password-hash.js';
import { Role } from '../../../domain/value-objects/role.js';
import { UserId } from '../../../domain/value-objects/user-id.js';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prismaClient: PrismaClient) { }

  public async findByEmail(email: string): Promise<User | null> {
    const userRecord = await this.prismaClient.user.findUnique({
      where: {
        email: email.toLowerCase(),
      },
    });

    return userRecord ? this.toDomain(userRecord) : null;
  }

  public async findById(id: string): Promise<User | null> {
    const userRecord = await this.prismaClient.user.findUnique({
      where: { id },
    });

    return userRecord ? this.toDomain(userRecord) : null;
  }

  public async save(user: User): Promise<void> {
    await this.prismaClient.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email,
        passwordHash: user.passwordHash,
        roles: user.roles,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      update: {
        email: user.email,
        passwordHash: user.passwordHash,
        roles: user.roles,
        updatedAt: user.updatedAt,
      },
    });
  }

  private toDomain(userRecord: PrismaUserModel): User {
    return User.rehydrate({
      id: UserId.create(userRecord.id),
      email: Email.create(userRecord.email),
      passwordHash: PasswordHash.create(userRecord.passwordHash),
      roles: userRecord.roles.map((role) => Role.create(role)),
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt,
    });
  }
}
