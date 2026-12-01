"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { checkUpload } from "@/lib/photos/limits";
import { compressToPng } from "@/lib/photos/process";
import { withUser, type ActionResult } from "./helpers";

/** Envoi de la photo d'un flacon par un membre connecté. Remplace la photo précédente de cette fiche. */
export async function uploadPerfumePhoto(_: unknown, fd: FormData): Promise<ActionResult<{ photoId: string }>> {
  return withUser<{ photoId: string }>(async (userId) => {
    const perfumeId = String(fd.get("perfumeId") ?? "");
    const file = fd.get("photo");
    if (!perfumeId || !(file instanceof File)) return { ok: false, error: "Choisis une photo." };
    const problem = checkUpload(file);
    if (problem) return { ok: false, error: problem };

    const perfume = await prisma.perfume.findUnique({ where: { id: perfumeId }, select: { slug: true } });
    if (!perfume) return { ok: false, error: "Fiche introuvable." };

    let out;
    try {
      out = await compressToPng(Buffer.from(await file.arrayBuffer()));
    } catch {
      return { ok: false, error: "Cette image ne peut pas être lue. Essaie un autre fichier." };
    }

    const photo = await prisma.$transaction(async (tx) => {
      await tx.perfumePhoto.deleteMany({ where: { perfumeId } });
      const created = await tx.perfumePhoto.create({
        data: { perfumeId, uploadedById: userId, mime: "image/png", width: out.width, height: out.height, bytes: out.bytes },
        select: { id: true },
      });
      await tx.perfume.update({
        where: { id: perfumeId },
        data: { imageUrl: `/api/perfume-photos/${created.id}`, imageCredit: "Photo : membre Scentbase" },
      });
      return created;
    });

    revalidatePath(`/parfum/${perfume.slug}`);
    return { ok: true, message: "Photo ajoutée, merci !", data: { photoId: photo.id } };
  });
}
