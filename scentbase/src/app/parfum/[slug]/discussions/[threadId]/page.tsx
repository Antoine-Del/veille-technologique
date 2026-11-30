import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { ReplyForm } from "@/components/community/thread-form";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }: { params: { slug: string; threadId: string } }) {
  const thread = await prisma.discussionThread.findUnique({
    where: { id: params.threadId },
    include: { perfume: { include: { brand: true } }, posts: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } } },
  });
  if (!thread || thread.perfume.slug !== params.slug) notFound();
  const userId = await getCurrentUserId();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href={`/parfum/${params.slug}#discussions`} className="text-sm text-gold hover:underline">← {thread.perfume.brand.name} {thread.perfume.name}</Link>
      <h1 className="page-title">{thread.title}</h1>
      <ol className="space-y-3">
        {thread.posts.map((p) => (
          <li key={p.id} className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground">{p.user.name ?? "Membre"} · {formatDate(p.createdAt)}</p>
            <p className="mt-2 whitespace-pre-line">{p.body}</p>
          </li>
        ))}
      </ol>
      {userId ? <ReplyForm threadId={thread.id} /> : <p className="text-sm text-muted-foreground">Connecte-toi pour répondre.</p>}
    </div>
  );
}
