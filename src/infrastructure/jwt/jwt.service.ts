import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { Role } from '../../lib/prisma';
import { Env } from '../../config';
import { AccessTokenPayload, RefreshTokenPayload } from '../../common/types/jwt';
import { parseDurationToMs } from '../../utils/dates';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessJti: string;
  refreshJti: string;
  refreshExpiresAt: Date;
}

export interface JwtService {
  signAccessToken(user: { id: string; email: string; role: Role }): { token: string; jti: string };
  signRefreshToken(userId: string): { token: string; jti: string; expiresAt: Date };
  verifyAccessToken(token: string): AccessTokenPayload;
  verifyRefreshToken(token: string): RefreshTokenPayload;
  getAccessTtlSeconds(): number;
}

export function createJwtService(config: Env): JwtService {
  const accessTtlMs = parseDurationToMs(config.JWT_ACCESS_EXPIRES_IN);
  const refreshTtlMs = parseDurationToMs(config.JWT_REFRESH_EXPIRES_IN);

  return {
    getAccessTtlSeconds: () => Math.floor(accessTtlMs / 1000),

    signAccessToken(user) {
      const jti = uuidv4();
      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role, jti, type: 'access' } satisfies AccessTokenPayload,
        config.JWT_ACCESS_SECRET,
        { expiresIn: config.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
      );
      return { token, jti };
    },

    signRefreshToken(userId) {
      const jti = uuidv4();
      const expiresAt = new Date(Date.now() + refreshTtlMs);
      const token = jwt.sign(
        { sub: userId, jti, type: 'refresh' } satisfies RefreshTokenPayload,
        config.JWT_REFRESH_SECRET,
        { expiresIn: config.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
      );
      return { token, jti, expiresAt };
    },

    verifyAccessToken(token) {
      const payload = jwt.verify(token, config.JWT_ACCESS_SECRET) as AccessTokenPayload;
      if (payload.type !== 'access') throw new Error('Invalid token type');
      return payload;
    },

    verifyRefreshToken(token) {
      const payload = jwt.verify(token, config.JWT_REFRESH_SECRET) as RefreshTokenPayload;
      if (payload.type !== 'refresh') throw new Error('Invalid token type');
      return payload;
    },
  };
}
