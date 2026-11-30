import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="page-title mt-3">Cette fragrance s’est évaporée</h1>
      <p className="mt-4 text-muted-foreground">La page demandée n’existe pas ou plus.</p>
      <Button asChild className="mt-8"><Link href="/recherche">Explorer les parfums</Link></Button>
    </div>
  );
}
