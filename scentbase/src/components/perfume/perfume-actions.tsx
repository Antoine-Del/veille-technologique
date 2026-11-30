"use client";
import { Check, Gem, Heart, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toggleCollection, toggleWishlist } from "@/server/actions/collection";
import { markWornToday } from "@/server/actions/wear-log";

interface Props {
  perfumeId: string;
  slug: string;
  initial: { owned: boolean; wished: boolean };
  signedIn: boolean;
}

export function PerfumeActions({ perfumeId, slug, initial, signedIn }: Props) {
  const router = useRouter();
  const [owned, setOwned] = useState(initial.owned);
  const [wished, setWished] = useState(initial.wished);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const guard = (fn: () => void) => () => {
    if (!signedIn) return router.push(`/connexion?callbackUrl=/parfum/${slug}`);
    fn();
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant={owned ? "default" : "outline"}
          disabled={pending}
          onClick={guard(() =>
            start(async () => {
              const r = await toggleCollection(perfumeId, slug);
              if (r.ok) {
                setOwned(r.data!.owned);
                if (r.data!.owned) setWished(false);
              }
              setMsg(r.ok ? r.message ?? null : r.error);
            }),
          )}
        >
          {owned ? <Check /> : <Gem />} {owned ? "Dans ma collection" : "Ajouter à ma collection"}
        </Button>
        <Button
          variant={wished ? "secondary" : "outline"}
          disabled={pending || owned}
          onClick={guard(() =>
            start(async () => {
              const r = await toggleWishlist(perfumeId, slug);
              if (r.ok) setWished(r.data!.wished);
              setMsg(r.ok ? r.message ?? null : r.error);
            }),
          )}
        >
          <Heart className={wished ? "fill-current" : ""} /> {wished ? "Dans ma wishlist" : "Ajouter à ma wishlist"}
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={guard(() =>
            start(async () => {
              const r = await markWornToday(perfumeId, slug);
              setMsg(r.ok ? r.message ?? null : r.error);
            }),
          )}
        >
          <Sparkles /> Marquer comme porté aujourd’hui
        </Button>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-gold">
        {msg}
      </p>
    </div>
  );
}
