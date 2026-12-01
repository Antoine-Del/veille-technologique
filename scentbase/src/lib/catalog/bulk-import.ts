/**
 * Import en masse de NormalizedPerfume (dizaines de milliers de fiches) par lots.
 * Idempotent : un parfum déjà présent (même slug, ou même marque + nom qu'une fiche existante)
 * n'est pas recréé ; seules ses données communautaires (note, nombre d'avis) sont rafraîchies.
 * Les fiches de démonstration et les ajouts manuels ne sont jamais écrasés.
 */
import type { DataOrigin, PrismaClient } from "@prisma/client";
import type { NormalizedPerfume } from "../fragrance-data-provider/types";
import { buildSearchText } from "../services/perfume-writer";
import { ACCORDS } from "../taxonomy";
import { normalizeText, slugify } from "../utils";

const LAYERS = [["top", "TOP"], ["heart", "HEART"], ["base", "BASE"], ["general", "GENERAL"]] as const;

/** Clé de dédoublonnage : marque + nom (sans mention de concentration) + concentration */
export function dedupeKey(brandSlug: string, name: string, concentration?: string | null): string {
  const base = normalizeText(name)
    .replace(/\b(eau de (parfum|toilette|cologne)|extrait( de parfum)?|edt|edp)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `${brandSlug}|${base}|${concentration ?? ""}`;
}

export interface ImportReport {
  read: number;
  created: number;
  updated: number;
  skipped: number;
}

export async function bulkImportPerfumes(
  db: PrismaClient,
  perfumes: NormalizedPerfume[],
  opts: { origin?: DataOrigin; batchSize?: number; log?: (m: string) => void } = {},
): Promise<ImportReport> {
  const origin = opts.origin ?? "PROVIDER";
  const batchSize = opts.batchSize ?? 400;
  const log = opts.log ?? (() => {});
  const report: ImportReport = { read: perfumes.length, created: 0, updated: 0, skipped: 0 };

  // Accords connus
  for (const a of ACCORDS) await db.accord.upsert({ where: { slug: a.slug }, update: {}, create: a });
  const accordId = new Map((await db.accord.findMany({ select: { id: true, slug: true } })).map((a) => [a.slug, a.id]));

  // Fiches existantes : slugs + clés de dédoublonnage des fiches protégées (démo, manuelles)
  const existing = await db.perfume.findMany({ select: { slug: true, name: true, origin: true, concentration: true, brand: { select: { slug: true } } } });
  const existingSlugs = new Map(existing.map((p) => [p.slug, p.origin]));
  const protectedKeys = new Set(existing.filter((p) => p.origin !== origin).map((p) => dedupeKey(p.brand.slug, p.name, p.concentration)));

  // Slugs uniques dans le lot entrant
  const seen = new Set<string>();
  const unique: NormalizedPerfume[] = [];
  for (const p of perfumes) {
    if (protectedKeys.has(dedupeKey(p.brand.slug, p.name, p.concentration))) {
      report.skipped++;
      continue;
    }
    let slug = p.slug;
    for (let i = 2; seen.has(slug); i++) slug = `${p.slug}-${i}`;
    seen.add(slug);
    unique.push(slug === p.slug ? p : { ...p, slug });
  }

  for (let start = 0; start < unique.length; start += batchSize) {
    const batch = unique.slice(start, start + batchSize);
    const fresh = batch.filter((p) => !existingSlugs.has(p.slug));
    const known = batch.filter((p) => existingSlugs.get(p.slug) === origin);
    report.skipped += batch.length - fresh.length - known.length;

    // Données communautaires des fiches déjà importées
    for (const p of known) {
      await db.perfume.update({ where: { slug: p.slug }, data: { sourceRating: p.rating, sourceRatingCount: p.ratingCount } });
    }
    report.updated += known.length;
    if (!fresh.length) continue;

    // Marques et notes
    await db.brand.createMany({ data: dedupe(fresh.map((p) => ({ slug: p.brand.slug, name: p.brand.name })), "slug"), skipDuplicates: true });
    const allNotes = fresh.flatMap((p) => LAYERS.flatMap(([k]) => p.notes[k]));
    await db.note.createMany({ data: dedupe(allNotes.map((n) => ({ slug: n.slug, name: n.name, group: n.group ?? null })), "slug"), skipDuplicates: true });
    const brandId = new Map(
      (await db.brand.findMany({ where: { slug: { in: [...new Set(fresh.map((p) => p.brand.slug))] } }, select: { id: true, slug: true } })).map((b) => [b.slug, b.id]),
    );
    const noteId = new Map(
      (await db.note.findMany({ where: { slug: { in: [...new Set(allNotes.map((n) => n.slug))] } }, select: { id: true, slug: true } })).map((n) => [n.slug, n.id]),
    );

    // Parfums
    await db.perfume.createMany({
      skipDuplicates: true,
      data: fresh.map((p) => ({
        slug: p.slug,
        name: p.name,
        brandId: brandId.get(p.brand.slug)!,
        year: p.year,
        concentration: p.concentration,
        gender: p.gender,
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
      })),
    });
    const perfumeId = new Map(
      (await db.perfume.findMany({ where: { slug: { in: fresh.map((p) => p.slug) } }, select: { id: true, slug: true } })).map((p) => [p.slug, p.id]),
    );

    await db.perfumeNote.createMany({
      skipDuplicates: true,
      data: fresh.flatMap((p) =>
        LAYERS.flatMap(([k, layer]) => p.notes[k].map((n, i) => ({ perfumeId: perfumeId.get(p.slug)!, noteId: noteId.get(n.slug)!, layer, position: i }))),
      ),
    });
    await db.perfumeAccord.createMany({
      skipDuplicates: true,
      data: fresh.flatMap((p) =>
        p.accords.filter((a) => accordId.has(a.slug)).map((a) => ({ perfumeId: perfumeId.get(p.slug)!, accordId: accordId.get(a.slug)!, strength: a.strength })),
      ),
    });
    for (const p of fresh) existingSlugs.set(p.slug, origin);
    report.created += fresh.length;
    log(`  ${Math.min(start + batchSize, unique.length)}/${unique.length} (créés : ${report.created})`);
  }
  return report;
}

function dedupe<T extends Record<string, unknown>>(rows: T[], key: keyof T): T[] {
  const m = new Map<unknown, T>();
  for (const r of rows) if (!m.has(r[key])) m.set(r[key], r);
  return [...m.values()];
}

export { slugify };
