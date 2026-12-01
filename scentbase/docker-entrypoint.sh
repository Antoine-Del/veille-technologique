#!/bin/sh
set -e
# Synchronise le schéma (idempotent) puis, si demandé, le seed (idempotent lui aussi).
if [ "${SKIP_DB_SYNC:-false}" != "true" ]; then
  echo "→ prisma db push"
  npx prisma db push --skip-generate
  if [ "${SEED_ON_START:-true}" = "true" ]; then
    echo "→ seed"
    npx prisma db seed || echo "⚠️  seed en échec (l'application démarre quand même)"
  fi
fi
exec npx next start -H "${HOSTNAME:-0.0.0.0}" -p "${PORT:-3000}"
