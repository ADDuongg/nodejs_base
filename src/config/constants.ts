export const REFRESH_COOKIE_NAME = 'refresh_token';
export const CSRF_COOKIE_NAME = 'csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';
export const IDEMPOTENCY_HEADER = 'idempotency-key';
export const REQUEST_ID_HEADER = 'x-request-id';

export const REDIS_KEYS = {
  tour: (id: string) => `cache:tour:${id}`,
  tourSlug: (slug: string) => `cache:tour:slug:${slug}`,
  search: (hash: string) => `cache:search:${hash}`,
  rateLimit: (key: string) => `rate:${key}`,
  tokenBlacklist: (jti: string) => `bl:jti:${jti}`,
  idempotency: (key: string) => `idempotency:${key}`,
} as const;

export const REDIS_CHANNELS = {
  notifications: 'notifications',
} as const;
