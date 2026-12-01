/**
 * Similarité entre parfums : notes (pondérées par étage), accords (cosinus), famille, saisons.
 */
import { allNotes, type Perfume } from "./profile";

const LAYER_WEIGHT = { top: 0.8, heart: 1, base: 1.2, general: 1 } as const;

function noteVector(p: Perfume): Map<string, number> {
  const v = new Map<string, number>();
  for (const layer of ["top", "heart", "base", "general"] as const) {
    for (const n of p.notes[layer]) v.set(n.slug, Math.max(v.get(n.slug) ?? 0, LAYER_WEIGHT[layer]));
  }
  return v;
}

/** Jaccard pondéré */
export function weightedJaccard(a: Map<string, number>, b: Map<string, number>): number {
  const keys = new Set([...a.keys(), ...b.keys()]);
  let min = 0;
  let max = 0;
  for (const k of keys) {
    const x = a.get(k) ?? 0;
    const y = b.get(k) ?? 0;
    min += Math.min(x, y);
    max += Math.max(x, y);
  }
  return max === 0 ? 0 : min / max;
}

export function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, x] of a) {
    na += x * x;
    dot += x * (b.get(k) ?? 0);
  }
  for (const y of b.values()) nb += y * y;
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

const accordVector = (p: Perfume) => new Map(p.accords.map((a) => [a.slug, a.strength]));
const seasonVector = (p: Perfume) => new Map(Object.entries(p.seasons).map(([k, v]) => [k, v ?? 0]));

export interface SimilarityBreakdown {
  score: number; // 0 → 1
  notes: number;
  accords: number;
  family: number;
  seasons: number;
  sharedNotes: string[];
  sharedAccords: string[];
}

export function similarity(a: Perfume, b: Perfume): SimilarityBreakdown {
  const notes = weightedJaccard(noteVector(a), noteVector(b));
  const accords = cosine(accordVector(a), accordVector(b));
  const family = a.family && b.family ? (a.family.slug === b.family.slug ? 1 : a.family.slug.split("-")[0] === b.family.slug.split("-")[0] ? 0.5 : 0) : 0;
  const seasons = cosine(seasonVector(a), seasonVector(b));
  const score = 0.3 * notes + 0.4 * accords + 0.15 * family + 0.15 * seasons;
  const bNotes = new Set(allNotes(b).map((n) => n.slug));
  const bAcc = new Set(b.accords.map((x) => x.slug));
  return {
    score: Math.round(score * 1000) / 1000,
    notes,
    accords,
    family,
    seasons,
    sharedNotes: [...new Set(allNotes(a).filter((n) => bNotes.has(n.slug)).map((n) => n.name))],
    sharedAccords: a.accords.filter((x) => bAcc.has(x.slug)).map((x) => x.name),
  };
}

export function findSimilar(target: Perfume, candidates: Perfume[], limit = 6, minScore = 0.35) {
  return candidates
    .filter((c) => c.slug !== target.slug)
    .map((c) => ({ perfume: c, ...similarity(target, c) }))
    .filter((r) => r.score >= minScore)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

/** Alternatives moins chères : proches (≥ 0,5) et au moins 15 % moins chères (prix ramené au ml). */
export function cheaperAlternatives(target: Perfume, candidates: Perfume[], limit = 4) {
  if (!target.price) return [];
  const pricePerMl = (p: Perfume) => (p.price ? p.price.eur / p.price.volumeMl : Infinity);
  const ref = pricePerMl(target);
  return findSimilar(target, candidates, 50, 0.5)
    .filter((r) => pricePerMl(r.perfume) <= ref * 0.85)
    .slice(0, limit)
    .map((r) => ({ ...r, savingPct: Math.round(100 * (1 - pricePerMl(r.perfume) / ref)) }));
}

/**
 * Parfums complémentaires : pas trop proches de la collection (similarité max < 0,6), mais qui couvrent
 * des saisons ou des familles sous-représentées.
 */
export function findComplementary(collection: Perfume[], candidates: Perfume[], limit = 6) {
  const owned = new Set(collection.map((p) => p.slug));
  const seasonCoverage: Record<string, number> = { spring: 0, summer: 0, autumn: 0, winter: 0 };
  const familyCount: Record<string, number> = {};
  for (const p of collection) {
    for (const s of Object.keys(seasonCoverage)) if ((p.seasons[s as keyof typeof p.seasons] ?? 0) >= 60) seasonCoverage[s]++;
    if (p.family) familyCount[p.family.slug] = (familyCount[p.family.slug] ?? 0) + 1;
  }
  const n = Math.max(1, collection.length);
  const ownedTopAccords = new Set(collection.flatMap((p) => [...p.accords].sort((a, b) => b.strength - a.strength).slice(0, 2).map((a) => a.slug)));

  return candidates
    .filter((c) => !owned.has(c.slug))
    .map((c) => {
      const maxSim = collection.length ? Math.max(...collection.map((p) => similarity(c, p).score)) : 0;
      const gaps = (Object.keys(seasonCoverage) as (keyof typeof c.seasons)[]).filter(
        (s) => (c.seasons[s] ?? 0) >= 60 && seasonCoverage[s] / n < 0.35,
      );
      const newFamily = c.family ? !familyCount[c.family.slug] : false;
      const lead = [...c.accords].sort((a, b) => b.strength - a.strength)[0];
      const newAccord = lead && !ownedTopAccords.has(lead.slug) ? lead.name : null;
      const score = (1 - maxSim) * 0.45 + (gaps.length / 4) * 0.35 + (newFamily ? 0.1 : 0) + (newAccord ? 0.1 : 0);
      return { perfume: c, score: Math.round(score * 1000) / 1000, maxSimilarity: maxSim, fillsSeasons: gaps as string[], newFamily, newAccord };
    })
    .filter((r) => r.maxSimilarity < 0.6 && (r.fillsSeasons.length > 0 || r.newFamily || r.newAccord))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
