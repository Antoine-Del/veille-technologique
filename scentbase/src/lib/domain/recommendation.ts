/**
 * « Quel parfum porter aujourd'hui ? »
 * Classe les parfums de la collection selon la météo, la température, l'occasion, le moment,
 * l'humeur et le dress code. Règle stricte : aucun parfum lourd (vanillé, cuiré, ambré, sucré…)
 * en pleine chaleur, sauf si l'utilisateur l'autorise explicitement (`allowHeavy`).
 */
import { occasionName, seasonName, type OccasionSlug } from "../taxonomy";
import { freshness, isHeavy, mainAccords, suitedSeasons, type Perfume } from "./profile";

export type Weather = "sunny" | "cloudy" | "rainy" | "snowy" | "windy";
export type Mood = "fresh" | "confident" | "seductive" | "relaxed" | "cozy" | "energetic";
export type DressCode = "casual" | "smart-casual" | "formal" | "sport";
export type TimeOfDayValue = "MORNING" | "DAY" | "EVENING";

export interface DailyContext {
  temperatureC?: number | null;
  weather?: Weather | null;
  occasion?: OccasionSlug | null;
  timeOfDay?: TimeOfDayValue | null;
  mood?: Mood | null;
  dressCode?: DressCode | null;
  /** L'utilisateur demande explicitement un parfum lourd malgré la chaleur */
  allowHeavy?: boolean;
  date?: Date;
}

export interface RecentWear {
  slug: string;
  daysAgo: number;
}

export interface DailyRecommendation {
  perfume: Perfume;
  score: number;
  explanation: string;
  reasons: string[];
}

export interface ExcludedPerfume {
  perfume: Perfume;
  reason: string;
}

/** Seuil de « pleine chaleur » */
export const HEAT_THRESHOLD_C = 26;

const MOOD_ACCORDS: Record<Mood, string[]> = {
  fresh: ["citrus", "fresh", "fresh-spicy", "aquatic", "green", "aromatic"],
  energetic: ["citrus", "fresh-spicy", "fruity", "green", "tropical"],
  relaxed: ["aromatic", "lavender", "musky", "citrus", "powdery"],
  confident: ["woody", "amber", "leather", "earthy", "warm-spicy"],
  seductive: ["sweet", "vanilla", "amber", "boozy", "warm-spicy", "leather"],
  cozy: ["vanilla", "caramel", "amber", "tobacco", "sweet", "powdery"],
};

const DRESS_OCCASIONS: Record<DressCode, string[]> = {
  casual: ["casual", "daily"],
  "smart-casual": ["office", "daily", "date"],
  formal: ["wedding", "evening", "office"],
  sport: ["sport", "vacation"],
};

const OCCASION_PHRASE: Record<string, string> = {
  office: "journée au bureau",
  daily: "journée ordinaire",
  casual: "journée décontractée",
  date: "rendez-vous",
  evening: "soirée",
  sport: "séance de sport",
  wedding: "cérémonie",
  vacation: "journée de vacances",
};

/** Pondération des saisons selon la température (ou le mois si la température est inconnue) */
export function seasonWeights(temperatureC?: number | null, date = new Date()): Record<string, number> {
  if (temperatureC == null) {
    const m = date.getMonth();
    const s = m <= 1 || m === 11 ? "winter" : m <= 4 ? "spring" : m <= 7 ? "summer" : "autumn";
    return { spring: 0, summer: 0, autumn: 0, winter: 0, [s]: 1 };
  }
  const t = temperatureC;
  if (t >= 25) return { spring: 0, summer: 1, autumn: 0, winter: 0 };
  if (t >= 20) return { spring: 0.4, summer: 0.6, autumn: 0, winter: 0 };
  if (t >= 14) return { spring: 0.6, summer: 0, autumn: 0.4, winter: 0 };
  if (t >= 8) return { spring: 0, summer: 0, autumn: 0.7, winter: 0.3 };
  return { spring: 0, summer: 0, autumn: 0, winter: 1 };
}

/** Adjectifs de profil (« frais et boisé ») */
export function profileAdjectives(p: Perfume): string[] {
  const top = mainAccords(p, 4).map((a) => a.slug);
  const out: string[] = [];
  if (freshness(p) >= 0.4) out.push("frais");
  if (top.includes("woody")) out.push("boisé");
  if (top.some((s) => ["vanilla", "caramel", "sweet", "coconut"].includes(s))) out.push("gourmand");
  if (top.includes("leather")) out.push("cuiré");
  if (top.includes("amber") && !out.includes("gourmand")) out.push("ambré");
  if (top.includes("boozy")) out.push("liquoreux");
  if (top.includes("lavender") || top.includes("aromatic")) out.push("aromatique");
  if (top.includes("fruity") || top.includes("tropical")) out.push("fruité");
  if (top.includes("warm-spicy") || top.includes("fresh-spicy")) out.push("épicé");
  return [...new Set(out)].slice(0, 2);
}

