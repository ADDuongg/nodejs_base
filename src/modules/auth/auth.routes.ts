import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { validate } from '../../middlewares/validate.middleware';
import { registerSchema, loginSchema } from './auth.schemas';
import { createAuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RequestHandler } from 'express';

export function createAuthRouter(
  authService: AuthService,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post('/register', validate(registerSchema), asyncHandler(controller.register));
  router.post('/login', validate(loginSchema), asyncHandler(controller.login));
  router.post('/refresh', asyncHandler(controller.refresh));
  router.post('/logout', authMiddleware, asyncHandler(controller.logout));
  router.get('/me', authMiddleware, asyncHandler(controller.me));

  return router;
}
