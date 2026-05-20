import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(9999),
  API_PREFIX: z.string().default("/api/v1"),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  COOKIE_SECURE: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  COOKIE_DOMAIN: z.string().optional(),
  CORS_ORIGINS: z.string().transform((s) => s.split(",").map((o) => o.trim())),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().default(100),
  CACHE_TOUR_TTL: z.coerce.number().default(300),
  CACHE_SEARCH_TTL: z.coerce.number().default(120),
  BOOKING_REMINDER_DELAY_MS: z.coerce.number().default(60_000),
  PAYMENT_MOCK_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0.1),
  WS_PATH: z.string().default("/ws"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  PROCESS_TYPE: z.enum(["api", "worker"]).default("api"),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function loadEnv(): Env {
  if (cachedEnv) return cachedEnv;
  const env = {
    ...process.env,
    PROCESS_TYPE: process.env.PROCESS_TYPE === "worker" ? "worker" : "api",
  };
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    console.error(
      "Invalid environment variables:",
      parsed.error.flatten().fieldErrors,
    );
    process.exit(1);
  }
  cachedEnv = parsed.data;
  return parsed.data;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
