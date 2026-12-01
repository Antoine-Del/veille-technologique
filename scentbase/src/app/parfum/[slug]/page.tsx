import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, MessageCircle, Scale } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toNormalized } from "@/lib/fragrance-data-provider";
import { getCommunityRating, getPerfumeBySlug, getSimilarityCandidates, getUserPerfumeState } from "@/lib/services/perfume-service";
import { cheaperAlternatives, findSimilar } from "@/lib/domain/similarity";
import { suitedSeasons } from "@/lib/domain/profile";
import { retailerLinks } from "@/lib/retailers";
import {
  concentrationName, genderName, INTENSITY_SCALE, LONGEVITY_SCALE, NOT_PROVIDED, OCCASIONS,
  PROJECTION_SCALE, SEASONS, SILLAGE_SCALE, TIME_OF_DAY, timeOfDayName,
} from "@/lib/taxonomy";
import { formatDate, formatEur } from "@/lib/utils";
import { PerfumeImage } from "@/components/perfume/perfume-image";
import { PhotoUpload } from "@/components/perfume/photo-upload";
import { Pyramid } from "@/components/perfume/pyramid";
import { AccordBars } from "@/components/perfume/accord-bars";
import { ScaleMeter, ScoreBar } from "@/components/perfume/scale-meter";
import { SourceAttribution } from "@/components/perfume/source-attribution";
import { PerfumeActions } from "@/components/perfume/perfume-actions";
import { PerfumeCard } from "@/components/perfume/perfume-card";
import { ReviewForm } from "@/components/community/review-form";
import { LikeButton } from "@/components/community/like-button";
import { ThreadForm } from "@/components/community/thread-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await prisma.perfume.findUnique({ where: { slug: params.slug }, include: { brand: true } });
  return p ? { title: `${p.name} — ${p.brand.name}`, description: p.description ?? undefined } : { title: "Parfum introuvable" };
}

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="mb-6 text-2xl font-light sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

