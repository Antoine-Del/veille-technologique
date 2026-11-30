import { describe, expect, it } from "vitest";
import { DEMO_PERFUMES } from "../../prisma/data/demo-perfumes";
import { recommendForToday, seasonWeights, HEAT_THRESHOLD_C } from "@/lib/domain/recommendation";
import { isHeavy } from "@/lib/domain/profile";

const bySlug = (s: string) => DEMO_PERFUMES.find((p) => p.slug === s)!;

describe("recommendForToday", () => {
  it("renvoie au plus 3 parfums triés par score", () => {
    const { recommendations } = recommendForToday(DEMO_PERFUMES, { temperatureC: 18, occasion: "office" });
    expect(recommendations).toHaveLength(3);
    const scores = recommendations.map((r) => r.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it("n'affiche jamais un parfum lourd en pleine chaleur", () => {
    const { recommendations, excluded } = recommendForToday(DEMO_PERFUMES, { temperatureC: 31, occasion: "casual", weather: "sunny" });
    expect(recommendations.length).toBeGreaterThan(0);
    for (const r of recommendations) expect(isHeavy(r.perfume)).toBe(false);
    const excludedSlugs = excluded.map((e) => e.perfume.slug);
    expect(excludedSlugs).toContain("azzaro-the-most-wanted-edp-intense");
    expect(excludedSlugs).toContain("tom-ford-ombre-leather");
    expect(excludedSlugs).toContain("emporio-armani-stronger-with-you-absolutely");
  });

  it("autorise un parfum lourd en pleine chaleur si l'utilisateur le demande", () => {
    const { excluded } = recommendForToday(DEMO_PERFUMES, { temperatureC: HEAT_THRESHOLD_C + 4, allowHeavy: true });
    expect(excluded).toHaveLength(0);
  });

  it("recommande Coach for Men pour une journée décontractée à 22 °C et l'explique", () => {
    const { recommendations } = recommendForToday(DEMO_PERFUMES, { temperatureC: 22, occasion: "casual", timeOfDay: "DAY" });
    expect(recommendations[0].perfume.slug).toBe("coach-for-men");
    expect(recommendations[0].explanation).toBe(
      "Coach for Men est recommandé aujourd’hui : 22 °C, journée décontractée, profil frais et boisé, adapté au printemps/été.",
    );
  });

  it("préfère un parfum chaud pour une soirée d'hiver", () => {
    const { recommendations } = recommendForToday(DEMO_PERFUMES, { temperatureC: 2, occasion: "evening", timeOfDay: "EVENING", mood: "seductive" });
    expect(isHeavy(recommendations[0].perfume)).toBe(true);
  });

  it("pénalise un parfum porté hier", () => {
    const ctx = { temperatureC: 22, occasion: "casual" as const };
    const fresh = recommendForToday([bySlug("coach-for-men")], ctx).recommendations[0].score;
    const worn = recommendForToday([bySlug("coach-for-men")], ctx, [{ slug: "coach-for-men", daysAgo: 0 }]).recommendations[0].score;
    expect(worn).toBeLessThan(fresh);
  });

  it("déduit la saison du mois si la température est inconnue", () => {
    expect(seasonWeights(null, new Date("2026-07-14")).summer).toBe(1);
    expect(seasonWeights(null, new Date("2026-01-10")).winter).toBe(1);
  });
});
