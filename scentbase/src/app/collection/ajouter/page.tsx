import type { Metadata } from "next";
import { requireUserId } from "@/lib/auth";
import { ManualPerfumeForm } from "@/components/collection/manual-perfume-form";

export const metadata: Metadata = { title: "Ajouter un parfum" };

export default async function AddPerfumePage() {
  await requireUserId("/collection/ajouter");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="eyebrow">Ma collection</p>
        <h1 className="page-title mt-2">Ajouter un parfum</h1>
        <p className="mt-3 text-muted-foreground">
          Ton parfum n’est pas dans la base ? Saisis ce que tu sais. Les champs laissés vides s’afficheront « Non renseigné ».
        </p>
      </header>
      <ManualPerfumeForm />
    </div>
  );
}
