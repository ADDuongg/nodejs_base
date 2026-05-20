import { Router, RequestHandler } from 'express';
import { PrismaClient } from '../../lib/prisma';
import { asyncHandler } from '../../utils/async-handler';
import { parsePagination, buildPaginatedResult } from '../../shared/pagination';

export function createNotificationsRouter(
  prisma: PrismaClient,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  router.use(authMiddleware);

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const params = parsePagination(req.query as { page?: string; limit?: string });
      const [data, total] = await Promise.all([
        prisma.notification.findMany({
          where: { userId: req.user!.id },
          orderBy: { createdAt: 'desc' },
          skip: (params.page - 1) * params.limit,
          take: params.limit,
        }),
        prisma.notification.count({ where: { userId: req.user!.id } }),
      ]);
      res.json({ success: true, ...buildPaginatedResult(data, total, params) });
    }),
  );

  router.patch(
    '/:id/read',
    asyncHandler(async (req, res) => {
      const notif = await prisma.notification.updateMany({
        where: { id: req.params.id, userId: req.user!.id },
        data: { read: true },
      });
      res.json({ success: true, updated: notif.count });
    }),
  );

  return router;
}
