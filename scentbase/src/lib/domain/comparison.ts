/**
 * Comparateur 2 → 4 parfums : indices et mise en évidence des différences.
 */
import { gourmandIndex, summerIndex, versatilityIndex, type Perfume } from "./profile";

export interface ComparisonHighlight {
  question: string;
  winnerSlug: string | null;
  winnerName: string | null;
  values: { slug: string; value: number }[];
}

function pick(list: Perfume[], question: string, fn: (p: Perfume) => number): ComparisonHighlight {
  const values = list.map((p) => ({ slug: p.slug, value: fn(p) }));
  const max = Math.max(...values.map((v) => v.value));
  const leaders = values.filter((v) => v.value === max);
  // Égalité parfaite ou rien à départager → pas de vainqueur
  const winner = leaders.length === 1 && max > 0 ? list.find((p) => p.slug === leaders[0].slug)! : null;
  return { question, winnerSlug: winner?.slug ?? null, winnerName: winner ? `${winner.brand.name} ${winner.name}` : null, values };
}

export function comparePerfumes(list: Perfume[]) {
  if (list.length < 2 || list.length > 4) throw new Error("Le comparateur accepte 2 à 4 parfums");
  const pricePerMl = (p: Perfume) => (p.price ? p.price.eur / p.price.volumeMl : null);
  const highlights: ComparisonHighlight[] = [
    pick(list, "Lequel est le plus estival ?", summerIndex),
    pick(list, "Lequel est le plus gourmand ?", gourmandIndex),
    pick(list, "Lequel est le plus polyvalent ?", versatilityIndex),
    pick(list, "Lequel projette le plus ?", (p) => p.projection ?? 0),
    pick(list, "Lequel tient le plus longtemps ?", (p) => p.longevity ?? 0),
  ];
  const priced = list.filter((p) => pricePerMl(p) != null);
  if (priced.length >= 2) {
    const cheapest = pick(priced, "Lequel est le moins cher (au ml) ?", (p) => -(pricePerMl(p) as number));
    highlights.push({ ...cheapest, values: cheapest.values.map((v) => ({ ...v, value: -v.value })) });
  }

  // Accords et notes communs / propres à chacun
  const accordSets = list.map((p) => new Set(p.accords.map((a) => a.slug)));
  const commonAccords = [...accordSets[0]].filter((a) => accordSets.every((s) => s.has(a)));
  return {
    highlights,
    indices: list.map((p) => ({ slug: p.slug, summer: summerIndex(p), gourmand: gourmandIndex(p), versatility: versatilityIndex(p) })),
    commonAccords,
  };
}
