import type { PrismaClient } from '@prisma/client';

import type {
  OAuth2Identity,
  OAuth2IdentityRepository,
} from '../../../application/ports/oauth2-identity-repository.js';
import type { OAuth2ProviderName } from '../../../application/ports/oauth2-provider.js';

export class PrismaOAuth2IdentityRepository implements OAuth2IdentityRepository {
  constructor(private readonly prismaClient: PrismaClient) { }

  public async findByProviderAccount(
    provider: OAuth2ProviderName,
    providerUserId: string,
  ): Promise<OAuth2Identity | null> {
    const identityRecord = await this.prismaClient.oAuth2Identity.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
    });

    if (!identityRecord) {
      return null;
    }

    return {
      provider: identityRecord.provider as OAuth2ProviderName,
      providerUserId: identityRecord.providerUserId,
      userId: identityRecord.userId,
      email: identityRecord.email,
    };
  }

  public async findByUserProvider(userId: string, provider: OAuth2ProviderName): Promise<OAuth2Identity | null> {
    const identityRecord = await this.prismaClient.oAuth2Identity.findFirst({
      where: {
        userId,
        provider,
      },
    });

    if (!identityRecord) {
      return null;
    }

    return {
      provider: identityRecord.provider as OAuth2ProviderName,
      providerUserId: identityRecord.providerUserId,
      userId: identityRecord.userId,
      email: identityRecord.email,
    };
  }

  public async upsert(identity: OAuth2Identity): Promise<void> {
    await this.prismaClient.oAuth2Identity.upsert({
      where: {
        provider_providerUserId: {
          provider: identity.provider,
          providerUserId: identity.providerUserId,
        },
      },
      create: {
        provider: identity.provider,
        providerUserId: identity.providerUserId,
        userId: identity.userId,
        email: identity.email,
      },
      update: {
        userId: identity.userId,
        email: identity.email,
      },
    });
  }
}