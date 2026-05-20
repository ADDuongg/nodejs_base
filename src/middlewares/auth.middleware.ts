import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../common/errors';
import { JwtService } from '../infrastructure/jwt/jwt.service';
import { TokenBlacklistService } from '../infrastructure/redis/token-blacklist.service';

export function createAuthMiddleware(
  jwtService: JwtService,
  tokenBlacklist: TokenBlacklistService,
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const header = req.headers.authorization;
      if (!header?.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing or invalid authorization header');
      }

      const token = header.slice(7);
      const payload = jwtService.verifyAccessToken(token);

      if (payload.jti && (await tokenBlacklist.isBlacklisted(payload.jti))) {
        throw new UnauthorizedError('Token has been revoked');
      }

      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        jti: payload.jti,
      };
      next();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        next(err);
        return;
      }
      next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

export function createOptionalAuthMiddleware(
  jwtService: JwtService,
  tokenBlacklist: TokenBlacklistService,
) {
  const required = createAuthMiddleware(jwtService, tokenBlacklist);
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.headers.authorization) {
      next();
      return;
    }
    await required(req, res, next);
  };
}
