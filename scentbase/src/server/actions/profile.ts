"use server";
import { revalidatePath } from "next/cache";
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
