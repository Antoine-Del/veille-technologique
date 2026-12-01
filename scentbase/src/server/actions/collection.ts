"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { invalidateCatalog } from "@/lib/services/perfume-service";
import { upsertNormalizedPerfume } from "@/lib/services/perfume-writer";
import { slugify } from "@/lib/utils";
import { ACCORDS, FAMILIES } from "@/lib/taxonomy";
import { manualPerfumeSchema } from "@/lib/validation";
import { formToObject, withUser, type ActionResult } from "./helpers";

const touch = (slug?: string) => {
  revalidatePath("/collection");
  revalidatePath("/wishlist");
  if (slug) revalidatePath(`/parfum/${slug}`);
};

export async function toggleCollection(perfumeId: string, slug?: string): Promise<ActionResult<{ owned: boolean }>> {
  return withUser(async (userId) => {
    const key = { userId_perfumeId: { userId, perfumeId } };
    const existing = await prisma.collectionItem.findUnique({ where: key });
    if (existing) {
      await prisma.collectionItem.delete({ where: key });
      touch(slug);
      return { ok: true as const, data: { owned: false as boolean }, message: "Retiré de ta collection" };
    }
    await prisma.collectionItem.create({ data: { userId, perfumeId } });
    // Un parfum possédé quitte la wishlist
    await prisma.wishlistItem.deleteMany({ where: { userId, perfumeId } });
    touch(slug);
    return { ok: true, data: { owned: true }, message: "Ajouté à ta collection" };
  });
}

export async function toggleWishlist(perfumeId: string, slug?: string): Promise<ActionResult<{ wished: boolean }>> {
  return withUser(async (userId) => {
    const key = { userId_perfumeId: { userId, perfumeId } };
    const existing = await prisma.wishlistItem.findUnique({ where: key });
    if (existing) {
      await prisma.wishlistItem.delete({ where: key });
      touch(slug);
      return { ok: true as const, data: { wished: false as boolean }, message: "Retiré de ta wishlist" };
    }
    await prisma.wishlistItem.create({ data: { userId, perfumeId } });
    touch(slug);
    return { ok: true, data: { wished: true }, message: "Ajouté à ta wishlist" };
  });
}

export async function setWishlistPriority(perfumeId: string, priority: number): Promise<ActionResult> {
  return withUser(async (userId) => {
    await prisma.wishlistItem.update({
      where: { userId_perfumeId: { userId, perfumeId } },
      data: { priority: Math.min(3, Math.max(1, Math.round(priority))) },
    });
    revalidatePath("/wishlist");
    return { ok: true };
  });
}

export async function updateCollectionItem(itemId: string, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const num = (k: string) => (fd.get(k) ? Number(fd.get(k)) : null);
    await prisma.collectionItem.updateMany({
      where: { id: itemId, userId },
      data: {
        volumeMl: num("volumeMl"),
        fillLevel: num("fillLevel"),
        isSample: fd.get("isSample") === "on",
        notes: (fd.get("notes") as string) || null,
      },
    });
    revalidatePath("/collection");
    return { ok: true };
  });
}

/** Ajout manuel d'un parfum absent de la base (origine USER, non vérifié) */
export async function addManualPerfume(_: unknown, fd: FormData): Promise<ActionResult<{ slug: string }>> {
  return withUser(async (userId) => {
    const parsed = manualPerfumeSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const d = parsed.data;
    let slug = slugify(`${d.brand} ${d.name}`);
    if (await prisma.perfume.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const toNotes = (xs: string[]) => xs.map((n) => ({ slug: slugify(n), name: n, group: null }));
    const fam = FAMILIES.find((f) => f.slug === d.family);
    const perfume = await upsertNormalizedPerfume(
      prisma,
      {
        externalRef: null,
        slug,
        name: d.name,
        brand: { slug: slugify(d.brand), name: d.brand },
        year: d.year ?? null,
        concentration: d.concentration ?? null,
        gender: d.gender ?? null,
        family: fam ? { slug: fam.slug, name: fam.name } : null,
        description: d.description ?? null,
        image: d.imageUrl ? { url: d.imageUrl, credit: "Ajout manuel" } : null,
        perfumers: [],
        timeOfDay: [],
        notes: { top: toNotes(d.topNotes), heart: toNotes(d.heartNotes), base: toNotes(d.baseNotes), general: [] },
        accords: d.accords
          .map((s, i) => ({ slug: s, name: ACCORDS.find((a) => a.slug === s)?.name ?? s, strength: Math.max(40, 100 - i * 12) }))
          .filter((a) => ACCORDS.some((x) => x.slug === a.slug)),
        seasons: Object.fromEntries(d.seasons.map((s) => [s, 80])),
        occasions: {},
        projection: null, longevity: null, sillage: null, intensity: null,
        rating: null, ratingCount: null, price: null,
        source: { name: "Ajout manuel", url: null, fetchedAt: null, verified: false },
      },
      "USER",
      userId,
    );
    await prisma.collectionItem.upsert({
      where: { userId_perfumeId: { userId, perfumeId: perfume.id } },
      update: {},
      create: { userId, perfumeId: perfume.id },
    });
    await invalidateCatalog();
    revalidatePath("/collection");
    return { ok: true, data: { slug }, message: "Parfum ajouté à ta collection" };
  });
}
