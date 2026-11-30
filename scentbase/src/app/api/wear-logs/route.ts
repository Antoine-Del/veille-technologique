import { handler, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { wearLogSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const GET = handler(async (userId) =>
  json({ items: await prisma.wearLog.findMany({ where: { userId: userId! }, include: { perfume: { select: { slug: true, name: true } }, occasion: true }, orderBy: { wornAt: "desc" }, take: 200 }) }),
{ auth: true });

export const POST = handler(async (userId, req: Request) => {
  const { occasion, ...d } = wearLogSchema.parse(await req.json());
  const occ = occasion ? await prisma.occasion.findUnique({ where: { slug: occasion } }) : null;
  return json(await prisma.wearLog.create({ data: { userId: userId!, ...d, occasionId: occ?.id ?? null } }), { status: 201 });
}, { auth: true });
