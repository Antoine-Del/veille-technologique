import { describe, expect, it } from "vitest";
import { DEMO_PERFUMES } from "../../prisma/data/demo-perfumes";
import { cheaperAlternatives, cosine, findComplementary, findSimilar, similarity, weightedJaccard } from "@/lib/domain/similarity";

const p = (s: string) => DEMO_PERFUMES.find((x) => x.slug === s)!;

describe("similarité", () => {
  it("vaut 1 pour un parfum comparé à lui-même", () => {
    expect(similarity(p("chanel-bleu-de-chanel-edt"), p("chanel-bleu-de-chanel-edt")).score).toBeCloseTo(1, 2);
  });

  it("est symétrique", () => {
    const a = p("tom-ford-ombre-leather");
    const b = p("coach-for-men");
    expect(similarity(a, b).score).toBeCloseTo(similarity(b, a).score, 5);
  });

  it("rapproche Bleu de Chanel de Terre d'Hermès plutôt que de The Most Wanted", () => {
    const bleu = p("chanel-bleu-de-chanel-edt");
    expect(similarity(bleu, p("hermes-terre-d-hermes-edt")).score).toBeGreaterThan(similarity(bleu, p("azzaro-the-most-wanted-edp-intense")).score);
  });

  it("findSimilar exclut le parfum lui-même", () => {
    const res = findSimilar(p("coach-for-men"), DEMO_PERFUMES);
    expect(res.every((r) => r.perfume.slug !== "coach-for-men")).toBe(true);
  });

  it("primitives mathématiques", () => {
    expect(weightedJaccard(new Map([["a", 1]]), new Map([["a", 1]]))).toBe(1);
    expect(weightedJaccard(new Map(), new Map())).toBe(0);
    expect(cosine(new Map([["a", 1]]), new Map([["b", 1]]))).toBe(0);
  });

  it("alternatives moins chères : toutes moins chères au ml", () => {
    const target = p("chanel-bleu-de-chanel-edt");
    const ref = target.price!.eur / target.price!.volumeMl;
    for (const alt of cheaperAlternatives(target, DEMO_PERFUMES)) {
      expect(alt.perfume.price!.eur / alt.perfume.price!.volumeMl).toBeLessThan(ref);
    }
  });

  it("complémentaires : proposent des parfums frais à une collection très hivernale", () => {
    const winter = ["azzaro-the-most-wanted-edp-intense", "emporio-armani-stronger-with-you-absolutely", "tom-ford-ombre-leather"].map(p);
    const res = findComplementary(winter, DEMO_PERFUMES);
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].fillsSeasons).toContain("spring");
    expect(res.some((r) => winter.includes(r.perfume))).toBe(false);
  });
});
