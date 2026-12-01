import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border/60">
      <div className="container grid gap-6 py-10 text-sm text-muted-foreground sm:grid-cols-3">
        <div>
          <p className="font-serif text-xl text-foreground">Scentbase</p>
          <p className="mt-2 max-w-xs">Ta collection de parfums, ton journal de port et des conseils pour chaque jour.</p>
        </div>
        <ul className="space-y-1.5">
          <li><Link href="/tendances" className="hover:text-gold">Tendances</Link></li>
          <li><Link href="/nouveautes" className="hover:text-gold">Nouveautés</Link></li>
          <li><Link href="/complementaires" className="hover:text-gold">Parfums complémentaires</Link></li>
          <li><Link href="/historique" className="hover:text-gold">Historique de port</Link></li>
        </ul>
        <div className="space-y-2 text-xs">
          <p>
            <span className="text-gold">Données inspirées de Fragrantica et de Parfumo.</span> Le catalogue provient du jeu de données Parfumo publié par TidyTuesday. Les photos de flacons sont affichées depuis Fragrantica, sans copie. Chaque fiche indique sa source.
            Ils sont récupérés à la demande, mis en cache et cités avec leur source.
          </p>
          <p>Les prix affichés sont indicatifs. Aucun achat n’est possible dans l’application.</p>
        </div>
      </div>
    </footer>
  );
}
