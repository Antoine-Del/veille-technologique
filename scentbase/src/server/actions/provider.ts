"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getRemoteProvider, ProviderError } from "@/lib/fragrance-data-provider";
import { invalidateCatalog } from "@/lib/services/perfume-service";
import { upsertNormalizedPerfume } from "@/lib/services/perfume-writer";
import { withUser, type ActionResult } from "./helpers";

/** Recherche sur la source distante (si activée) */
export async function searchRemote(query: string): Promise<ActionResult<{ externalRef: string; name: string; brand: string }[]>> {
  return withUser(async () => {
    const provider = getRemoteProvider();
    if (!provider) return { ok: false, error: "La récupération externe est désactivée (FRAGRANCE_PROVIDER=local)." };
    try {
      return { ok: true, data: await provider.search(query, { limit: 10 }) };
    } catch (e) {
      return { ok: false, error: e instanceof ProviderError ? e.message : "Source indisponible" };
    }
  });
}

/** Importe une fiche unique depuis la source (à la demande d'un utilisateur, jamais en masse) */
export async function importFromProvider(externalRef: string): Promise<ActionResult<{ slug: string }>> {
  return withUser(async () => {
    const provider = getRemoteProvider();
    if (!provider) return { ok: false, error: "La récupération externe est désactivée." };
    try {
      const data = await provider.getPerfume(externalRef);
      if (!data) return { ok: false, error: "Fiche introuvable ou illisible." };
      await upsertNormalizedPerfume(prisma, data, "PROVIDER");
      await invalidateCatalog();
      revalidatePath("/recherche");
      return { ok: true, data: { slug: data.slug } };
    } catch (e) {
      return { ok: false, error: e instanceof ProviderError ? e.message : "Source indisponible" };
    }
  });
}
