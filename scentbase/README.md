# Scentbase · Parfum Collection

Application web pour gérer sa collection de parfums. Elle affiche pour chaque parfum sa pyramide olfactive, ses accords, ses saisons, ses occasions, sa projection et sa longévité. Elle tient un journal de port, recommande chaque jour un parfum selon la météo et l'occasion, et propose un comparateur, des parfums similaires ou complémentaires et un espace communautaire (avis, likes, discussions, classements).

> **Données inspirées de Fragrantica.** Les pyramides et accords viennent de fiches publiques. L'application ne fait **aucune aspiration massive**. La récupération externe est désactivée par défaut et, une fois activée, elle respecte robots.txt, limite son débit et met les réponses en cache. Une donnée absente est affichée « Non renseigné », jamais inventée.

---

## 1. Stack

| Besoin | Choix |
|---|---|
| Frontend | Next.js 14 (App Router) · TypeScript · Tailwind CSS · composants style shadcn/ui (Radix + CVA) |
| Backend | Server Actions et routes API REST Next.js |
| Base de données | PostgreSQL + Prisma (compatible Neon / Supabase) |
| Authentification | NextAuth v4 : email + mot de passe (bcrypt) et Google (optionnel) |
| Cache | Redis (`REDIS_URL`), ou cache LRU en mémoire à défaut |
| Recherche | Recherche plein texte PostgreSQL (`to_tsvector` + index GIN), avec repli ILIKE |
| Météo | Open-Meteo (sans clé, optionnel) |
| Tests | Vitest (logique métier, fournisseur de données) · Playwright (parcours utilisateurs, mobile et desktop) |
| Déploiement | Vercel + Neon ou Supabase |

## 2. Architecture

```
scentbase/
├── prisma/
│   ├── schema.prisma            # modèle de données complet
│   ├── seed.ts                  # référentiel, 12 parfums démo, compte démo
│   ├── fulltext.ts              # extension unaccent + index GIN plein texte
│   └── data/demo-perfumes.ts    # jeu de démonstration (format NormalizedPerfume)
├── src/
│   ├── app/                     # pages (App Router) et routes API
│   │   ├── page.tsx                         # accueil
│   │   ├── recherche/                       # recherche + filtres
│   │   ├── parfum/[slug]/                   # fiche parfum
│   │   │   ├── similaires/                  # parfums similaires
│   │   │   └── discussions/[threadId]/      # fil de discussion
│   │   ├── collection/ (+ ajouter/)         # ma collection, stats, alertes, ajout manuel
│   │   ├── wishlist/  historique/           # wishlist, journal de port
│   │   ├── recommandation/                  # « Quel parfum porter aujourd'hui ? »
│   │   ├── comparateur/                     # 2 à 4 parfums côte à côte
│   │   ├── complementaires/ tendances/ nouveautes/ classements/
│   │   ├── profil/  connexion/  inscription/
│   │   └── api/                             # REST (voir §6)
│   ├── components/              # ui/ (primitives shadcn), perfume/, collection/, community/, …
│   ├── lib/
│   │   ├── fragrance-data-provider/   # ⟵ module de données isolé (voir §5)
│   │   ├── domain/                    # logique métier PURE (testée) :
│   │   │   ├── profile.ts             #   indices (lourdeur, fraîcheur, gourmand, polyvalence)
│   │   │   ├── similarity.ts          #   similaires, complémentaires, alternatives moins chères
│   │   │   ├── recommendation.ts      #   recommandation du jour + explication
│   │   │   ├── comparison.ts          #   comparateur
│   │   │   └── collection-stats.ts    #   statistiques + alertes intelligentes
│   │   ├── services/                  # accès base (catalogue, recherche, météo, écriture)
│   │   ├── taxonomy.ts                # saisons, occasions, familles, accords, échelles
│   │   ├── validation.ts              # schémas Zod
│   │   └── auth.ts  prisma.ts  api.ts
│   └── server/actions/          # Server Actions (collection, wishlist, port, avis, profil, reco…)
└── tests/
    ├── unit/                    # Vitest
    └── e2e/                     # Playwright
```

