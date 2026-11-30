/**
 * Statistiques de collection et alertes intelligentes.
 */
import { findComplementary } from "./similarity";
import { allNotes, gourmandness, type Perfume } from "./profile";
import { seasonName } from "../taxonomy";

export interface WearCount {
  slug: string;
  count: number;
}

export interface Insight {
  kind: "warning" | "info" | "suggestion";
  message: string;
  perfumeSlug?: string;
}

const SEASONS = ["spring", "summer", "autumn", "winter"] as const;

export function collectionStats(collection: Perfume[], wears: WearCount[] = []) {
  const bySeason = Object.fromEntries(SEASONS.map((s) => [s, collection.filter((p) => (p.seasons[s] ?? 0) >= 60).length])) as Record<
    (typeof SEASONS)[number],
    number
  >;

  const tally = (items: { key: string; label: string }[]) => {
    const m = new Map<string, { label: string; count: number }>();
    for (const it of items) m.set(it.key, { label: it.label, count: (m.get(it.key)?.count ?? 0) + 1 });
    return [...m.entries()].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };

  const families = tally(collection.filter((p) => p.family).map((p) => ({ key: p.family!.slug, label: p.family!.name })));
  const notes = tally(collection.flatMap((p) => [...new Map(allNotes(p).map((n) => [n.slug, n])).values()].map((n) => ({ key: n.slug, label: n.name }))));
  const accords = tally(collection.flatMap((p) => p.accords.filter((a) => a.strength >= 50).map((a) => ({ key: a.slug, label: a.name }))));

  const wearMap = new Map(wears.map((w) => [w.slug, w.count]));
  const mostWorn = collection
    .map((p) => ({ perfume: p, count: wearMap.get(p.slug) ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const neverWorn = collection.filter((p) => !wearMap.get(p.slug));

  return { total: collection.length, bySeason, families, notes: notes.slice(0, 10), accords: accords.slice(0, 8), mostWorn, neverWorn };
}

export function collectionInsights(collection: Perfume[], catalog: Perfume[] = []): Insight[] {
  const out: Insight[] = [];
  if (collection.length === 0) {
    return [{ kind: "info", message: "Ta collection est vide : ajoute tes premiers parfums pour obtenir des conseils." }];
  }
  const n = collection.length;
  const stats = collectionStats(collection);

  // Couverture des saisons
  for (const s of SEASONS) {
    const share = stats.bySeason[s] / n;
    if (stats.bySeason[s] < 2 || share < 0.2) {
      const label = s === "summer" ? "d’été" : s === "spring" ? "de printemps" : s === "autumn" ? "d’automne" : "d’hiver";
      out.push({ kind: "warning", message: `Tu n’as pas assez de parfums ${label}.` });
    }
  }

  // Excès de gourmands pour l'hiver
  const winterGourmands = collection.filter((p) => gourmandness(p) >= 0.3 && (p.seasons.winter ?? 0) >= 70);
  if (winterGourmands.length >= 3 && winterGourmands.length / n >= 0.3) {
    out.push({ kind: "info", message: "Tu as beaucoup de parfums gourmands pour l’hiver." });
  }

  // Famille dominante
  const top = stats.families[0];
  if (top && n >= 4 && top.count / n >= 0.5) {
    out.push({ kind: "info", message: `La famille « ${top.label} » domine ta collection (${top.count}/${n}).` });
  }

  // Suggestion complémentaire
  const comp = findComplementary(collection, catalog, 1)[0];
  if (comp) {
    const fills = comp.fillsSeasons.map((s) => seasonName(s).toLowerCase()).join(", ");
    out.push({
      kind: "suggestion",
      perfumeSlug: comp.perfume.slug,
      message: `${comp.perfume.brand.name} ${comp.perfume.name} complète bien ta collection${fills ? ` (${fills})` : ""}.`,
    });
  }
  return out;
}
