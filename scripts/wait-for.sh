#!/bin/sh
# Usage: ./wait-for.sh host:port -- command args
set -e

hostport="$1"
shift
host="${hostport%%:*}"
port="${hostport##*:}"

until nc -z "$host" "$port" 2>/dev/null; do
  echo "Waiting for $host:$port..."
  sleep 2
done

shift
exec "$@"
