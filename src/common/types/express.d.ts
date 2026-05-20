import { Role } from '../../lib/prisma';
import { Logger } from 'pino';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  jti?: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      log: Logger;
      user?: AuthenticatedUser;
    }
  }
}

export {};
