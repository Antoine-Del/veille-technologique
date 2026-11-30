import type { Page } from "@playwright/test";

export const DEMO = { email: "demo@scentbase.app", password: "demo1234" };

export async function loginAsDemo(page: Page, callbackUrl = "/collection") {
  await page.goto(`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  await page.getByLabel("Email").fill(DEMO.email);
  await page.getByLabel("Mot de passe").fill(DEMO.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname === callbackUrl);
}
