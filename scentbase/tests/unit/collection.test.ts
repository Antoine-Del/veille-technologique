import { describe, expect, it } from "vitest";
import { DEMO_PERFUMES } from "../../prisma/data/demo-perfumes";
import { collectionInsights, collectionStats } from "@/lib/domain/collection-stats";
import { comparePerfumes } from "@/lib/domain/comparison";

const p = (s: string) => DEMO_PERFUMES.find((x) => x.slug === s)!;
const winterHeavy = [
  "azzaro-the-most-wanted-edp-intense",
  "emporio-armani-stronger-with-you-absolutely",
  "rabanne-1-million-black-edp",
  "jean-paul-gaultier-scandal-pour-homme-le-parfum",
].map(p);

describe("statistiques de collection", () => {
  it("compte les parfums et identifie les jamais portés", () => {
    const s = collectionStats(winterHeavy, [{ slug: "rabanne-1-million-black-edp", count: 3 }]);
    expect(s.total).toBe(4);
    expect(s.mostWorn[0].perfume.slug).toBe("rabanne-1-million-black-edp");
    expect(s.neverWorn).toHaveLength(3);
    expect(s.bySeason.winter).toBe(4);
    expect(s.bySeason.summer).toBe(0);
  });

  it("alerte sur le manque de parfums d'été et l'excès de gourmands d'hiver", () => {
    const msgs = collectionInsights(winterHeavy, DEMO_PERFUMES).map((i) => i.message);
    expect(msgs).toContain("Tu n’as pas assez de parfums d’été.");
    expect(msgs).toContain("Tu as beaucoup de parfums gourmands pour l’hiver.");
    expect(msgs.some((m) => m.includes("complète bien ta collection"))).toBe(true);
  });

  it("collection vide : message d'accueil", () => {
    expect(collectionInsights([])[0].kind).toBe("info");
  });
});

describe("comparateur", () => {
  it("désigne le plus estival et le plus gourmand", () => {
    const res = comparePerfumes([p("coach-for-men"), p("azzaro-the-most-wanted-edp-intense")]);
    expect(res.highlights.find((h) => h.question.includes("estival"))!.winnerSlug).toBe("coach-for-men");
    expect(res.highlights.find((h) => h.question.includes("gourmand"))!.winnerSlug).toBe("azzaro-the-most-wanted-edp-intense");
  });

  it("refuse moins de 2 ou plus de 4 parfums", () => {
    expect(() => comparePerfumes([p("coach-for-men")])).toThrow();
    expect(() => comparePerfumes(DEMO_PERFUMES.slice(0, 5))).toThrow();
  });
});
