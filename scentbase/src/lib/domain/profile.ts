/**
 * Indicateurs dérivés d'un parfum, calculés uniquement à partir de ses données (accords, saisons, occasions).
 */
import type { NormalizedPerfume } from "../fragrance-data-provider/types";
import { FRESH_ACCORDS, GOURMAND_ACCORDS, HEAVY_ACCORDS } from "../taxonomy";

export type Perfume = NormalizedPerfume;

const accordScore = (p: Perfume, set: Set<string>) => {
  const total = p.accords.reduce((s, a) => s + a.strength, 0);
  if (!total) return 0;
  return p.accords.filter((a) => set.has(a.slug)).reduce((s, a) => s + a.strength, 0) / total;
};

/** Poids des accords lourds (vanille, cuir, ambre, sucré…) : 0 → 1 */
export const heaviness = (p: Perfume) => accordScore(p, HEAVY_ACCORDS);
/** Poids des accords frais : 0 → 1 */
export const freshness = (p: Perfume) => accordScore(p, FRESH_ACCORDS);
/** Poids des accords gourmands : 0 → 1 */
export const gourmandness = (p: Perfume) => accordScore(p, GOURMAND_ACCORDS);

/** Un parfum est « lourd » si ses accords dominants sont lourds, ou si son accord principal l'est. */
export function isHeavy(p: Perfume): boolean {
  const top = [...p.accords].sort((a, b) => b.strength - a.strength)[0];
  return heaviness(p) >= 0.4 || (!!top && HEAVY_ACCORDS.has(top.slug) && heaviness(p) >= 0.25);
}

export function seasonScore(p: Perfume, s: "spring" | "summer" | "autumn" | "winter"): number {
  return p.seasons[s] ?? 0;
}

/** Saisons « adaptées » (score ≥ 60) */
export function suitedSeasons(p: Perfume, threshold = 60): string[] {
  return (["spring", "summer", "autumn", "winter"] as const).filter((s) => (p.seasons[s] ?? 0) >= threshold);
}

/** Score estival 0 → 100 : saison été + fraîcheur − lourdeur */
export function summerIndex(p: Perfume): number {
  const v = 0.6 * (p.seasons.summer ?? 0) + 40 * freshness(p) - 25 * heaviness(p) + 10;
  return Math.round(Math.max(0, Math.min(100, v)));
}

/** Score gourmand 0 → 100 */
export function gourmandIndex(p: Perfume): number {
  return Math.round(100 * Math.min(1, gourmandness(p) * 1.6));
}

/** Polyvalence 0 → 100 : nombre de saisons, d'occasions et de moments couverts */
export function versatilityIndex(p: Perfume): number {
  const seasons = Object.values(p.seasons).filter((v) => (v ?? 0) >= 55).length / 4;
  const occ = Object.values(p.occasions);
  const occasions = occ.length ? occ.filter((v) => (v ?? 0) >= 60).length / occ.length : 0;
  const tod = p.timeOfDay.length / 3;
  return Math.round(100 * (0.45 * seasons + 0.4 * occasions + 0.15 * tod));
}

/** Accords principaux (ordonnés) */
export const mainAccords = (p: Perfume, n = 3) => [...p.accords].sort((a, b) => b.strength - a.strength).slice(0, n);

export const allNotes = (p: Perfume) => [...p.notes.top, ...p.notes.heart, ...p.notes.base, ...p.notes.general];
