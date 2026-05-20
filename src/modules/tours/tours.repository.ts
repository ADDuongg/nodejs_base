import { PrismaClient, TourStatus } from '../../lib/prisma';
import { PaginationParams, skipTake } from '../../shared/pagination';

export function createToursRepository(prisma: PrismaClient) {
  return {
    findPublished(params: PaginationParams) {
      return prisma.tour.findMany({
        where: { status: TourStatus.PUBLISHED, deletedAt: null },
        ...skipTake(params),
        orderBy: { createdAt: 'desc' },
      });
    },

    countPublished() {
      return prisma.tour.count({
        where: { status: TourStatus.PUBLISHED, deletedAt: null },
      });
    },

    findById(id: string) {
      return prisma.tour.findFirst({
        where: { id, deletedAt: null, status: TourStatus.PUBLISHED },
      });
    },

    search(query: string, params: PaginationParams) {
      return prisma.tour.findMany({
        where: {
          status: TourStatus.PUBLISHED,
          deletedAt: null,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { destination: { contains: query, mode: 'insensitive' } },
            { searchText: { contains: query, mode: 'insensitive' } },
          ],
        },
        ...skipTake(params),
        orderBy: { createdAt: 'desc' },
      });
    },

    countSearch(query: string) {
      return prisma.tour.count({
        where: {
          status: TourStatus.PUBLISHED,
          deletedAt: null,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { destination: { contains: query, mode: 'insensitive' } },
            { searchText: { contains: query, mode: 'insensitive' } },
          ],
        },
      });
    },
  };
}
