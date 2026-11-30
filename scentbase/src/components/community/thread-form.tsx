"use client";
import { Input, Textarea } from "@/components/ui/input";
import { createThread, replyToThread } from "@/server/actions/community";
import { ActionForm, SubmitButton } from "./action-form";

export function ThreadForm({ perfumeId }: { perfumeId: string }) {
  return (
    <ActionForm action={createThread} resetOnSuccess className="space-y-2">
      <input type="hidden" name="perfumeId" value={perfumeId} />
      <Input name="title" placeholder="Sujet : tenue en été ? meilleur batch ?" required minLength={3} maxLength={140} aria-label="Sujet" />
      <Textarea name="body" placeholder="Ton message" required maxLength={4000} aria-label="Message" />
      <SubmitButton size="sm" variant="outline">Lancer la discussion</SubmitButton>
    </ActionForm>
  );
}

export function ReplyForm({ threadId }: { threadId: string }) {
  return (
    <ActionForm action={replyToThread} resetOnSuccess className="space-y-2">
      <input type="hidden" name="threadId" value={threadId} />
      <Textarea name="body" placeholder="Ta réponse" required maxLength={4000} aria-label="Réponse" />
      <SubmitButton size="sm">Répondre</SubmitButton>
    </ActionForm>
  );
}
