import { Router, RequestHandler } from 'express';
import { PrismaClient, BookingStatus, Role } from '../../lib/prisma';
import { asyncHandler } from '../../utils/async-handler';
import { requireRoles } from '../../middlewares/rbac.middleware';

export function createAdminRouter(
  prisma: PrismaClient,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  router.use(authMiddleware, requireRoles(Role.ADMIN));

  router.get(
    '/metrics',
    asyncHandler(async (_req, res) => {
      const [users, tours, bookings, confirmedBookings, revenue] = await Promise.all([
        prisma.user.count({ where: { deletedAt: null } }),
        prisma.tour.count({ where: { deletedAt: null } }),
        prisma.booking.count(),
        prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
        prisma.payment.aggregate({
          where: { status: 'COMPLETED' },
          _sum: { amount: true },
        }),
      ]);

      res.json({
        success: true,
        data: {
          users,
          tours,
          bookings,
          confirmedBookings,
          totalRevenue: revenue._sum.amount ?? 0,
        },
      });
    }),
  );

  return router;
}
