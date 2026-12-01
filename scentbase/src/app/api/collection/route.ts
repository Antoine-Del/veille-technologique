import { z } from "zod";
import { error, handler, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { collectionInsights, collectionStats } from "@/lib/domain/collection-stats";
import { getComplementaryCandidates, getUserCollection } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
export const GET = handler(async (userId) => {
  const items = await getUserCollection(userId!);
  const collection = items.map((i) => i.perfume);
  const wears = await prisma.wearLog.groupBy({ by: ["perfumeId"], where: { userId: userId! }, _count: true });
  const slugOf = new Map(items.map((i) => [i.item.perfumeId, i.perfume.slug]));
  return json({
    items: collection,
    stats: collectionStats(collection, wears.map((w) => ({ slug: slugOf.get(w.perfumeId) ?? "", count: w._count }))),
    insights: collectionInsights(collection, await getComplementaryCandidates()),
  });
}, { auth: true });

const body = z.object({ perfumeSlug: z.string() });
export const POST = handler(async (userId, req: Request) => {
  const { perfumeSlug } = body.parse(await req.json());
  const perfume = await prisma.perfume.findUnique({ where: { slug: perfumeSlug } });
  if (!perfume) return error(404, "Parfum introuvable");
  const item = await prisma.collectionItem.upsert({
    where: { userId_perfumeId: { userId: userId!, perfumeId: perfume.id } }, update: {}, create: { userId: userId!, perfumeId: perfume.id },
  });
  await prisma.wishlistItem.deleteMany({ where: { userId: userId!, perfumeId: perfume.id } });
  return json(item, { status: 201 });
}, { auth: true });

export const DELETE = handler(async (userId, req: Request) => {
  const { perfumeSlug } = body.parse(await req.json());
  await prisma.collectionItem.deleteMany({ where: { userId: userId!, perfume: { slug: perfumeSlug } } });
  return new Response(null, { status: 204 });
}, { auth: true });
