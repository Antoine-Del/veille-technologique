"use client";
import { useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/server/actions/helpers";

type Action = (state: unknown, fd: FormData) => Promise<ActionResult<unknown>>;

/** Formulaire branché sur une Server Action, avec message de retour accessible */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  onSuccess,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (r: ActionResult<unknown>) => void;
}) {
  const [state, formAction] = useFormState(action, null as ActionResult<unknown> | null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
  }, [state, resetOnSuccess, onSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <p role="status" aria-live="polite" className={state?.ok ? "text-sm text-gold" : "text-sm text-destructive"}>
        {state ? (state.ok ? state.message : state.error) : null}
      </p>
    </form>
  );
}

export function SubmitButton({ children, ...props }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? "…" : children}
    </Button>
  );
}
