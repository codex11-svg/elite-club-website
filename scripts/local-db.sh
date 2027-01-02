#!/bin/sh
# Start a loopback-only PostgreSQL instance for local development.
set -eu
cd "$(dirname "$0")/.."
umask 077
base="$HOME/.elite-club-local"
port=56648
if [ -e .env.local ] && ! grep -q '^# Elite Club local database$' .env.local; then
  echo "An existing .env.local was left untouched." >&2
  exit 1
fi
if [ ! -d "$base/data" ]; then
  if [ -e .env.local ]; then echo "Local data directory missing. Restore it before continuing." >&2; exit 1; fi
  mkdir "$base"
  openssl rand -hex 32 > "$base/password"
  initdb -D "$base/data" -U elite -A scram-sha-256 --pwfile="$base/password" >/dev/null
  cat > .env.local <<VARS
# Elite Club local database
DATABASE_URL=postgresql://elite:$(cat "$base/password")@127.0.0.1:$port/postgres
ADMIN_UPLOAD_KEY=$(openssl rand -hex 32)
SESSION_SECRET=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 32)
VARS
fi
if [ ! -f .env.local ]; then echo "Restore your .env.local before continuing." >&2; exit 1; fi
if ! pg_ctl -D "$base/data" status >/dev/null; then
  pg_ctl -D "$base/data" -l "$base/server.log" -o "-h 127.0.0.1 -p $port -k $base" start
fi
PGPASSWORD="$(cat "$base/password")" psql -q -h 127.0.0.1 -p "$port" -U elite -d postgres -v ON_ERROR_STOP=1 -f scripts/private.sql
echo "Local database ready. The local owner password is ADMIN_UPLOAD_KEY in .env.local."
