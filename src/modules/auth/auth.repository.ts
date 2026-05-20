import { PrismaClient, User } from '../../lib/prisma';

export function createAuthRepository(prisma: PrismaClient) {
  return {
    findByEmail(email: string): Promise<User | null> {
      return prisma.user.findFirst({
        where: { email, deletedAt: null },
      });
    },

    createUser(data: {
      email: string;
      passwordHash: string;
      firstName: string;
      lastName: string;
    }): Promise<User> {
      return prisma.user.create({ data });
    },

    findById(id: string): Promise<User | null> {
      return prisma.user.findFirst({
        where: { id, deletedAt: null },
      });
    },

    saveRefreshToken(data: {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
    }) {
      return prisma.refreshToken.create({ data });
    },

    findRefreshToken(tokenHash: string) {
      return prisma.refreshToken.findFirst({
        where: { tokenHash, revokedAt: null },
        include: { user: true },
      });
    },

    revokeRefreshToken(id: string) {
      return prisma.refreshToken.update({
        where: { id },
        data: { revokedAt: new Date() },
      });
    },

    revokeAllUserTokens(userId: string) {
      return prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
  };
}

export type AuthRepository = ReturnType<typeof createAuthRepository>;
