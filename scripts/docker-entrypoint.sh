#!/bin/sh
set -e

if [ "${SKIP_MIGRATE}" != "true" ]; then
  echo "Running database migrations..."
  npx prisma migrate deploy
fi

if [ "${RUN_SEED}" = "true" ]; then
  echo "Seeding database..."
  npx prisma db seed
fi

exec "$@"
