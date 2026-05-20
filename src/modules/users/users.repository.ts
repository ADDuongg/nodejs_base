import { PrismaClient } from '../../lib/prisma';

export function createUsersRepository(prisma: PrismaClient) {
  return {
    findById(id: string) {
      return prisma.user.findFirst({
        where: { id, deletedAt: null },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          createdAt: true,
        },
      });
    },

    updateProfile(id: string, data: { firstName?: string; lastName?: string }) {
      return prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      });
    },

    softDelete(id: string) {
      return prisma.user.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
    },
  };
}
