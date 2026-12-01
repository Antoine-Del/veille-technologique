import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { perfumeFullInclude, toNormalized } from "../fragrance-data-provider";
import { normalizeText } from "../utils";
import { cached, getCache } from "../fragrance-data-provider/cache";
import type { SearchParams } from "../validation";

export const PAGE_SIZE = 24;

/**
 * Recherche plein texte PostgreSQL (index GIN sur searchText), repli ILIKE si besoin.
 * Les mots sont combinés en ET, avec préfixe (« berg » → bergamote). Renvoie les ids triés par pertinence :
 * correspondance dans le nom ou la marque d'abord, puis fiches avec photo, puis popularité et rang plein texte.
 */
async function fullTextIds(q: string): Promise<string[] | null> {
  const terms = normalizeText(q).split(/[^a-z0-9]+/).filter((t) => t.length > 1);
  if (!terms.length) return null;
  const tsquery = terms.map((t) => `${t}:*`).join(" & ");
  type Row = { id: string; name: string; brand: string; image: boolean; votes: number | null; rank: number };
  let rows: Row[];
  try {
    rows = await prisma.$queryRaw<Row[]>`
      SELECT p.id, p.name, b.name AS brand, (p."imageUrl" IS NOT NULL) AS image, p."sourceRatingCount" AS votes,
             ts_rank(to_tsvector('simple', p."searchText"), to_tsquery('simple', ${tsquery})) AS rank
      FROM "Perfume" p JOIN "Brand" b ON b.id = p."brandId"
      WHERE to_tsvector('simple', p."searchText") @@ to_tsquery('simple', ${tsquery})`;
  } catch {
    const found = await prisma.perfume.findMany({
      where: { AND: terms.map((t) => ({ searchText: { contains: t } })) },
      select: { id: true, name: true, imageUrl: true, sourceRatingCount: true, brand: { select: { name: true } } },
    });
    rows = found.map((f) => ({ id: f.id, name: f.name, brand: f.brand.name, image: !!f.imageUrl, votes: f.sourceRatingCount, rank: 0 }));
  }
  const score = (r: Row) => {
    const label = normalizeText(`${r.name} ${r.brand}`);
    const name = normalizeText(r.name);
    const inLabel = terms.filter((t) => label.includes(t)).length / terms.length;
    const exact = name === normalizeText(q) ? 60 : name.startsWith(normalizeText(q)) ? 25 : 0;
    return inLabel * 100 + exact + (r.image ? 20 : 0) + Math.log10(1 + (r.votes ?? 0)) * 6 + Number(r.rank);
  };
  return rows.map((r) => ({ id: r.id, s: score(r) })).sort((a, b) => b.s - a.s).map((r) => r.id);
}

export function buildWhere(p: SearchParams, ids: string[] | null): Prisma.PerfumeWhereInput {
  const and: Prisma.PerfumeWhereInput[] = [];
  if (ids) and.push({ id: { in: ids } });
  if (p.gender) and.push({ gender: p.gender });
  if (p.season) and.push({ seasons: { some: { season: { slug: p.season }, score: { gte: 60 } } } });
  if (p.occasion) and.push({ occasions: { some: { occasion: { slug: p.occasion }, score: { gte: 60 } } } });
  if (p.family) and.push({ family: { slug: p.family } });
  if (p.note) and.push({ notes: { some: { note: { OR: [{ slug: p.note }, { name: { equals: p.note, mode: "insensitive" } }] } } } });
  if (p.accord) and.push({ accords: { some: { accord: { slug: p.accord }, strength: { gte: 40 } } } });
  if (p.brand) and.push({ brand: { OR: [{ slug: p.brand }, { name: { equals: p.brand, mode: "insensitive" } }] } });
  if (p.maxPrice != null) and.push({ prices: { some: { priceEur: { lte: p.maxPrice } } } });
  if (p.minIntensity != null) and.push({ intensity: { gte: p.minIntensity } });
  if (p.minProjection != null) and.push({ projection: { gte: p.minProjection } });
  if (p.minLongevity != null) and.push({ longevity: { gte: p.minLongevity } });
  return and.length ? { AND: and } : {};
}

export async function searchPerfumes(p: SearchParams) {
  const ids = p.q ? await fullTextIds(p.q) : null;
  const where = buildWhere(p, ids);
  const skip = (p.page - 1) * PAGE_SIZE;

  // Recherche textuelle triée par pertinence : on filtre les ids, on pagine dans l'ordre calculé
  if (ids && (!p.sort || p.sort === "relevance")) {
    const order = new Map(ids.map((id, i) => [id, i]));
    const matching = (await prisma.perfume.findMany({ where, select: { id: true } }))
      .map((r) => r.id)
      .sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
    const pageIds = matching.slice(skip, skip + PAGE_SIZE);
    const rows = await prisma.perfume.findMany({ where: { id: { in: pageIds } }, include: perfumeFullInclude });
    const byId = new Map(rows.map((r) => [r.id, toNormalized(r)]));
    return {
      total: matching.length,
      results: pageIds.map((id) => byId.get(id)!).filter(Boolean),
      page: p.page,
      pages: Math.max(1, Math.ceil(matching.length / PAGE_SIZE)),
    };
  }

  const orderBy: Prisma.PerfumeOrderByWithRelationInput[] =
    p.sort === "year" ? [{ year: { sort: "desc", nulls: "last" } }] :
    p.sort === "rating" ? [{ sourceRating: { sort: "desc", nulls: "last" } }, { sourceRatingCount: { sort: "desc", nulls: "last" } }] :
    p.sort === "name" ? [{ name: "asc" }] :
    // Popularité : photo d'abord, puis les plus votés
    [{ imageUrl: { sort: "asc", nulls: "last" } }, { sourceRatingCount: { sort: "desc", nulls: "last" } }, { name: "asc" }];

  const [total, rows] = await Promise.all([
    prisma.perfume.count({ where }),
    prisma.perfume.findMany({ where, include: perfumeFullInclude, orderBy, skip, take: PAGE_SIZE }),
  ]);
  let results = rows.map(toNormalized);
  if (p.sort === "price") results = results.sort((a, b) => (a.price?.eur ?? Infinity) - (b.price?.eur ?? Infinity));
  return { total, results, page: p.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Valeurs proposées dans les filtres (marques et notes : les plus fréquentes, en suggestions). */
export async function getFilterOptions() {
  return cached(getCache(), "filter-options:v2", 600, async () => {
    const [brands, families, notes, accords] = await Promise.all([
      prisma.brand.findMany({ orderBy: { perfumes: { _count: "desc" } }, where: { perfumes: { some: {} } }, select: { slug: true, name: true }, take: 1500 }),
      prisma.fragranceFamily.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } }, select: { slug: true, name: true } }),
      prisma.note.findMany({ orderBy: { perfumes: { _count: "desc" } }, where: { perfumes: { some: {} } }, select: { slug: true, name: true }, take: 600 }),
      prisma.accord.findMany({ orderBy: { name: "asc" }, where: { perfumes: { some: {} } }, select: { slug: true, name: true } }),
    ]);
    return { brands, families, notes, accords };
  });
}
