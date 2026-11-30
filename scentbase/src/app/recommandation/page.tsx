import type { Metadata } from "next";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DailyRecommender } from "@/components/recommendation/daily-recommender";

export const metadata: Metadata = { title: "Quel parfum porter aujourd’hui ?" };
export const dynamic = "force-dynamic";

export default async function RecommendationPage() {
  const userId = await requireUserId("/recommandation");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { city: true, _count: { select: { collection: true } } } });
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="text-center">
        <p className="eyebrow">Recommandation du jour</p>
        <h1 className="page-title mt-2">Quel parfum porter aujourd’hui ?</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Indique ta ville pour récupérer la météo, ou saisis-la toi-même. Ajoute l’occasion, l’humeur et le dress code : nous choisissons 3 parfums dans ta collection.
        </p>
      </header>
      <DailyRecommender defaultCity={user?.city ?? ""} collectionSize={user?._count.collection ?? 0} weatherEnabled={process.env.WEATHER_ENABLED !== "false"} />
    </div>
  );
}
