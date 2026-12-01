import { expect, test } from "@playwright/test";

test("recherche puis ouverture d'une fiche parfum", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Rechercher un parfum").fill("terre hermès");
  await page.getByRole("button", { name: "Chercher" }).click();
  await expect(page).toHaveURL(/recherche\?q=/);
  await expect(page.getByTestId("result-count")).toContainText("parfum");
  await page.getByRole("link", { name: /Terre d'Hermès/ }).first().click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terre d'Hermès Eau de Toilette");
  await expect(page.getByRole("heading", { name: "Pyramide olfactive" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pierre à fusil" })).toBeVisible();
  await expect(page.getByText("Données inspirées de Fragrantica").first()).toBeVisible();
  // Donnée absente → « Non renseigné », jamais inventée
  await expect(page.getByText("Non renseigné").first()).toBeVisible();
});

test("catalogue : recherche par note sur tout le catalogue", async ({ page }) => {
  await page.goto("/recherche?note=Vétiver");
  await expect(page.getByTestId("result-count")).toContainText("parfum");
  await expect(page.locator("article").first()).toBeVisible();
});

test("filtres : parfums d'hiver au profil cuiré", async ({ page }) => {
  await page.goto("/recherche?season=winter&accord=leather");
  await expect(page.getByTestId("result-count")).toHaveText("1 parfum");
  await expect(page.getByRole("link", { name: /Ombré Leather/ })).toBeVisible();
});

test("comparateur : met en évidence le plus estival", async ({ page }) => {
  await page.goto("/comparateur?p=coach-for-men,azzaro-the-most-wanted-edp-intense");
  const card = page.locator("div", { hasText: "Lequel est le plus estival ?" }).last();
  await expect(card).toContainText("Coach Coach for Men");
  const gourmand = page.locator("div", { hasText: "Lequel est le plus gourmand ?" }).last();
  await expect(gourmand).toContainText("The Most Wanted");
});

test("pages protégées → redirection vers la connexion", async ({ page }) => {
  await page.goto("/collection");
  await expect(page).toHaveURL(/connexion\?callbackUrl=%2Fcollection/);
});
