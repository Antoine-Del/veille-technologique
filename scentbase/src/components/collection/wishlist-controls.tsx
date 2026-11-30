"use client";
import { useTransition } from "react";
import { setWishlistPriority, toggleCollection, toggleWishlist } from "@/server/actions/collection";

const LABELS = { 1: "Haute", 2: "Moyenne", 3: "Basse" } as const;

export function WishlistControls({ perfumeId, slug, priority }: { perfumeId: string; slug: string; priority: number }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <select
        aria-label="Priorité"
        defaultValue={priority}
        disabled={pending}
        onChange={(e) => start(async () => void (await setWishlistPriority(perfumeId, Number(e.target.value))))}
        className="rounded-full border bg-background px-2 py-1"
      >
        {Object.entries(LABELS).map(([v, l]) => <option key={v} value={v}>Priorité {l.toLowerCase()}</option>)}
      </select>
      <div className="flex gap-2">
        <button disabled={pending} className="text-gold hover:underline" onClick={() => start(async () => void (await toggleCollection(perfumeId, slug)))}>Acheté ✓</button>
        <button disabled={pending} className="text-muted-foreground hover:text-foreground" onClick={() => start(async () => void (await toggleWishlist(perfumeId, slug)))}>Retirer</button>
      </div>
    </div>
  );
}