export default async function PerfumePage({ params }: { params: { slug: string } }) {
  const row = await getPerfumeBySlug(params.slug);
  if (!row) notFound();
  const perfume = toNormalized(row);
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id ?? null;
  const [state, community, candidates, myLikes] = await Promise.all([
    getUserPerfumeState(userId, row.id),
    getCommunityRating(row.id),
    getSimilarityCandidates(perfume),
    userId ? prisma.reviewLike.findMany({ where: { userId, review: { perfumeId: row.id } }, select: { reviewId: true } }) : [],
  ]);
  const liked = new Set(myLikes.map((l) => l.reviewId));
  const similar = findSimilar(perfume, candidates, 4);
  const cheaper = cheaperAlternatives(perfume, candidates, 4);
  const allSeasons = suitedSeasons(perfume, 60).length === 4;
  const missingIdentity = [
    !perfume.concentration && "concentration",
    !perfume.year && "année",
    !perfume.gender && "genre",
    !perfume.family && "famille olfactive",
    !perfume.description && "description",
  ].filter((x): x is string => !!x);
  const hasUsage = Object.keys(perfume.seasons).length > 0 || Object.keys(perfume.occasions).length > 0 || perfume.timeOfDay.length > 0;
  const hasPerformance = [perfume.projection, perfume.longevity, perfume.sillage, perfume.intensity].some((v) => v != null);
  const price = row.prices[0];

  return (
    <article className="space-y-14">
      {/* En-tête */}
      <header className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center">
        <div className="mx-auto w-full max-w-[16rem] sm:max-w-sm">
          <PerfumeImage perfume={perfume} priority showCredit sizes="(min-width: 768px) 40vw, 70vw" className="aspect-[4/5] w-full rounded-2xl" />
          {userId && <PhotoUpload perfumeId={row.id} />}
          {!userId && !perfume.image && <p className="mt-3 text-xs text-muted-foreground"><Link href={`/connexion?callbackUrl=/parfum/${perfume.slug}`} className="text-gold hover:underline">Connecte-toi</Link> pour ajouter la photo de ton flacon.</p>}
        </div>
        <div className="space-y-4">
          <Link href={`/recherche?brand=${perfume.brand.slug}`} className="brand-label hover:underline">{perfume.brand.name}</Link>
          <h1 className="text-balance font-serif text-4xl font-light leading-[1.05] sm:text-6xl">{perfume.name}</h1>
          <div className="flex flex-wrap gap-2">
            {perfume.concentration && <Badge variant="gold">{concentrationName(perfume.concentration)}</Badge>}
            {perfume.year && <Badge>{perfume.year}</Badge>}
            {perfume.gender && <Badge>{genderName(perfume.gender)}</Badge>}
            {perfume.family && <Badge variant="outline">{perfume.family.name}</Badge>}
            {row.origin === "USER" && <Badge variant="warning">Ajout manuel</Badge>}
          </div>
          {perfume.perfumers.length > 0 && <p className="text-sm text-muted-foreground">Parfumeur·se·s : {perfume.perfumers.join(", ")}</p>}
          {perfume.description && <p className="max-w-prose leading-relaxed text-foreground/85">{perfume.description}</p>}
          {missingIdentity.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {missingIdentity.join(", ").replace(/^./, (c) => c.toUpperCase())} : {NOT_PROVIDED.toLowerCase()}.
            </p>
          )}

          <dl className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:max-w-md">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Note Scentbase</dt>
              <dd className="mt-1 font-serif text-2xl">
                {community.count ? <><span className="tabular">{community.average!.toFixed(1)}</span><span className="text-sm text-muted-foreground">/10</span></> : <span className="text-base text-muted-foreground">{NOT_PROVIDED}</span>}
              </dd>
              <dd className="text-xs text-muted-foreground">{community.count} avis</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Note {perfume.source.name === "Scentbase" ? "de la source" : perfume.source.name}</dt>
              <dd className="mt-1 font-serif text-2xl">
                {perfume.rating != null ? <><span className="tabular">{perfume.rating.toFixed(1)}</span><span className="text-sm text-muted-foreground">/10</span></> : <span className="text-base text-muted-foreground">{NOT_PROVIDED}</span>}
              </dd>
              <dd className="text-xs text-muted-foreground">{perfume.ratingCount != null ? `${perfume.ratingCount} votes` : NOT_PROVIDED}</dd>
            </div>
          </dl>

          <PerfumeActions perfumeId={row.id} slug={row.slug} initial={state} signedIn={!!userId} />
          {state.lastWorn && <p className="text-xs text-muted-foreground">Dernier port : {formatDate(state.lastWorn.wornAt)}</p>}
          <SourceAttribution source={perfume.source} />
        </div>
      </header>

      <div className="grid gap-14 lg:grid-cols-2">
        <Section title="Pyramide olfactive">
          <Pyramid notes={perfume.notes} />
        </Section>
        <Section title="Accords principaux">
          <AccordBars accords={perfume.accords} />
        </Section>
      </div>

      {hasUsage ? (
        <div className="grid gap-14 lg:grid-cols-2">
          <Section title={allSeasons ? "Saisons · toutes saisons" : "Saisons"}>
            {Object.keys(perfume.seasons).length ? (
              <div className="space-y-3">
                {SEASONS.map((s) => <ScoreBar key={s.slug} label={s.name} value={perfume.seasons[s.slug]} />)}
              </div>
            ) : (
              <p className="text-muted-foreground">{NOT_PROVIDED}</p>
            )}
            <div className="mt-6">
              <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Moment de la journée</p>
              <div className="flex gap-2">
                {perfume.timeOfDay.length
                  ? TIME_OF_DAY.map((t) => (
                      <Badge key={t.value} variant={perfume.timeOfDay.includes(t.value) ? "gold" : "outline"}>{timeOfDayName(t.value)}</Badge>
                    ))
                  : <span className="text-sm text-muted-foreground">{NOT_PROVIDED}</span>}
              </div>
            </div>
          </Section>
          <Section title="Occasions">
            {Object.keys(perfume.occasions).length ? (
              <div className="space-y-3">
                {OCCASIONS.map((o) => <ScoreBar key={o.slug} label={o.name} value={perfume.occasions[o.slug]} />)}
              </div>
            ) : (
              <p className="text-muted-foreground">{NOT_PROVIDED}</p>
            )}
          </Section>
        </div>
      ) : null}

      {hasPerformance ? (
        <Section title="Performance">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <ScaleMeter label="Projection" value={perfume.projection} scale={PROJECTION_SCALE} />
            <ScaleMeter label="Longévité" value={perfume.longevity} scale={LONGEVITY_SCALE} />
            <ScaleMeter label="Sillage" value={perfume.sillage} scale={SILLAGE_SCALE} />
            <ScaleMeter label="Intensité" value={perfume.intensity} scale={INTENSITY_SCALE} />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Échelle de 1 à 5 qui résume la perception communautaire. Source : {perfume.source.name}.</p>
        </Section>
      ) : null}

      {!hasUsage || !hasPerformance ? (
        <p className="rounded-lg border border-dashed px-5 py-4 text-sm text-muted-foreground">
          {[!hasUsage && "saisons, occasions et moment de la journée", !hasPerformance && "projection, longévité, sillage et intensité"].filter(Boolean).join(" ; ")} :{" "}
          {NOT_PROVIDED.toLowerCase()} pour ce parfum dans la source.
        </p>
      ) : null}

      <Section title="Prix indicatif">
        <div className="flex flex-col gap-4 rounded-lg border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-3xl">{price ? formatEur(price.priceEur.toString()) : NOT_PROVIDED}</p>
            {price && (
              <p className="text-xs text-muted-foreground">
                {price.volumeMl} ml · {price.source ?? (price.isEstimate ? "estimation" : "prix relevé")}
              </p>
            )}
          </div>
          <ul className="flex flex-wrap gap-2">
            {retailerLinks(perfume.brand.name, perfume.name).map((r) => (
              <li key={r.name}>
                <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm hover:border-gold/60">
                  {r.name} <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Liens de recherche chez des revendeurs. Aucun achat n’est possible dans l’application.</p>
      </Section>

      <Section title="Alternatives moins chères">
        {cheaper.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cheaper.map((c) => (
              <PerfumeCard key={c.perfume.slug} perfume={c.perfume} footer={<p className="text-xs text-muted-foreground">−{c.savingPct}% au ml · similarité {Math.round(c.score * 100)}%</p>} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Aucune alternative moins chère et assez proche dans la base pour l’instant.</p>
        )}
      </Section>

      <Section title="Dans le même univers olfactif">
        {similar.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {similar.map((s) => (
              <PerfumeCard
                key={s.perfume.slug}
                perfume={s.perfume}
                footer={<p className="text-xs text-muted-foreground">{Math.round(s.score * 100)}% · {s.sharedAccords.slice(0, 2).join(", ") || "profil proche"}</p>}
              />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Pas encore de parfum assez proche dans la base.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href={`/parfum/${perfume.slug}/similaires`}>Tous les parfums similaires</Link></Button>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/comparateur?p=${[perfume.slug, ...similar.slice(0, 2).map((s) => s.perfume.slug)].join(",")}`}><Scale /> Comparer</Link>
          </Button>
        </div>
      </Section>

      <Section title="Avis" id="avis">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            {userId ? (
              <ReviewForm perfumeId={row.id} initial={state.review} />
            ) : (
              <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                <Link href={`/connexion?callbackUrl=/parfum/${perfume.slug}`} className="text-gold hover:underline">Connecte-toi</Link> pour noter ce parfum et publier ton avis.
              </p>
            )}
          </div>
          <ul className="space-y-4">
            {row.reviews.length === 0 && <li className="text-muted-foreground">Aucun avis pour l’instant. Sois le premier ou la première !</li>}
            {row.reviews.map((r) => (
              <li key={r.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{r.user.name ?? "Membre"}</p>
                  <span className="font-serif text-xl text-gold">{r.rating}/10</span>
                </div>
                {r.title && <p className="mt-2 font-serif text-lg">{r.title}</p>}
                {r.body && <p className="mt-1 whitespace-pre-line text-sm text-foreground/85">{r.body}</p>}
                {r.photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.photoUrl} alt={`Photo de ${r.user.name ?? "membre"}`} className="mt-3 max-h-64 rounded-md object-cover" loading="lazy" />
                )}
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatDate(r.createdAt)}</span>
                  <LikeButton reviewId={r.id} count={r._count.likes} liked={liked.has(r.id)} disabled={!userId || r.userId === userId} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="Discussions" id="discussions">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>{userId ? <ThreadForm perfumeId={row.id} /> : <p className="text-sm text-muted-foreground">Connecte-toi pour lancer une discussion.</p>}</div>
          <ul className="divide-y rounded-lg border">
            {row.threads.length === 0 && <li className="p-4 text-muted-foreground">Aucune discussion.</li>}
            {row.threads.map((t) => (
              <li key={t.id}>
                <Link href={`/parfum/${perfume.slug}/discussions/${t.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-secondary/40">
                  <span>
                    <span className="block">{t.title}</span>
                    <span className="text-xs text-muted-foreground">par {t.user.name ?? "membre"} · {formatDate(t.createdAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><MessageCircle className="h-3.5 w-3.5" /> {t._count.posts}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </article>
  );
}
