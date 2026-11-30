"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validation";
import { formToObject, withUser, type ActionResult } from "./helpers";

async function slugOf(perfumeId: string) {
  return (await prisma.perfume.findUnique({ where: { id: perfumeId }, select: { slug: true } }))?.slug;
}

export async function saveReview(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = reviewSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const { perfumeId, ...data } = parsed.data;
    await prisma.review.upsert({
      where: { userId_perfumeId: { userId, perfumeId } },
      update: data,
      create: { userId, perfumeId, ...data },
    });
    revalidatePath(`/parfum/${await slugOf(perfumeId)}`);
    revalidatePath("/classements");
    return { ok: true, message: "Avis enregistré" };
  });
}

export async function toggleReviewLike(reviewId: string): Promise<ActionResult<{ liked: boolean }>> {
  return withUser(async (userId) => {
    const key = { userId_reviewId: { userId, reviewId } };
    const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true, perfumeId: true } });
    if (!review) return { ok: false, error: "Avis introuvable" };
    if (review.userId === userId) return { ok: false, error: "Tu ne peux pas aimer ton propre avis." };
    const existing = await prisma.reviewLike.findUnique({ where: key });
    if (existing) await prisma.reviewLike.delete({ where: key });
    else await prisma.reviewLike.create({ data: { userId, reviewId } });
    revalidatePath(`/parfum/${await slugOf(review.perfumeId)}`);
    return { ok: true, data: { liked: !existing } };
  });
}

const threadSchema = z.object({ perfumeId: z.string().min(1), title: z.string().trim().min(3).max(140), body: z.string().trim().min(1).max(4000) });
export async function createThread(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = threadSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: "Titre (3 caractères min.) et message requis." };
    const { perfumeId, title, body } = parsed.data;
    await prisma.discussionThread.create({ data: { perfumeId, userId, title, posts: { create: { userId, body } } } });
    revalidatePath(`/parfum/${await slugOf(perfumeId)}`);
    return { ok: true, message: "Discussion créée" };
  });
}

const postSchema = z.object({ threadId: z.string().min(1), body: z.string().trim().min(1).max(4000) });
export async function replyToThread(_: unknown, fd: FormData): Promise<ActionResult> {
  return withUser(async (userId) => {
    const parsed = postSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: "Message vide." };
    const thread = await prisma.discussionThread.findUnique({ where: { id: parsed.data.threadId }, include: { perfume: { select: { slug: true } } } });
    if (!thread) return { ok: false, error: "Discussion introuvable" };
    await prisma.discussionPost.create({ data: { threadId: thread.id, userId, body: parsed.data.body } });
    revalidatePath(`/parfum/${thread.perfume.slug}/discussions/${thread.id}`);
    return { ok: true };
  });
}
