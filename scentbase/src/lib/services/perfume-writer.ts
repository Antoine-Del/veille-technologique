/**
 * Persistance d'un `NormalizedPerfume` (quelle que soit la source) dans PostgreSQL.
 * Utilisé par le seed, l'import depuis un fournisseur et l'ajout manuel.
 */
import type { DataOrigin, PrismaClient } from "@prisma/client";
import type { NormalizedPerfume } from "../fragrance-data-provider/types";
import { ACCORDS, FAMILIES } from "../taxonomy";
import { normalizeText } from "../utils";

export function buildSearchText(p: NormalizedPerfume): string {
  const parts = [
    p.name,
    p.brand.name,
    p.family?.name ?? "",
    ...p.perfumers,
    ...[...p.notes.top, ...p.notes.heart, ...p.notes.base, ...p.notes.general].map((n) => n.name),
    ...p.accords.map((a) => a.name),
  ];
  return normalizeText(parts.join(" "));
}

export async function upsertNormalizedPerfume(
  db: PrismaClient,
  p: NormalizedPerfume,
  origin: DataOrigin,
  createdById?: string,
) {
  const brand = await db.brand.upsert({
    where: { slug: p.brand.slug },
    update: {},
    create: { slug: p.brand.slug, name: p.brand.name },
  });

  let familyId: string | null = null;
  if (p.family) {
    const known = FAMILIES.find((f) => f.slug === p.family!.slug);
    const fam = await db.fragranceFamily.upsert({
      where: { slug: p.family.slug },
      update: {},
      create: { slug: p.family.slug, name: known?.name ?? p.family.name },
    });
    familyId = fam.id;
  }

  const priceVolume = p.price?.volumeMl;
  const data = {
    name: p.name,
    brandId: brand.id,
    year: p.year,
    concentration: p.concentration,
    gender: p.gender,
    familyId,
    description: p.description,
    imageUrl: p.image?.url ?? null,
    imageCredit: p.image?.credit ?? null,
    perfumers: p.perfumers,
    timeOfDay: p.timeOfDay,
    projection: p.projection,
    longevity: p.longevity,
    sillage: p.sillage,
    intensity: p.intensity,
    sourceRating: p.rating,
    sourceRatingCount: p.ratingCount,
    origin,
    sourceName: p.source.name,
    sourceUrl: p.source.url,
    sourceFetchedAt: p.source.fetchedAt ? new Date(p.source.fetchedAt) : null,
    dataVerified: p.source.verified,
    externalRef: p.externalRef,
    searchText: buildSearchText(p),
  };

  const perfume = await db.perfume.upsert({
    where: { slug: p.slug },
    update: data,
    create: { slug: p.slug, ...data, createdById },
  });

  // Relations : on remplace intégralement
  await db.$transaction([
    db.perfumeNote.deleteMany({ where: { perfumeId: perfume.id } }),
    db.perfumeAccord.deleteMany({ where: { perfumeId: perfume.id } }),
    db.perfumeSeason.deleteMany({ where: { perfumeId: perfume.id } }),
    db.perfumeOccasion.deleteMany({ where: { perfumeId: perfume.id } }),
  ]);

  const layers = [
    ["TOP", p.notes.top],
    ["HEART", p.notes.heart],
    ["BASE", p.notes.base],
    ["GENERAL", p.notes.general],
  ] as const;
  for (const [layer, list] of layers) {
    for (const [i, n] of list.entries()) {
      const note = await db.note.upsert({
        where: { slug: n.slug },
        update: {},
        create: { slug: n.slug, name: n.name, group: n.group ?? null },
      });
      await db.perfumeNote.upsert({
        where: { perfumeId_noteId_layer: { perfumeId: perfume.id, noteId: note.id, layer } },
        update: { position: i },
        create: { perfumeId: perfume.id, noteId: note.id, layer, position: i },
      });
    }
  }

  for (const a of p.accords) {
    const known = ACCORDS.find((x) => x.slug === a.slug);
    const accord = await db.accord.upsert({
      where: { slug: a.slug },
      update: {},
      create: { slug: a.slug, name: known?.name ?? a.name, color: known?.color ?? null },
    });
    await db.perfumeAccord.create({ data: { perfumeId: perfume.id, accordId: accord.id, strength: Math.round(a.strength) } });
  }

  for (const [slug, score] of Object.entries(p.seasons)) {
    if (score == null) continue;
    const season = await db.season.findUnique({ where: { slug } });
    if (season) await db.perfumeSeason.create({ data: { perfumeId: perfume.id, seasonId: season.id, score } });
  }
  for (const [slug, score] of Object.entries(p.occasions)) {
    if (score == null) continue;
    const occ = await db.occasion.findUnique({ where: { slug } });
    if (occ) await db.perfumeOccasion.create({ data: { perfumeId: perfume.id, occasionId: occ.id, score } });
  }

  if (p.price && priceVolume) {
    const existing = await db.priceHistory.findFirst({ where: { perfumeId: perfume.id, source: p.price.source } });
    if (!existing) {
      await db.priceHistory.create({
        data: {
          perfumeId: perfume.id,
          priceEur: p.price.eur,
          volumeMl: priceVolume,
          isEstimate: p.price.isEstimate,
          source: p.price.source,
          retailer: p.price.retailer ?? null,
          url: p.price.url ?? null,
        },
      });
    }
  }
  return perfume;
}
