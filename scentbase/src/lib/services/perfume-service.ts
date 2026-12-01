import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { perfumeFullInclude, toNormalized, type NormalizedPerfume } from "../fragrance-data-provider";
import { cached, getCache } from "../fragrance-data-provider/cache";

/** Fiche complète (données + relations communautaires) */
export async function getPerfumeBySlug(slug: string) {
  return prisma.perfume.findUnique({
    where: { slug },
    include: {
      ...perfumeFullInclude,
      reviews: {
        include: { user: { select: { id: true, name: true, image: true } }, _count: { select: { likes: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      },
      threads: { include: { user: { select: { name: true } }, _count: { select: { posts: true } } }, orderBy: { createdAt: "desc" } },
      _count: { select: { collectionItems: true, wishlistItems: true, wearLogs: true } },
    },
  });
}

/** Ordre « vitrine » : fiches avec photo d'abord, puis les plus votées. */
export const SHOWCASE_ORDER: Prisma.PerfumeOrderByWithRelationInput[] = [
  { imageUrl: { sort: "asc", nulls: "last" } },
  { sourceRatingCount: { sort: "desc", nulls: "last" } },
  { name: "asc" },
];

export async function getPerfumesBySlugs(slugs: string[]): Promise<NormalizedPerfume[]> {
  if (!slugs.length) return [];
  const rows = await prisma.perfume.findMany({ where: { slug: { in: slugs } }, include: perfumeFullInclude });
  const bySlug = new Map(rows.map((r) => [r.slug, toNormalized(r)]));
  return slugs.map((s) => bySlug.get(s)).filter((p): p is NormalizedPerfume => !!p);
}

/** Parfums populaires (photo d'abord), mis en cache 5 min. */
export async function getPopular(limit: number): Promise<NormalizedPerfume[]> {
  return cached(getCache(), `popular:${limit}`, 300, async () => {
    const rows = await prisma.perfume.findMany({ include: perfumeFullInclude, orderBy: SHOWCASE_ORDER, take: limit });
    return rows.map(toNormalized);
  });
}

/**
 * Candidats pour la similarité : parfums partageant un des 3 accords dominants ou la famille,
 * les plus populaires d'abord. Évite de charger tout le catalogue (20 000+ fiches).
 */
export async function getSimilarityCandidates(target: NormalizedPerfume, limit = 600): Promise<NormalizedPerfume[]> {
  const top = [...target.accords].sort((a, b) => b.strength - a.strength).slice(0, 3).map((a) => a.slug);
  const or: Prisma.PerfumeWhereInput[] = [];
  if (top.length) or.push({ accords: { some: { accord: { slug: { in: top } }, strength: { gte: 50 } } } });
  if (target.family) or.push({ family: { slug: target.family.slug } });
  if (!or.length) return [];
  const rows = await prisma.perfume.findMany({
    where: { slug: { not: target.slug }, OR: or },
    include: perfumeFullInclude,
    orderBy: SHOWCASE_ORDER,
    take: limit,
  });
  return rows.map(toNormalized);
}

/** Candidats pour les parfums complémentaires et les alertes de collection. */
export const getComplementaryCandidates = (limit = 800) => getPopular(limit);

export async function invalidateCatalog() {
  const cache = getCache();
  await Promise.all([8, 800, 3000].map((n) => cache.delete(`popular:${n}`)));
}

export async function getUserCollection(userId: string) {
  const items = await prisma.collectionItem.findMany({
    where: { userId },
    include: { perfume: { include: perfumeFullInclude } },
    orderBy: { addedAt: "desc" },
  });
  return items.map((i) => ({ item: i, perfume: toNormalized(i.perfume) }));
}

export async function getUserWishlist(userId: string) {
  const items = await prisma.wishlistItem.findMany({
    where: { userId },
    include: { perfume: { include: perfumeFullInclude } },
    orderBy: [{ priority: "asc" }, { addedAt: "desc" }],
  });
  return items.map((i) => ({ item: i, perfume: toNormalized(i.perfume) }));
}

export async function getUserPerfumeState(userId: string | null, perfumeId: string) {
  if (!userId) return { owned: false, wished: false, review: null, lastWorn: null };
  const [owned, wished, review, lastWorn] = await Promise.all([
    prisma.collectionItem.findUnique({ where: { userId_perfumeId: { userId, perfumeId } } }),
    prisma.wishlistItem.findUnique({ where: { userId_perfumeId: { userId, perfumeId } } }),
    prisma.review.findUnique({ where: { userId_perfumeId: { userId, perfumeId } } }),
    prisma.wearLog.findFirst({ where: { userId, perfumeId }, orderBy: { wornAt: "desc" } }),
  ]);
  return { owned: !!owned, wished: !!wished, review, lastWorn };
}

/** Note moyenne et nombre d'avis Scentbase (communauté de l'app) */
export async function getCommunityRating(perfumeId: string) {
  const agg = await prisma.review.aggregate({ where: { perfumeId }, _avg: { rating: true }, _count: true });
  return { average: agg._avg.rating, count: agg._count };
}

/** Tendances : ports + ajouts en collection/wishlist sur 30 jours. */
export async function getTrending(limit = 12) {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [wears, adds, wishes] = await Promise.all([
    prisma.wearLog.groupBy({ by: ["perfumeId"], where: { wornAt: { gte: since } }, _count: true }),
    prisma.collectionItem.groupBy({ by: ["perfumeId"], where: { addedAt: { gte: since } }, _count: true }),
    prisma.wishlistItem.groupBy({ by: ["perfumeId"], where: { addedAt: { gte: since } }, _count: true }),
  ]);
  const score = new Map<string, number>();
  for (const w of wears) score.set(w.perfumeId, (score.get(w.perfumeId) ?? 0) + w._count);
  for (const a of adds) score.set(a.perfumeId, (score.get(a.perfumeId) ?? 0) + 2 * a._count);
  for (const w of wishes) score.set(w.perfumeId, (score.get(w.perfumeId) ?? 0) + 1.5 * w._count);
  const topIds = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
  const rows = await prisma.perfume.findMany({ where: { id: { in: topIds.map(([id]) => id) } }, include: perfumeFullInclude });
  const byId = new Map(rows.map((r) => [r.id, toNormalized(r)]));
  return topIds.filter(([id]) => byId.has(id)).map(([id, sc]) => ({ perfume: byId.get(id)!, score: sc }));
}

export async function getNewReleases(limit = 12) {
  const rows = await prisma.perfume.findMany({
    where: { year: { not: null } },
    include: perfumeFullInclude,
    orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
  return rows.map(toNormalized);
}