const joinFr = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs[xs.length - 1]}`);

export function buildExplanation(p: Perfume, ctx: DailyContext): string {
  const parts: string[] = [];
  if (ctx.temperatureC != null) parts.push(`${Math.round(ctx.temperatureC)} °C`);
  if (ctx.occasion) parts.push(OCCASION_PHRASE[ctx.occasion] ?? occasionName(ctx.occasion));
  const adj = profileAdjectives(p);
  if (adj.length) parts.push(`profil ${joinFr(adj)}`);
  const seasons = suitedSeasons(p, 70);
  if (seasons.length && seasons.length < 4) parts.push(`adapté ${seasonsPhrase(seasons)}`);
  else if (seasons.length === 4) parts.push("adapté à toutes les saisons");
  return `${p.name} est recommandé aujourd’hui : ${parts.join(", ")}.`;
}

function seasonsPhrase(seasons: string[]): string {
  const names = seasons.map((s) => seasonName(s).toLowerCase());
  const art = seasons[0] === "summer" || seasons[0] === "autumn" || seasons[0] === "winter" ? "à l’" : "au ";
  return `${art}${names.join("/")}`;
}

export function recommendForToday(
  collection: Perfume[],
  ctx: DailyContext,
  recent: RecentWear[] = [],
  limit = 3,
): { recommendations: DailyRecommendation[]; excluded: ExcludedPerfume[] } {
  const weights = seasonWeights(ctx.temperatureC, ctx.date);
  const hot = ctx.temperatureC != null && ctx.temperatureC >= HEAT_THRESHOLD_C;
  const warm = ctx.temperatureC != null && ctx.temperatureC >= 22;
  const excluded: ExcludedPerfume[] = [];
  const scored: DailyRecommendation[] = [];

  for (const p of collection) {
    const heavy = isHeavy(p);
    if (hot && heavy && !ctx.allowHeavy) {
      excluded.push({ perfume: p, reason: `Trop lourd pour ${Math.round(ctx.temperatureC!)} °C (profil ${joinFr(profileAdjectives(p)) || "chaud"})` });
      continue;
    }
    const reasons: string[] = [];
    // Saison / température (35)
    const seasonFit = Object.entries(weights).reduce((s, [k, w]) => s + w * ((p.seasons[k as keyof typeof p.seasons] ?? 0) / 100), 0);
    let score = 35 * seasonFit;
    if (seasonFit >= 0.7) reasons.push("saison idéale");
    // Occasion (25)
    if (ctx.occasion) {
      const occ = (p.occasions[ctx.occasion] ?? 0) / 100;
      score += 25 * occ;
      if (occ >= 0.7) reasons.push(`idéal pour : ${occasionName(ctx.occasion).toLowerCase()}`);
    } else score += 12.5;
    // Moment de la journée (10)
    if (ctx.timeOfDay) score += p.timeOfDay.includes(ctx.timeOfDay) ? 10 : p.timeOfDay.length ? 2 : 5;
    else score += 5;
    // Humeur (15)
    if (ctx.mood) {
      const wanted = new Set(MOOD_ACCORDS[ctx.mood]);
      const total = p.accords.reduce((s, a) => s + a.strength, 0) || 1;
      const match = p.accords.filter((a) => wanted.has(a.slug)).reduce((s, a) => s + a.strength, 0) / total;
      score += 15 * Math.min(1, match * 1.5);
      if (match >= 0.4) reasons.push("colle à ton humeur");
    } else score += 7.5;
    // Dress code (10)
    if (ctx.dressCode) {
      const occs = DRESS_OCCASIONS[ctx.dressCode];
      score += 10 * (Math.max(...occs.map((o) => p.occasions[o] ?? 0)) / 100);
    } else score += 5;
    // Variété (5) : pénalise un parfum porté très récemment
    const last = recent.filter((r) => r.slug === p.slug).sort((a, b) => a.daysAgo - b.daysAgo)[0];
    score += last ? Math.min(5, last.daysAgo * 1.25) : 5;
    if (last && last.daysAgo <= 1) reasons.push("porté récemment");
    // Chaleur modérée : malus pour les parfums lourds
    if (warm && heavy) score -= ctx.allowHeavy ? 0 : 12;
    // Météo
    if (ctx.weather === "rainy" || ctx.weather === "snowy") score += 2 * (1 - freshness(p));
    if (ctx.weather === "sunny" && warm) score += 3 * freshness(p);

    scored.push({ perfume: p, score: Math.round(score * 10) / 10, explanation: buildExplanation(p, ctx), reasons });
  }

  scored.sort((a, b) => b.score - a.score);
  return { recommendations: scored.slice(0, limit), excluded };
}
