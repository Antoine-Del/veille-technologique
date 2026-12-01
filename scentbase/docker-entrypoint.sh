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
# Catalogue : import automatique en arrière-plan si la base contient moins de 1 000 parfums
if [ "${CATALOG_AUTO_IMPORT:-true}" = "true" ]; then
  (npx tsx scripts/catalog-import.ts --if-empty > /tmp/catalog-import.log 2>&1 && echo "✓ catalogue importé" || echo "⚠️  import du catalogue en échec : voir /tmp/catalog-import.log") &
fi
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
