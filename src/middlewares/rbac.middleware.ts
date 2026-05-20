import { NextFunction, Request, Response } from 'express';
import { Role } from '../lib/prisma';
import { ForbiddenError, UnauthorizedError } from '../common/errors';

export function requireRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError(`Requires one of roles: ${roles.join(', ')}`));
      return;
    }
    next();
  };
}
