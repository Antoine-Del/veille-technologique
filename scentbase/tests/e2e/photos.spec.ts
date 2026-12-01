import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { loginAsDemo } from "./helpers";

// Photo de test générée à l'exécution (aucune image committée dans le dépôt)
const FIXTURE = "test-results/flacon-test.png";
test.beforeAll(async () => {
  mkdirSync("test-results", { recursive: true });
  const svg = Buffer.from('<svg width="900" height="1200"><rect x="300" y="200" width="300" height="800" rx="60" fill="#c8a96a"/></svg>');
  await sharp({ create: { width: 900, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: svg, top: 0, left: 0 }]).png().toFile(FIXTURE);
});

test("un membre envoie une photo : elle est recompressée et affichée sur la fiche", async ({ page }) => {
  await loginAsDemo(page, "/parfum/guerlain-vetiver-edt-1959");
  await page.locator('input[type="file"][name="photo"]').setInputFiles(FIXTURE);
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Photo ajoutée" })).toBeVisible();

  const img = page.locator('img[src^="/api/perfume-photos/"]');
  await expect(img).toBeVisible();
  const src = await img.getAttribute("src");
  const res = await page.request.get(src!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  await expect(page.getByText("Photo : membre Scentbase")).toBeVisible();
});

test("un fichier qui n'est pas une image est refusé", async ({ page }) => {
  await loginAsDemo(page, "/parfum/guerlain-vetiver-edt-1959");
  await page.locator('input[type="file"][name="photo"]').setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Format non accepté/ })).toBeVisible();
});
