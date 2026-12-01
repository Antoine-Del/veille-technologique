import { describe, expect, it } from "vitest";
import { checkUpload, isSafeImageUrl, MAX_UPLOAD_BYTES } from "@/lib/photos/limits";
import { matchFeedRow, parseFeedRow, type Candidate } from "@/lib/catalog/feed-match";
import { parseCsv } from "@/lib/catalog/csv";

describe("envoi de photo", () => {
  it("accepte JPG, PNG, WebP de taille raisonnable", () => {
    expect(checkUpload({ size: 1000, type: "image/png" })).toBeNull();
    expect(checkUpload({ size: 1000, type: "image/jpeg" })).toBeNull();
    expect(checkUpload({ size: 1000, type: "image/webp" })).toBeNull();
  });
  it("refuse fichier vide, trop lourd ou autre format", () => {
    expect(checkUpload({ size: 0, type: "image/png" })).toMatch(/vide/);
    expect(checkUpload({ size: MAX_UPLOAD_BYTES + 1, type: "image/png" })).toMatch(/trop lourde/);
    expect(checkUpload({ size: 10, type: "image/gif" })).toMatch(/Format/);
    expect(checkUpload({ size: 10, type: "image/svg+xml" })).toMatch(/Format/);
  });
  it("n'accepte que des URL https", () => {
    expect(isSafeImageUrl("https://cdn.exemple.fr/a.png")).toBe(true);
    expect(isSafeImageUrl("http://cdn.exemple.fr/a.png")).toBe(false);
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeImageUrl("pas une url")).toBe(false);
  });
});

const cand = (o: Partial<Candidate> & { id: string; slug: string }): Candidate => ({
  name: "Bleu de Chanel", brandName: "Chanel", ean: null, concentration: "EDT", imageUrl: null, ...o,
});

describe("import de flux revendeur", () => {
  const csv = "ean,brand,name,concentration,image_url\n3145891264208,Chanel,Bleu de Chanel,Eau de Toilette,https://img.revendeur.fr/bleu.png\n,Chanel,Bleu de Chanel,,https://img.revendeur.fr/bleu2.png\n,Coach,Coach for Men,,http://insecure.fr/a.png\n,,,,\n";
  const rows = parseCsv(csv).map(parseFeedRow).filter((r): r is NonNullable<typeof r> => !!r);

  it("ignore les lignes incomplètes", () => {
    expect(rows).toHaveLength(3);
  });

  it("associe par EAN en priorité", () => {
    const c = cand({ id: "1", slug: "chanel-bleu-edt", ean: "3145891264208" });
    const idx = new Map([["3145891264208", [c]]]);
    const r = matchFeedRow(rows[0], [c], idx);
    expect(r).toMatchObject({ kind: "match", by: "ean" });
  });

  it("associe par marque + nom sans la concentration", () => {
    const c = cand({ id: "2", slug: "chanel-bleu-edt" });
    const r = matchFeedRow(rows[1], [c], new Map());
    expect(r).toMatchObject({ kind: "match", by: "name" });
  });

  it("départage par concentration (Eau de Toilette = EDT)", () => {
    const edt = cand({ id: "7", slug: "edt", concentration: "EDT" });
    const edp = cand({ id: "8", slug: "edp", concentration: "EDP" });
    const r = matchFeedRow({ brand: "Chanel", name: "Bleu de Chanel", concentration: "Eau de Toilette", imageUrl: "https://a.fr/x.png" }, [edt, edp], new Map());
    expect(r).toMatchObject({ kind: "match", candidate: { slug: "edt" } });
  });

  it("ne remplace jamais une photo existante", () => {
    const c = cand({ id: "3", slug: "chanel-bleu-edt", imageUrl: "/api/perfume-photos/x" });
    expect(matchFeedRow(rows[1], [c], new Map()).kind).toBe("has-image");
  });

  it("refuse une correspondance ambiguë", () => {
    const a = cand({ id: "4", slug: "a", concentration: "EDT" });
    const b = cand({ id: "5", slug: "b", concentration: "EDT" });
    expect(matchFeedRow(rows[1], [a, b], new Map()).kind).toBe("ambiguous");
  });

  it("refuse une URL non https, même si la fiche existe", () => {
    expect(matchFeedRow(rows[2], [cand({ id: "6", slug: "c", name: "Coach for Men", brandName: "Coach" })], new Map()).kind).toBe("invalid");
  });
});
