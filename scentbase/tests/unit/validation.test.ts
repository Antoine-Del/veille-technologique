import { describe, expect, it } from "vitest";
import { dailyContextSchema, registerSchema, reviewSchema, searchParamsSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { scaleLabel, PROJECTION_SCALE, NOT_PROVIDED } from "@/lib/taxonomy";
import { wmoToWeather } from "@/lib/services/weather";
import { DEMO_PERFUMES } from "../../prisma/data/demo-perfumes";

describe("validation", () => {
  it("note d'avis entre 1 et 10", () => {
    expect(reviewSchema.safeParse({ perfumeId: "x", rating: "11" }).success).toBe(false);
    expect(reviewSchema.safeParse({ perfumeId: "x", rating: "7" }).success).toBe(true);
  });
  it("mot de passe de 8 caractères minimum", () => {
    expect(registerSchema.safeParse({ name: "Ab", email: "a@b.fr", password: "short" }).success).toBe(false);
  });
  it("contexte du jour : champs vides ignorés, case à cocher convertie", () => {
    const r = dailyContextSchema.parse({ temperatureC: "", occasion: "office", allowHeavy: "on" });
    expect(r.temperatureC).toBeUndefined();
    expect(r.allowHeavy).toBe(true);
  });
  it("filtres de recherche : valeurs invalides rejetées", () => {
    expect(searchParamsSchema.safeParse({ season: "mousson" }).success).toBe(false);
    expect(searchParamsSchema.parse({}).page).toBe(1);
  });
});

describe("utilitaires", () => {
  it("slugify", () => expect(slugify("Terre d'Hermès")).toBe("terre-d-hermes"));
  it("échelles : « Non renseigné » si absent", () => {
    expect(scaleLabel(PROJECTION_SCALE, null)).toBe(NOT_PROVIDED);
    expect(scaleLabel(PROJECTION_SCALE, 4)).toBe("Forte");
  });
  it("codes météo WMO", () => {
    expect(wmoToWeather(0)).toBe("sunny");
    expect(wmoToWeather(63)).toBe("rainy");
    expect(wmoToWeather(73)).toBe("snowy");
    expect(wmoToWeather(3, 50)).toBe("windy");
  });
});

describe("jeu de démonstration", () => {
  it("contient les 12 parfums demandés, complets", () => {
    expect(DEMO_PERFUMES).toHaveLength(12);
    for (const p of DEMO_PERFUMES) {
      expect(p.notes.top.length + p.notes.heart.length + p.notes.base.length).toBeGreaterThan(0);
      expect(p.accords.length).toBeGreaterThan(0);
      expect(Object.keys(p.seasons)).toHaveLength(4);
      expect(Object.keys(p.occasions).length).toBeGreaterThan(0);
      expect(p.projection).not.toBeNull();
      expect(p.longevity).not.toBeNull();
      expect(p.family).not.toBeNull();
      expect(p.description).toBeTruthy();
      expect(p.source.name).toBe("Fragrantica");
      // Aucune note communautaire inventée
      expect(p.rating).toBeNull();
    }
    expect(new Set(DEMO_PERFUMES.map((p) => p.slug)).size).toBe(12);
  });
});
