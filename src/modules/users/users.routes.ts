import { Router, RequestHandler } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { validate } from '../../middlewares/validate.middleware';
import { updateProfileSchema } from './users.schemas';
import { createUsersService } from './users.service';

export function createUsersRouter(
  usersService: ReturnType<typeof createUsersService>,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  router.use(authMiddleware);

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      const user = await usersService.getProfile(req.user!.id);
      res.json({ success: true, data: user });
    }),
  );

  router.patch(
    '/me',
    validate(updateProfileSchema),
    asyncHandler(async (req, res) => {
      const user = await usersService.updateProfile(req.user!.id, req.body);
      res.json({ success: true, data: user });
    }),
  );

  router.delete(
    '/me',
    asyncHandler(async (req, res) => {
      await usersService.deleteAccount(req.user!.id);
      res.json({ success: true, message: 'Account deleted' });
    }),
  );

  return router;
}
