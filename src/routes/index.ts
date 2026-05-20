import { Router } from 'express';
import { AppContext } from '../composition-root';
import { createAuthRouter } from '../modules/auth/auth.routes';
import { createUsersRouter } from '../modules/users/users.routes';
import { createToursRouter } from '../modules/tours/tours.routes';
import { createBookingsRouter } from '../modules/bookings/bookings.routes';
import { createNotificationsRouter } from '../modules/notifications/notifications.routes';
import { createSearchRouter } from '../modules/search/search.routes';
import { createAdminRouter } from '../modules/admin/admin.routes';

export function createApiRouter(ctx: AppContext): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      name: 'Travel Booking API',
      version: '1.0.0',
      endpoints: {
        auth: '/auth',
        users: '/users',
        tours: '/tours',
        bookings: '/bookings',
        notifications: '/notifications',
        search: '/search',
        admin: '/admin',
      },
    });
  });

  router.use('/auth', createAuthRouter(ctx.services.auth, ctx.authMiddleware));
  router.use('/users', createUsersRouter(ctx.services.users, ctx.authMiddleware));
  router.use('/tours', createToursRouter(ctx.services.tours));
  router.use('/bookings', createBookingsRouter(ctx.services.bookings, ctx.authMiddleware));
  router.use('/notifications', createNotificationsRouter(ctx.prisma, ctx.authMiddleware));
  router.use('/search', createSearchRouter(ctx.prisma, ctx.cache, ctx.config));
  router.use('/admin', createAdminRouter(ctx.prisma, ctx.authMiddleware));

  return router;
}
