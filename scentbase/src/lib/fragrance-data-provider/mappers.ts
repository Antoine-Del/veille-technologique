import type { Prisma } from "@prisma/client";
import type { NormalizedPerfume } from "./types";

export const perfumeFullInclude = {
  brand: true,
  family: true,
  notes: { include: { note: true }, orderBy: { position: "asc" } },
  accords: { include: { accord: true }, orderBy: { strength: "desc" } },
  seasons: { include: { season: true } },
  occasions: { include: { occasion: true } },
  prices: { orderBy: { recordedAt: "desc" } },
} satisfies Prisma.PerfumeInclude;

export type PerfumeFull = Prisma.PerfumeGetPayload<{ include: typeof perfumeFullInclude }>;

export function toNormalized(p: PerfumeFull): NormalizedPerfume {
  const layer = (l: string) =>
    p.notes.filter((n) => n.layer === l).map((n) => ({ slug: n.note.slug, name: n.note.name, group: n.note.group }));
  const price = p.prices[0];
  return {
    externalRef: p.externalRef,
    slug: p.slug,
    name: p.name,
    brand: { slug: p.brand.slug, name: p.brand.name },
    year: p.year,
    concentration: p.concentration,
    gender: p.gender,
    family: p.family ? { slug: p.family.slug, name: p.family.name } : null,
    description: p.description,
    image: p.imageUrl ? { url: p.imageUrl, credit: p.imageCredit ?? "Source inconnue" } : null,
    perfumers: p.perfumers,
    timeOfDay: p.timeOfDay,
    notes: { top: layer("TOP"), heart: layer("HEART"), base: layer("BASE"), general: layer("GENERAL") },
    accords: p.accords.map((a) => ({ slug: a.accord.slug, name: a.accord.name, strength: a.strength })),
    seasons: Object.fromEntries(p.seasons.map((s) => [s.season.slug, s.score])),
    occasions: Object.fromEntries(p.occasions.map((o) => [o.occasion.slug, o.score])),
    projection: p.projection,
    longevity: p.longevity,
    sillage: p.sillage,
    intensity: p.intensity,
    rating: p.sourceRating,
    ratingCount: p.sourceRatingCount,
    price: price
      ? { eur: Number(price.priceEur), volumeMl: price.volumeMl, isEstimate: price.isEstimate, source: price.source ?? "" }
      : null,
    source: {
      name: p.sourceName ?? "Scentbase",
      url: p.sourceUrl,
      fetchedAt: p.sourceFetchedAt?.toISOString() ?? null,
      verified: p.dataVerified,
    },
  };
}
