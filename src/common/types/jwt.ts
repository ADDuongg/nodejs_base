import { Role } from '../../lib/prisma';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  jti: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}
