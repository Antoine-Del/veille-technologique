"use server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { profileSchema } from "@/lib/validation";
import { withUser, type ActionResult } from "./helpers";

export async function updateProfile(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = profileSchema.safeParse({
      name: fd.get("name"),
      city: fd.get("city"),
      bio: fd.get("bio"),
      image: fd.get("image"),
      favoriteNotes: fd.getAll("favoriteNotes"),
      dislikedNotes: fd.getAll("dislikedNotes"),
      favoriteFamilies: fd.getAll("favoriteFamilies"),
      favoriteAccords: fd.getAll("favoriteAccords"),
    });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    await prisma.user.update({ where: { id: userId }, data: parsed.data });
    revalidatePath("/profil");
    return { ok: true, message: "Profil mis à jour" };
  });
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Mot de passe actuel requis"),
    next: z.string().min(8, "Nouveau mot de passe : 8 caractères minimum").max(100),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "Les deux nouveaux mots de passe ne correspondent pas", path: ["confirm"] });

export async function changePassword(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = passwordSchema.safeParse({ current: fd.get("current"), next: fd.get("next"), confirm: fd.get("confirm") });
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!user?.passwordHash) return { ok: false, error: "Ce compte utilise la connexion Google : pas de mot de passe à changer." };
    if (!(await bcrypt.compare(parsed.data.current, user.passwordHash))) return { ok: false, error: "Mot de passe actuel incorrect." };
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(parsed.data.next, 10) } });
    return { ok: true, message: "Mot de passe modifié" };
  });
}
