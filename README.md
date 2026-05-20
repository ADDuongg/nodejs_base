# Travel Booking API

Backend học tập production-style: **Express + TypeScript + PostgreSQL (Prisma) + Redis + BullMQ**.

## Docker full stack (khuyến nghị)

Chạy toàn bộ: **PostgreSQL + Redis + API + Worker**.

```bash
# Build và start
docker compose up --build

# Chạy nền
docker compose up --build -d

# Xem logs
docker compose logs -f api
docker compose logs -f worker

# Dừng
docker compose down

# Xóa cả volume DB (reset data)
docker compose down -v
```

### Services

| Service    | Port (host) | Mô tả                         |
| ---------- | ----------- | ----------------------------- |
| `api`      | 3000        | HTTP API + WebSocket `/ws`    |
| `worker`   | —           | BullMQ workers (email, notif) |
| `postgres` | 5432        | PostgreSQL 16                 |
| `redis`    | 6379        | Redis 7 (AOF)                 |

### Endpoints sau khi up

| Method           | Path                          | Auth                       | Mô tả                          |
| ---------------- | ----------------------------- | -------------------------- | ------------------------------ |
| GET              | `/health`                     | —                          | Liveness                       |
| GET              | `/ready`                      | —                          | DB + Redis                     |
| POST             | `/api/v1/auth/register`       | —                          | Đăng ký                        |
| POST             | `/api/v1/auth/login`          | —                          | Đăng nhập (set cookie refresh) |
| POST             | `/api/v1/auth/refresh`        | cookie                     | Làm mới access token           |
| POST             | `/api/v1/auth/logout`         | Bearer                     | Đăng xuất + blacklist JWT      |
| GET              | `/api/v1/auth/me`             | Bearer                     | User hiện tại                  |
| GET/PATCH/DELETE | `/api/v1/users/me`            | Bearer                     | Profile                        |
| GET              | `/api/v1/tours`               | —                          | Danh sách tour                 |
| GET              | `/api/v1/tours/:id`           | —                          | Chi tiết tour                  |
| GET              | `/api/v1/search/tours?q=bali` | —                          | Tìm tour                       |
| POST             | `/api/v1/bookings`            | Bearer + `Idempotency-Key` | Đặt tour                       |
| GET              | `/api/v1/bookings`            | Bearer                     | Booking của tôi                |
| GET              | `/api/v1/notifications`       | Bearer                     | Thông báo                      |
| GET              | `/api/v1/admin/metrics`       | Admin                      | Thống kê                       |

**Booking example:**

```bash
# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@travelbooking.com","password":"User123!"}'

# Book (dùng accessToken + tour id từ GET /tours)
curl -X POST http://localhost:3000/api/v1/bookings \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-key-123" \
  -d '{"tourId":"<tour-uuid>","seats":2}'
```

### Tài khoản seed (sau lần start đầu)

| Email                   | Password  | Role  |
| ----------------------- | --------- | ----- |
| admin@travelbooking.com | Admin123! | ADMIN |
| user@travelbooking.com  | User123!  | USER  |

### Production compose

```bash
export POSTGRES_PASSWORD=your-strong-password
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

## Chạy local (không Docker)

```bash
cp .env.example .env
# Cần PostgreSQL + Redis đang chạy
corepack enable
pnpm install
pnpm run db:migrate
pnpm run db:seed
pnpm run dev          # API
pnpm run dev:worker   # Worker (terminal khác)
```

## Cấu trúc Docker

- [`Dockerfile`](Dockerfile) — multi-stage build (deps → build → production)
- [`docker-compose.yml`](docker-compose.yml) — dev full stack
- [`scripts/docker-entrypoint.sh`](scripts/docker-entrypoint.sh) — migrate (+ seed lần đầu) rồi start app

API container tự chạy `prisma migrate deploy` và seed khi `RUN_SEED=true`. Worker bỏ qua migrate (`SKIP_MIGRATE=true`).
