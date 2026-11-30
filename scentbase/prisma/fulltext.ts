/**
 * Recherche plein texte PostgreSQL : extension unaccent + index GIN sur Perfume.searchText.
 * Idempotent. Lancé automatiquement par le seed, ou via `npm run db:search-index`.
 */
import { PrismaClient } from "@prisma/client";

export async function ensureFullTextIndex(db: PrismaClient) {
  try {
    await db.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS unaccent`);
  } catch (e) {
    console.warn("⚠️  Extension unaccent indisponible (la recherche reste fonctionnelle) :", (e as Error).message);
  }
  await db.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS perfume_search_fts_idx ON "Perfume" USING GIN (to_tsvector('simple', "searchText"))`,
  );
}

if (require.main === module) {
  const db = new PrismaClient();
  ensureFullTextIndex(db)
    .then(() => console.log("✓ Index plein texte prêt"))
    .finally(() => db.$disconnect());
}
