import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/catalog/csv";
import { cleanParfumoName, mapConcentration, normalizeParfumoRow } from "@/lib/catalog/parfumo";

describe("CSV", () => {
  it("gère guillemets, virgules et retours à la ligne", () => {
    const rows = parseCsv('a,b\n1,"x, y"\n2,"ligne\nsuite ""cité"""\n');
    expect(rows).toEqual([{ a: "1", b: "x, y" }, { a: "2", b: 'ligne\nsuite "cité"' }]);
  });
});

describe("Parfumo", () => {
  it("nettoie les noms qui contiennent marque, année et concentration", () => {
    expect(cleanParfumoName("Bleu de Chanel Chanel 2010 Eau de Toilette", "Chanel")).toEqual({ name: "Bleu de Chanel", year: 2010, concentration: "Eau de Toilette" });
    expect(cleanParfumoName("Flower Power Ramón Monegal 2022 Eau de Parfum", "Ramón Monegal").name).toBe("Flower Power");
    expect(cleanParfumoName("Bleu de Chanel Parfum", "Chanel")).toEqual({ name: "Bleu de Chanel", year: null, concentration: "Parfum" });
    expect(cleanParfumoName("Le 1940 Bleu de Chanel", "Chanel").name).toBe("Le 1940 Bleu de Chanel");
    expect(cleanParfumoName("Tidal Pool", "CB I Hate Perfume")).toEqual({ name: "Tidal Pool", year: null, concentration: null });
    expect(cleanParfumoName("Chanel 2012 Eau de Toilette", "Chanel", "https://www.parfumo.com/Perfumes/Chanel/Les_Exclusifs_de_Chanel__1932_Eau_de_Toilette").name).toBe("1932");
  });

  it("convertit les concentrations", () => {
    expect(mapConcentration("Eau de Toilette")).toBe("EDT");
    expect(mapConcentration("Extrait de Parfum")).toBe("EXTRAIT");
    expect(mapConcentration("NA")).toBeNull();
  });

  const row = {
    Number: "1", Name: "Bleu de Chanel Chanel 2010 Eau de Toilette", Brand: "Chanel", Release_Year: "2010", Concentration: "NA",
    Rating_Value: "7.9", Rating_Count: "1234", Main_Accords: "Fresh, Woody, Spicy", Top_Notes: "Grapefruit, Lemon", Middle_Notes: "Ginger",
    Base_Notes: "Incense, Vetiver", Perfumers: "Jacques Polge", URL: "https://www.parfumo.com/Perfumes/Chanel/Bleu_de_Chanel",
  };

  it("normalise une ligne complète sans rien inventer", () => {
    const p = normalizeParfumoRow(row)!;
    expect(p.name).toBe("Bleu de Chanel");
    expect(p.concentration).toBe("EDT");
    expect(p.year).toBe(2010);
    expect(p.accords.map((a) => a.slug)).toEqual(["fresh", "woody", "warm-spicy"]);
    expect(p.notes.top.map((n) => n.name)).toEqual(["Pamplemousse", "Citron"]);
    expect(p.notes.base[0].name).toBe("Encens");
    expect(p.rating).toBe(7.9);
    expect(p.ratingCount).toBe(1234);
    expect(p.source.name).toBe("Parfumo");
    expect(p.seasons).toEqual({});
    expect(p.projection).toBeNull();
    expect(p.gender).toBeNull();
  });

  it("écarte les lignes sans accords ni notes, ou qui ne sont pas des parfums", () => {
    expect(normalizeParfumoRow({ ...row, Main_Accords: "NA", Top_Notes: "NA", Middle_Notes: "NA", Base_Notes: "NA" })).toBeNull();
    expect(normalizeParfumoRow({ ...row, Main_Accords: "NA" })!.accords).toEqual([]);
    expect(normalizeParfumoRow({ ...row, Top_Notes: "NA", Middle_Notes: "NA", Base_Notes: "NA" })!.notes.top).toEqual([]);
    expect(normalizeParfumoRow({ ...row, Name: "Bleu de Chanel Chanel 2010 After Shave Lotion" })).toBeNull();
  });
});

describe("noms multi-écritures", () => {
  it("garde la partie latine", async () => {
    const { latinOnly } = await import("@/lib/catalog/parfumo");
    expect(latinOnly("Lattafa / لطافة")).toBe("Lattafa");
    expect(latinOnly("Ajwad اجواد")).toBe("Ajwad");
    expect(latinOnly("Valery Sokolov / Валерий Соколов")).toBe("Valery Sokolov");
    expect(latinOnly("Terre d'Hermès")).toBe("Terre d'Hermès");
  });
});
