import type { Metadata } from "next";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";

export const metadata: Metadata = { title: "Profil" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const userId = await requireUserId("/profil");
  const [user, notes, families, accords, counts] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.note.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    prisma.fragranceFamily.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    prisma.accord.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { _count: { select: { collection: true, wishlist: true, wearLogs: true, reviews: true } } } }),
  ]);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex items-center gap-5">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-20 w-20 rounded-full border border-gold/40 object-cover" />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-gold/40 font-serif text-3xl text-gold">{(user.name ?? "?")[0]?.toUpperCase()}</div>
        )}
        <div>
          <h1 className="page-title">{user.name ?? "Sans pseudo"}</h1>
          <p className="text-sm text-muted-foreground">
            {counts._count.collection} en collection · {counts._count.wishlist} en wishlist · {counts._count.wearLogs} ports · {counts._count.reviews} avis
          </p>
        </div>
      </header>
      <ProfileForm
        user={{
          name: user.name ?? "", city: user.city ?? "", bio: user.bio ?? "", image: user.image ?? "", email: user.email ?? "",
          favoriteNotes: user.favoriteNotes, dislikedNotes: user.dislikedNotes, favoriteFamilies: user.favoriteFamilies, favoriteAccords: user.favoriteAccords,
        }}
        notes={notes}
        families={families}
        accords={accords}
      />
      {user.passwordHash && <PasswordForm />}
    </div>
  );
}
