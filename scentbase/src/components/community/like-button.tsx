"use client";
import { ThumbsUp } from "lucide-react";
import { useState, useTransition } from "react";
import { toggleReviewLike } from "@/server/actions/community";
import { cn } from "@/lib/utils";

export function LikeButton({ reviewId, count, liked: initialLiked, disabled }: { reviewId: string; count: number; liked: boolean; disabled?: boolean }) {
  const [liked, setLiked] = useState(initialLiked);
  const [n, setN] = useState(count);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        disabled={pending || disabled}
        onClick={() =>
          start(async () => {
            const r = await toggleReviewLike(reviewId);
            if (r.ok) {
              setLiked(r.data!.liked);
              setN((x) => x + (r.data!.liked ? 1 : -1));
            } else setError(r.error);
          })
        }
        className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition hover:border-gold/60 disabled:opacity-50", liked && "border-gold text-gold")}
        aria-pressed={liked}
      >
        <ThumbsUp className="h-3.5 w-3.5" /> J’aime · {n}
      </button>
      {error && <span className="text-xs text-muted-foreground">{error}</span>}
    </span>
  );
}
