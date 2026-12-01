"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/recherche", label: "Explorer" },
  { href: "/recommandation", label: "Aujourd’hui" },
  { href: "/collection", label: "Collection" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/comparateur", label: "Comparer" },
  { href: "/classements", label: "Classements" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex items-baseline gap-2" onClick={() => setOpen(false)}>
          <span className="font-serif text-2xl tracking-wide">Scentbase</span>
          <span className="hidden text-xs uppercase tracking-luxe text-gold sm:inline">Parfum Collection</span>
        </Link>
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:text-foreground",
                pathname.startsWith(n.href) && "text-gold",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/recherche" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-gold lg:hidden" aria-label="Rechercher">
            <Search className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          {session?.user ? (
            <div className="hidden items-center gap-2 lg:flex">
              <Link href="/profil" className="rounded-full border border-gold/30 px-3 py-1.5 text-sm hover:border-gold">
                {session.user.name ?? "Profil"}
              </Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="px-2 text-xs text-muted-foreground hover:text-foreground">
                Déconnexion
              </button>
            </div>
          ) : (
            <Link href="/connexion" className="hidden rounded-full border border-gold/40 px-4 py-1.5 text-sm hover:border-gold lg:inline-block">
              Connexion
            </Link>
          )}
          <button className="inline-flex h-11 w-11 items-center justify-center rounded-full lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border/60 bg-background lg:hidden" aria-label="Navigation mobile">
          <ul className="container flex flex-col py-2">
            {[...NAV, { href: "/historique", label: "Historique de port" }, { href: "/tendances", label: "Tendances" }, { href: "/nouveautes", label: "Nouveautés" }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className={cn("block py-3 font-serif text-lg", pathname.startsWith(n.href) && "text-gold")}>
                  {n.label}
                </Link>
              </li>
            ))}
            <li className="border-t border-border/60 pt-2">
              {session?.user ? (
                <div className="flex items-center justify-between py-3">
                  <Link href="/profil" onClick={() => setOpen(false)}>Mon profil</Link>
                  <button onClick={() => signOut({ callbackUrl: "/" })} className="text-sm text-muted-foreground">Déconnexion</button>
                </div>
              ) : (
                <Link href="/connexion" onClick={() => setOpen(false)} className="block py-3 text-gold">Connexion / inscription</Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
