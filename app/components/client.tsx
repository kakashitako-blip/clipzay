"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "../actions";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

// Any form that calls a server action and shows its error / success message inline.
export function ActionForm({
  action,
  children,
  className,
  reset = false,
  compact = false,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  reset?: boolean;
  compact?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset && state.ok) ref.current?.reset();
  }, [state, reset]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state.error && (
        <p className={`${compact ? "mt-1 text-xs" : "mt-2 text-sm"} text-rose-400`} role="alert">
          {state.error}
        </p>
      )}
      {state.ok && !compact && <p className="mt-2 text-sm text-lime-300">{state.ok}</p>}
    </form>
  );
}

export function Submit({
  children,
  variant = "primary",
  name,
  value,
  className = "",
}: {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "danger";
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button name={name} value={value} disabled={pending} className={`btn btn-${variant} ${className}`}>
      {pending ? "…" : children}
    </button>
  );
}

export function LangToggle({ lang, onSet }: { lang: "my" | "en"; onSet: (l: "my" | "en") => Promise<void> }) {
  return (
    <div className="flex overflow-hidden rounded-full border border-line text-xs">
      {(["my", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => onSet(l)}
          className={`px-2.5 py-1 ${lang === l ? "bg-lime text-ink font-semibold" : "text-muted hover:text-fg"}`}
        >
          {l === "my" ? "မြန်မာ" : "EN"}
        </button>
      ))}
    </div>
  );
}

export function CopyCode({ code }: { code: string }) {
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(code)}
      className="rounded-md border border-dashed border-lime/60 bg-lime/10 px-2 py-1 font-mono text-sm text-lime"
      title="Copy"
    >
      {code} ⧉
    </button>
  );
}
