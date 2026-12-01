import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe.configure({ mode: "serial" });

test("collection démo : statistiques et alertes", async ({ page }) => {
  await loginAsDemo(page);
  await expect(page.getByRole("heading", { name: "Ma collection" })).toBeVisible();
  await expect(page.getByText(/9 parfums/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Familles dominantes" })).toBeVisible();
  await expect(page.getByText("Tu as beaucoup de parfums gourmands pour l’hiver.")).toBeVisible();
  await page.getByRole("link", { name: "Vue liste" }).click();
  await expect(page.getByRole("table")).toContainText("Coach for Men");
});

test("recommandation du jour : 22 °C, décontracté", async ({ page }) => {
  await loginAsDemo(page, "/recommandation");
  await page.getByLabel("Ville (météo auto)").fill("");
  await page.getByLabel("Température (°C)").fill("22");
  await page.getByLabel("Occasion").selectOption("casual");
  await page.getByLabel("Moment").selectOption("DAY");
  await page.getByRole("button", { name: /Quel parfum porter aujourd’hui/ }).click();
  const first = page.getByTestId("explanation").first();
  await expect(first).toHaveText(
    "Coach for Men est recommandé aujourd’hui : 22 °C, journée décontractée, profil frais et boisé, adapté au printemps/été.",
  );
  await expect(page.getByTestId("explanation")).toHaveCount(3);
});

test("canicule : aucun parfum lourd recommandé", async ({ page }) => {
  await loginAsDemo(page, "/recommandation");
  await page.getByLabel("Ville (météo auto)").fill("");
  await page.getByLabel("Température (°C)").fill("32");
  await page.getByRole("button", { name: /Quel parfum porter aujourd’hui/ }).click();
  await expect(page.getByTestId("explanation").first()).toBeVisible();
  await expect(page.getByText(/écarté\(s\) à cause de la chaleur/)).toBeVisible();
  for (const name of ["The Most Wanted", "Ombré Leather", "Stronger With You Absolutely"]) {
    await expect(page.locator("ol li", { hasText: name }).filter({ has: page.getByTestId("explanation") })).toHaveCount(0);
  }
});

test("ajout en wishlist puis en collection depuis une fiche", async ({ page }) => {
  await loginAsDemo(page, "/parfum/hermes-terre-d-hermes-edt");
  await page.getByRole("button", { name: /Ajouter à ma collection/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Ajouté à ta collection" })).toBeVisible();
  await page.getByRole("button", { name: /Dans ma collection/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Retiré de ta collection" })).toBeVisible();
  await page.getByRole("button", { name: /Marquer comme porté aujourd’hui/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "porté aujourd’hui" })).toBeVisible();
});
