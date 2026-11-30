"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { wearLogSchema } from "@/lib/validation";
import { formToObject, withUser, type ActionResult } from "./helpers";

/** « Marquer comme porté aujourd'hui » (rapide) */
export async function markWornToday(perfumeId: string, slug?: string): Promise<ActionResult> {
  return withUser(async (userId) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const already = await prisma.wearLog.findFirst({ where: { userId, perfumeId, wornAt: { gte: start } } });
    if (already) return { ok: true, message: "Déjà noté comme porté aujourd’hui" };
    await prisma.wearLog.create({ data: { userId, perfumeId } });
    revalidatePath("/collection");
    revalidatePath("/historique");
    if (slug) revalidatePath(`/parfum/${slug}`);
    return { ok: true, message: "Noté comme porté aujourd’hui" };
  });
}

/** Entrée détaillée d'historique de port */
export async function logWear(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = wearLogSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const { occasion, ...d } = parsed.data;
    const occ = occasion ? await prisma.occasion.findUnique({ where: { slug: occasion } }) : null;
    await prisma.wearLog.create({ data: { userId, ...d, occasionId: occ?.id ?? null } });
    revalidatePath("/historique");
    revalidatePath("/collection");
    return { ok: true, message: "Port enregistré" };
  });
}

export async function deleteWearLog(id: string): Promise<ActionResult> {
  return withUser(async (userId) => {
    await prisma.wearLog.deleteMany({ where: { id, userId } });
    revalidatePath("/historique");
    return { ok: true };
  });
}
