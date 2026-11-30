import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { perfumeFullInclude, toNormalized } from "../fragrance-data-provider";
import { normalizeText } from "../utils";
import type { SearchParams } from "../validation";

export const PAGE_SIZE = 24;

/**
 * Recherche plein texte PostgreSQL (index GIN sur searchText), avec repli ILIKE si l'index
 * ou la requête FTS échoue. Les mots sont combinés en ET, avec préfixe (« berg » → bergamote).
 */
async function fullTextIds(q: string): Promise<string[] | null> {
  const terms = normalizeText(q).split(/[^a-z0-9]+/).filter((t) => t.length > 1);
  if (!terms.length) return null;
  const tsquery = terms.map((t) => `${t}:*`).join(" & ");
  try {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Perfume"
      WHERE to_tsvector('simple', "searchText") @@ to_tsquery('simple', ${tsquery})
      ORDER BY ts_rank(to_tsvector('simple', "searchText"), to_tsquery('simple', ${tsquery})) DESC
      LIMIT 500`;
    return rows.map((r) => r.id);
  } catch {
    const rows = await prisma.perfume.findMany({
      where: { AND: terms.map((t) => ({ searchText: { contains: t } })) },
      select: { id: true },
      take: 500,
    });
    return rows.map((r) => r.id);
  }
}

export function buildWhere(p: SearchParams, ids: string[] | null): Prisma.PerfumeWhereInput {
  const and: Prisma.PerfumeWhereInput[] = [];
  if (ids) and.push({ id: { in: ids } });
  if (p.gender) and.push({ gender: p.gender });
  if (p.season) and.push({ seasons: { some: { season: { slug: p.season }, score: { gte: 60 } } } });
  if (p.occasion) and.push({ occasions: { some: { occasion: { slug: p.occasion }, score: { gte: 60 } } } });
  if (p.family) and.push({ family: { slug: p.family } });
  if (p.note) and.push({ notes: { some: { note: { slug: p.note } } } });
  if (p.accord) and.push({ accords: { some: { accord: { slug: p.accord }, strength: { gte: 40 } } } });
  if (p.brand) and.push({ brand: { slug: p.brand } });
  if (p.maxPrice != null) and.push({ prices: { some: { priceEur: { lte: p.maxPrice } } } });
  if (p.minIntensity != null) and.push({ intensity: { gte: p.minIntensity } });
  if (p.minProjection != null) and.push({ projection: { gte: p.minProjection } });
  if (p.minLongevity != null) and.push({ longevity: { gte: p.minLongevity } });
  return and.length ? { AND: and } : {};
}

export async function searchPerfumes(p: SearchParams) {
  const ids = p.q ? await fullTextIds(p.q) : null;
  const where = buildWhere(p, ids);
  const orderBy: Prisma.PerfumeOrderByWithRelationInput[] =
    p.sort === "year" ? [{ year: { sort: "desc", nulls: "last" } }] :
    p.sort === "rating" ? [{ sourceRating: { sort: "desc", nulls: "last" } }] :
    [{ name: "asc" }];

  const [total, rows] = await Promise.all([
    prisma.perfume.count({ where }),
    prisma.perfume.findMany({ where, include: perfumeFullInclude, orderBy, skip: (p.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  let results = rows.map(toNormalized);
  if (p.sort === "price") results = results.sort((a, b) => (a.price?.eur ?? Infinity) - (b.price?.eur ?? Infinity));
  else if ((!p.sort || p.sort === "relevance") && ids) {
    const rank = new Map(ids.map((id, i) => [id, i]));
    const order = new Map(rows.map((r) => [r.slug, rank.get(r.id) ?? 0]));
    results = results.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
  }
  return { total, results, page: p.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Valeurs disponibles pour les filtres */
export async function getFilterOptions() {
  const [brands, families, notes, accords] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } } }),
    prisma.fragranceFamily.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } } }),
    prisma.note.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } } }),
    prisma.accord.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } } }),
  ]);
  return { brands, families, notes, accords };
}
