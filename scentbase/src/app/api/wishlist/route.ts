import { z } from "zod";
import { error, handler, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getUserWishlist } from "@/lib/services/perfume-service";

export const dynamic = "force-dynamic";
export const GET = handler(async (userId) => json({ items: await getUserWishlist(userId!) }), { auth: true });

const body = z.object({ perfumeSlug: z.string(), priority: z.number().int().min(1).max(3).optional() });
export const POST = handler(async (userId, req: Request) => {
  const { perfumeSlug, priority } = body.parse(await req.json());
  const perfume = await prisma.perfume.findUnique({ where: { slug: perfumeSlug } });
  if (!perfume) return error(404, "Parfum introuvable");
  const item = await prisma.wishlistItem.upsert({
    where: { userId_perfumeId: { userId: userId!, perfumeId: perfume.id } },
    update: { priority: priority ?? 2 },
    create: { userId: userId!, perfumeId: perfume.id, priority: priority ?? 2 },
  });
  return json(item, { status: 201 });
}, { auth: true });

export const DELETE = handler(async (userId, req: Request) => {
  const { perfumeSlug } = body.pick({ perfumeSlug: true }).parse(await req.json());
  await prisma.wishlistItem.deleteMany({ where: { userId: userId!, perfume: { slug: perfumeSlug } } });
  return new Response(null, { status: 204 });
}, { auth: true });
