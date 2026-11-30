import type { Metadata } from "next";
import Link from "next/link";
import { requireUserId } from "@/lib/auth";
import { getUserWishlist } from "@/lib/services/perfume-service";
import { formatEur } from "@/lib/utils";
import { PerfumeCard } from "@/components/perfume/perfume-card";
import { WishlistControls } from "@/components/collection/wishlist-controls";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Wishlist" };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const userId = await requireUserId("/wishlist");
  const items = await getUserWishlist(userId);
  const total = items.reduce((s, i) => s + (i.perfume.price?.eur ?? 0), 0);
  const missing = items.filter((i) => !i.perfume.price).length;
  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Espace personnel</p>
        <h1 className="page-title mt-2">Wishlist</h1>
        <p className="mt-2 text-muted-foreground">
          {items.length} parfum{items.length > 1 ? "s" : ""} · budget indicatif {formatEur(total)}
          {missing > 0 && ` (+ ${missing} sans prix)`}
        </p>
      </header>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-muted-foreground">Ta wishlist est vide.</p>
          <Button asChild className="mt-4"><Link href="/recherche">Découvrir des parfums</Link></Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map(({ item, perfume }) => (
            <PerfumeCard key={perfume.slug} perfume={perfume} footer={<WishlistControls perfumeId={item.perfumeId} slug={perfume.slug} priority={item.priority} />} />
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Prix indicatifs. Données inspirées de Fragrantica.</p>
    </div>
  );
}