**Principe :** les pages ne connaissent que le format `NormalizedPerfume`. La logique métier (`lib/domain`) n'a aucune dépendance à la base ni au réseau, ce qui la rend facile à tester et à réutiliser.

## 3. Modèle de données (Prisma)

`User` (pseudo, avatar, ville, préférences olfactives), `Account`/`Session`/`VerificationToken` (NextAuth), `Perfume`, `Brand`, `Note` (+ `PerfumeNote` avec l'étage tête/cœur/fond), `Accord` (+ `PerfumeAccord` avec l'intensité), `FragranceFamily`, `Season` (+ `PerfumeSeason` avec un score), `Occasion` (+ `PerfumeOccasion` avec un score), `Review` (+ `ReviewLike`), `DiscussionThread`/`DiscussionPost`, `CollectionItem`, `WishlistItem`, `WearLog` (date, occasion, météo, température, sprays, ressenti, note), `Recommendation` (historique avec contexte JSON), `PriceHistory` (prix indicatif, revendeur, estimation ou non), `ProviderCacheEntry`.

Chaque `Perfume` garde la traçabilité de sa donnée : `origin` (SEED / PROVIDER / USER), `sourceName`, `sourceUrl`, `sourceFetchedAt`, `dataVerified`. Les échelles (projection, longévité, sillage, intensité) vont de 1 à 5 et sont **nullables**.

## 4. Installation locale

Prérequis : Node 20+, PostgreSQL 14+ (Redis facultatif).

```bash
cd scentbase
cp .env.example .env            # puis ajuster DATABASE_URL / NEXTAUTH_SECRET
npm install
npm run db:push                 # crée les tables (ou: npm run db:migrate)
npm run db:seed                 # référentiel + 12 parfums + compte démo + index plein texte
npm run dev                     # http://localhost:3000
```

**Compte démo :** `demo@scentbase.app` / `demo1234`. Il possède 9 parfums, 3 en wishlist et quelques ports.

