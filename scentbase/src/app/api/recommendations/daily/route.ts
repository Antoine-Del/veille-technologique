import { handler, json, error } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { recommendForToday } from "@/lib/domain/recommendation";
import { getUserCollection } from "@/lib/services/perfume-service";
import { getCurrentWeather } from "@/lib/services/weather";
import { dailyContextSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
/** POST /api/recommendations/daily { city?, temperatureC?, weather?, occasion?, timeOfDay?, mood?, dressCode?, allowHeavy? } */
export const POST = handler(async (userId, req: Request) => {
  const { city, ...ctx } = dailyContextSchema.parse(await req.json().catch(() => ({})));
  if (city && ctx.temperatureC == null) {
    const w = await getCurrentWeather(city);
    if (w) Object.assign(ctx, { temperatureC: w.temperatureC, weather: ctx.weather ?? w.weather });
  }
  const collection = (await getUserCollection(userId!)).map((c) => c.perfume);
  if (!collection.length) return error(422, "Collection vide");
  const logs = await prisma.wearLog.findMany({ where: { userId: userId!, wornAt: { gte: new Date(Date.now() - 7 * 86_400_000) } }, include: { perfume: { select: { slug: true } } } });
  const recent = logs.map((l) => ({ slug: l.perfume.slug, daysAgo: Math.floor((Date.now() - l.wornAt.getTime()) / 86_400_000) }));
  return json({ context: ctx, ...recommendForToday(collection, ctx, recent) });
}, { auth: true });
