import { ConflictError, UnauthorizedError } from '../../common/errors';
import { Env, REFRESH_COOKIE_NAME } from '../../config';
import { JwtService } from '../../infrastructure/jwt/jwt.service';
import { TokenBlacklistService } from '../../infrastructure/redis/token-blacklist.service';
import { hashPassword, comparePassword, hashToken } from '../../utils/hash';
import { AuthRepository } from './auth.repository';
import { Response } from 'express';

export interface AuthTokensResponse {
  accessToken: string;
  expiresIn: number;
  user: { id: string; email: string; firstName: string; lastName: string; role: string };
}

export function createAuthService(deps: {
  authRepo: AuthRepository;
  jwtService: JwtService;
  tokenBlacklist: TokenBlacklistService;
  config: Env;
}) {
  const { authRepo, jwtService, tokenBlacklist, config } = deps;

  function setRefreshCookie(res: Response, token: string): void {
    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: config.COOKIE_SECURE,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      ...(config.COOKIE_DOMAIN && { domain: config.COOKIE_DOMAIN }),
    });
  }

  return {
    async register(
      input: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
      },
      res: Response,
    ): Promise<AuthTokensResponse> {
      const existing = await authRepo.findByEmail(input.email);
      if (existing) throw new ConflictError('Email already registered');

      const passwordHash = await hashPassword(input.password);
      const user = await authRepo.createUser({
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
      });

      const access = jwtService.signAccessToken(user);
      const refresh = jwtService.signRefreshToken(user.id);
      await authRepo.saveRefreshToken({
        userId: user.id,
        tokenHash: hashToken(refresh.token),
        expiresAt: refresh.expiresAt,
      });

      setRefreshCookie(res, refresh.token);

      return {
        accessToken: access.token,
        expiresIn: jwtService.getAccessTtlSeconds(),
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
      };
    },

    async login(
      input: { email: string; password: string },
      res: Response,
    ): Promise<AuthTokensResponse> {
      const user = await authRepo.findByEmail(input.email);
      if (!user || !(await comparePassword(input.password, user.passwordHash))) {
        throw new UnauthorizedError('Invalid email or password');
      }

      const access = jwtService.signAccessToken(user);
      const refresh = jwtService.signRefreshToken(user.id);
      await authRepo.saveRefreshToken({
        userId: user.id,
        tokenHash: hashToken(refresh.token),
        expiresAt: refresh.expiresAt,
      });

      setRefreshCookie(res, refresh.token);

      return {
        accessToken: access.token,
        expiresIn: jwtService.getAccessTtlSeconds(),
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
      };
    },

    async refresh(refreshToken: string, res: Response): Promise<AuthTokensResponse> {
      jwtService.verifyRefreshToken(refreshToken);
      const stored = await authRepo.findRefreshToken(hashToken(refreshToken));

      if (!stored || stored.user.deletedAt) {
        throw new UnauthorizedError('Invalid refresh token');
      }
      if (stored.expiresAt < new Date()) {
        throw new UnauthorizedError('Refresh token expired');
      }

      await authRepo.revokeRefreshToken(stored.id);

      const user = stored.user;
      const access = jwtService.signAccessToken(user);
      const newRefresh = jwtService.signRefreshToken(user.id);
      await authRepo.saveRefreshToken({
        userId: user.id,
        tokenHash: hashToken(newRefresh.token),
        expiresAt: newRefresh.expiresAt,
      });

      setRefreshCookie(res, newRefresh.token);

      return {
        accessToken: access.token,
        expiresIn: jwtService.getAccessTtlSeconds(),
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
      };
    },

    async logout(
      userId: string,
      accessJti: string | undefined,
      refreshToken: string | undefined,
      res: Response,
    ): Promise<void> {
      if (accessJti) {
        await tokenBlacklist.add(accessJti, jwtService.getAccessTtlSeconds());
      }
      if (refreshToken) {
        const stored = await authRepo.findRefreshToken(hashToken(refreshToken));
        if (stored) await authRepo.revokeRefreshToken(stored.id);
      }
      await authRepo.revokeAllUserTokens(userId);
      res.clearCookie(REFRESH_COOKIE_NAME);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