PostgreSQL rapide avec Docker :
```bash
docker run -d --name scentbase-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=scentbase -p 5432:5432 postgres:16
```

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | URL PostgreSQL (pooler Neon/Supabase en production) |
| `DIRECT_URL` | URL directe pour les migrations (identique en local) |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | NextAuth (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Connexion Google : le bouton n'apparaît que si les deux sont définis |
| `REDIS_URL` | Cache Redis, sinon cache en mémoire |
| `FRAGRANCE_PROVIDER` | `local` (défaut) ou `fragrantica` |
| `FRAGRANTICA_MIN_INTERVAL_MS` | Intervalle minimal entre deux requêtes (défaut 5000) |
| `FRAGRANTICA_USER_AGENT` | User-Agent identifiable du robot |
| `NEXT_PUBLIC_DEMO_MODE` | `true` : affiche les identifiants démo sur la page de connexion |
| `WEATHER_ENABLED` | `false` : désactive la détection météo (saisie manuelle uniquement) |

## 5. Module `fragrance-data-provider`

```
src/lib/fragrance-data-provider/
├── types.ts                 # NormalizedPerfume, FragranceDataProvider, ProviderError
├── index.ts                 # createProvider() / getRemoteProvider() : point de bascule
├── local-provider.ts        # source par défaut : la base PostgreSQL
├── fragrantica-provider.ts  # récupération respectueuse
├── fragrantica-parser.ts    # extraction défensive (cheerio) → faits uniquement
├── robots.ts                # parseur robots.txt (Allow/Disallow/jokers, RFC 9309)
├── rate-limiter.ts          # 1 requête / N ms, pause après 403/429
├── cache.ts                 # Redis ou LRU mémoire, avec TTL
└── mappers.ts               # Prisma → NormalizedPerfume
```

Garanties du fournisseur Fragrantica :
- robots.txt est lu (et mis en cache 24 h) **avant** chaque chemin. Un chemin interdit n'est jamais requêté.
- Une seule requête toutes les 5 s, sérialisée, avec un User-Agent identifiable et un timeout de 10 s.
- Une seule nouvelle tentative sur une erreur 5xx. Un 403 ou un 429 met la source en **pause 30 min**, sans aucun contournement de protection.
- Cache de 7 jours par fiche et de 1 jour par recherche.
- Import **unitaire, à la demande** d'un utilisateur (bouton « Importer »), jamais en masse.
- Seuls des faits sont conservés : nom, marque, année, genre, notes, accords, note moyenne. Les descriptions éditoriales et les avis ne sont **pas** repris.
- Toute erreur de parsing donne des champs `null`, affichés « Non renseigné ».

**Changer de source** (API officielle, base propriétaire) : implémenter `FragranceDataProvider` (`search`, `getPerfume`) qui renvoie des `NormalizedPerfume`, puis l'ajouter à `createProvider()`. Rien d'autre ne change.

## 6. API

Server Actions (`src/server/actions`) : collection, wishlist, priorité, ajout manuel, port rapide ou détaillé, avis, likes, discussions, profil, recommandation du jour, import depuis le fournisseur.

Routes REST (JSON) :

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | État de l'app et de la base |
| GET | `/api/perfumes?q=&gender=&season=&occasion=&family=&note=&accord=&brand=&maxPrice=&minIntensity=&minProjection=&minLongevity=&sort=&page=` | Recherche |
| GET | `/api/perfumes/:slug` | Fiche + note communautaire |
| GET | `/api/perfumes/:slug/similar` | Similaires et alternatives moins chères |
| POST | `/api/compare` `{ slugs: [..2-4] }` | Comparaison |
| GET/POST/DELETE | `/api/collection` `{ perfumeSlug }` | Collection, stats et alertes (auth) |
| GET/POST/DELETE | `/api/wishlist` `{ perfumeSlug, priority? }` | Wishlist (auth) |
| GET/POST | `/api/wear-logs` | Historique de port (auth) |
| POST | `/api/recommendations/daily` | Recommandation du jour (auth) |

## 7. Règles métier clés

- **Recommandation du jour** : le score combine la saison déduite de la température (35 %), l'occasion (25 %), l'humeur (15 %), le moment de la journée (10 %), le dress code (10 %) et la variété (5 %, malus si le parfum a été porté récemment). **À partir de 26 °C, tout parfum lourd est exclu** (accords vanillé, cuiré, ambré, sucré, caramel, liquoreux, tabac, oud, animal ou coco dominants), sauf si l'utilisateur coche « Je veux un parfum lourd ». Entre 22 et 26 °C, ces parfums reçoivent un malus. L'application affiche une explication, par exemple « Coach for Men est recommandé aujourd'hui : 22 °C, journée décontractée, profil frais et boisé, adapté au printemps/été. »
- **Similarité** : 30 % notes (Jaccard pondéré, le fond pèse plus), 40 % accords (cosinus), 15 % famille, 15 % saisons.
- **Complémentaires** : la similarité maximale avec la collection reste sous 60 %, et le parfum couvre une saison sous-représentée ou une famille absente.
- **Alternatives moins chères** : similarité d'au moins 50 % et prix au ml inférieur d'au moins 15 %.
- **Alertes** : saisons sous-représentées, excès de gourmands d'hiver, famille dominante, suggestion complémentaire.

## 8. Jeu de démonstration

Les 12 parfums demandés sont préremplis avec leurs notes, accords, saisons, occasions, projection, longévité, famille et une courte description (écrite par nous). Les pyramides ont été recoupées sur des fiches publiques : Fragrantica comme référence, plus les pages des marques et de revendeurs quand les sources divergeaient. Les scores de saison et d'occasion et les échelles sont des **synthèses éditoriales** de la perception communautaire, marquées « à vérifier sur la source ». Les **notes moyennes Fragrantica ne sont pas renseignées**, pour ne pas inventer de chiffres. Les **prix sont des estimations indicatives**. L'année de sortie de Gisada Gold et de 1 Million Black n'a pas pu être confirmée : elle reste « Non renseigné ».

Les visuels de flacons sont **générés** en SVG à partir des accords. Aucune image tierce n'est utilisée.

## 9. Tests

```bash
npm test                 # Vitest : recommandation, similarité, stats, comparateur, robots, cache, limiteur, parseur, validation
npm run test:e2e         # Playwright : recherche → fiche, filtres, comparateur, collection, recommandation, canicule, actions
# Avec un Chromium déjà installé :
PLAYWRIGHT_CHROMIUM_PATH=/chemin/chromium npm run test:e2e
```
Les tests e2e attendent une base seedée (`npm run db:seed`). Playwright démarre `npm start`, ce qui suppose un `npm run build` préalable.

## 10. Déploiement (Vercel + Neon/Supabase)

1. Créer la base sur Neon ou Supabase. Renseigner `DATABASE_URL` (pooler) et `DIRECT_URL` (connexion directe).
2. Sur Vercel, importer le dossier `scentbase/` comme *Root Directory* et définir les variables du §4.
3. Le build lance `prisma generate && next build`. Appliquer le schéma une fois avec `npx prisma db push` (ou `migrate deploy`), puis `npm run db:seed`.
4. Pour Google : ajouter `https://<domaine>/api/auth/callback/google` aux URI de redirection autorisées.

## 11. Catalogue (≈ 40 000 parfums)

Le catalogue est importé automatiquement depuis le jeu de données **Parfumo** publié par le projet TidyTuesday (2024-12-10, extrait de Kaggle) : nom, marque, année, concentration, accords, pyramide, parfumeurs, note moyenne et nombre de votes. Seules les fiches avec accords ou notes sont gardées. Les après-rasages, déodorants et brumes sont écartés.

- `npm run catalog:import` : télécharge et importe (idempotent ; une 2ᵉ exécution ne rafraîchit que les notes).
- `npm run catalog:import -- --file=parfumo.csv` : depuis un fichier local.
- Au démarrage du conteneur, l'import tourne en arrière-plan si la base contient moins de 1 000 parfums (`CATALOG_AUTO_IMPORT=false` pour désactiver).
- Les fiches de démonstration et les ajouts manuels ne sont jamais écrasés (dédoublonnage marque + nom + concentration).
- Ce jeu ne contient ni photo, ni saison, ni occasion, ni projection ou longévité : ces champs s'affichent « Non renseigné » et l'app montre un flacon dessiné. Les classements déduisent prudemment « été » et « soirée » des accords quand la fiche ne le dit pas.
- Ces données sont une copie d'un site communautaire. Vérifie leur licence et les conditions de Parfumo avant tout usage commercial.

## 12. Photos de flacons

- **Envoi par les membres** : sur chaque fiche, un membre connecté envoie une photo (JPG, PNG ou WebP, 8 Mo max). Le serveur la redimensionne (1 200 px max) et la recompresse en PNG. Elle est stockée en base (table `PerfumePhoto`) et remplace la précédente. Aucun volume à configurer.
- **Import de flux partenaire** : `npm run images:import -- --file=flux.csv --source="Nom du partenaire" [--dry-run]`. Colonnes : `ean, brand, name, concentration, image_url` (https uniquement). Correspondance par EAN, sinon marque + nom (+ concentration). Ambiguë ou déjà illustrée : rien n'est écrit. Seule l'URL de la photo est enregistrée, avec le crédit du partenaire ; l'image reste hébergée chez lui. À utiliser uniquement dans le cadre d'un accord avec le partenaire (programme d'affiliation ou flux de marque).
- Les photos de Fragrantica ne sont pas importées : le site interdit l'extraction, et ses visuels restent la propriété des marques.

## 13. Déploiement sur Coolify (Docker)

Le `Dockerfile` construit l'image de production. Au démarrage, `docker-entrypoint.sh` synchronise le schéma (`prisma db push`), lance le seed (idempotent, désactivable avec `SEED_ON_START=false`), puis démarre Next.js sur le port 3000.

Réglages Coolify : build pack **Dockerfile**, *Base directory* `/scentbase`, port `3000`, health check `/api/health` avec un *start period* de 180 s. Ajouter une base PostgreSQL dans le même projet et renseigner les variables du §4 (`DATABASE_URL` = URL interne de la base).

## 14. Pistes

Stockage d'images d'avis (Vercel Blob / Supabase Storage), modération, migration vers Meilisearch si le catalogue grossit (l'interface `searchPerfumes` est isolée), historique de prix multi-revendeurs, PWA hors ligne.
