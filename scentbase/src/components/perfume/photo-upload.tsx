"use client";
import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { uploadPerfumePhoto } from "@/server/actions/photos";
import type { ActionResult } from "@/server/actions/helpers";

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "Envoi…" : "Envoyer la photo"}</Button>;
}

/** Bouton « Ajouter ma photo » : JPG, PNG ou WebP, 8 Mo max ; l'image est recompressée côté serveur. */
export function PhotoUpload({ perfumeId }: { perfumeId: string }) {
  const [state, action] = useFormState(uploadPerfumePhoto, null as ActionResult | null);
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="perfumeId" value={perfumeId} />
      <label className="text-xs text-muted-foreground">
        <span className="sr-only">Photo du flacon</span>
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="block text-xs file:mr-3 file:rounded-full file:border file:border-gold/40 file:bg-transparent file:px-3 file:py-1.5 file:text-foreground" />
      </label>
      <Submit />
      <p role="status" aria-live="polite" className={state?.ok ? "w-full text-xs text-gold" : "w-full text-xs text-destructive"}>
        {state ? (state.ok ? state.message : state.error) : null}
      </p>
    </form>
  );
}
