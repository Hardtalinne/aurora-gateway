import { hash } from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = process.env.ADMIN_SEED_EMAIL ?? 'admin@aurora.local';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? 'change-me-123';
  const adminPasswordHash = await hash(adminPassword, 12);

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: adminPasswordHash,
        roles: ['admin'],
      },
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error('Prisma seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
