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

/**
 * Catalogue complet normalisé, utilisé par les moteurs de similarité et de recommandation.
 * Mis en cache 60 s (la base reste la source de vérité).
 */
export async function getCatalog(): Promise<NormalizedPerfume[]> {
  return cached(getCache(), "catalog:v1", 60, async () => {
    const rows = await prisma.perfume.findMany({ include: perfumeFullInclude, orderBy: { name: "asc" } });
    return rows.map(toNormalized);
  });
}

export async function invalidateCatalog() {
  await getCache().delete("catalog:v1");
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
  const catalog = await getCatalog();
  const ids = new Map((await prisma.perfume.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]));
  return catalog
    .map((p) => ({ perfume: p, score: score.get(ids.get(p.slug) ?? "") ?? 0 }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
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
