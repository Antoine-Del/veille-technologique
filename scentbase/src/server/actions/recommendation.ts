"use server";
import { prisma } from "@/lib/prisma";
import { recommendForToday, type DailyContext } from "@/lib/domain/recommendation";
import { getUserCollection } from "@/lib/services/perfume-service";
import { getCurrentWeather } from "@/lib/services/weather";
import { dailyContextSchema } from "@/lib/validation";
import { formToObject, withUser, type ActionResult } from "./helpers";
import type { NormalizedPerfume } from "@/lib/fragrance-data-provider";

export interface DailyResult {
  context: DailyContext & { city?: string; detected: boolean };
  recommendations: { perfume: NormalizedPerfume; explanation: string; score: number; reasons: string[] }[];
  excluded: { perfume: NormalizedPerfume; reason: string }[];
}

export async function getDailyRecommendation(_: unknown, fd: FormData): Promise<ActionResult<DailyResult>> {
  return withUser(async (userId) => {
    const parsed = dailyContextSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const { city, ...input } = parsed.data;
    let ctx: DailyContext = { ...input };
    let detected = false;
    // Détection météo si l'utilisateur ne l'a pas saisie
    if (city && (ctx.temperatureC == null || !ctx.weather)) {
      const w = await getCurrentWeather(city);
      if (w) {
        ctx = { ...ctx, temperatureC: ctx.temperatureC ?? w.temperatureC, weather: ctx.weather ?? w.weather };
        detected = true;
      }
    }
    if (!ctx.timeOfDay) {
      const h = new Date().getHours();
      ctx.timeOfDay = h < 11 ? "MORNING" : h < 18 ? "DAY" : "EVENING";
    }

    const collection = (await getUserCollection(userId)).map((c) => c.perfume);
    if (!collection.length) return { ok: false, error: "Ta collection est vide : ajoute d’abord des parfums." };
    const logs = await prisma.wearLog.findMany({
      where: { userId, wornAt: { gte: new Date(Date.now() - 7 * 86_400_000) } },
      include: { perfume: { select: { slug: true } } },
    });
    const recent = logs.map((l) => ({ slug: l.perfume.slug, daysAgo: Math.floor((Date.now() - l.wornAt.getTime()) / 86_400_000) }));
    const { recommendations, excluded } = recommendForToday(collection, ctx, recent);

    // Historisation des recommandations
    const ids = new Map(
      (await prisma.perfume.findMany({ where: { slug: { in: recommendations.map((r) => r.perfume.slug) } }, select: { id: true, slug: true } })).map(
        (p) => [p.slug, p.id],
      ),
    );
    await prisma.recommendation.createMany({
      data: recommendations.map((r) => ({
        userId,
        perfumeId: ids.get(r.perfume.slug)!,
        kind: "DAILY" as const,
        score: r.score,
        explanation: r.explanation,
        context: JSON.parse(JSON.stringify({ ...ctx, city })),
      })),
    });
    return { ok: true, data: { context: { ...ctx, city, detected }, recommendations, excluded } };
  });
}
