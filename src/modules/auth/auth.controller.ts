import { Request, Response } from 'express';
import { REFRESH_COOKIE_NAME } from '../../config';
import { AuthService } from './auth.service';

export function createAuthController(authService: AuthService) {
  return {
    async register(req: Request, res: Response): Promise<void> {
      const result = await authService.register(req.body, res);
      res.status(201).json({ success: true, data: result });
    },

    async login(req: Request, res: Response): Promise<void> {
      const result = await authService.login(req.body, res);
      res.json({ success: true, data: result });
    },

    async refresh(req: Request, res: Response): Promise<void> {
      const token = req.cookies?.[REFRESH_COOKIE_NAME];
      if (!token) {
        res.status(401).json({ success: false, error: { message: 'No refresh token' } });
        return;
      }
      const result = await authService.refresh(token, res);
      res.json({ success: true, data: result });
    },

    async logout(req: Request, res: Response): Promise<void> {
      await authService.logout(
        req.user!.id,
        req.user!.jti,
        req.cookies?.[REFRESH_COOKIE_NAME],
        res,
      );
      res.json({ success: true, message: 'Logged out' });
    },

    async me(req: Request, res: Response): Promise<void> {
      res.json({ success: true, data: { user: req.user } });
    },
  };
}
