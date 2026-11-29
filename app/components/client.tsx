"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { usePathname } from "next/navigation";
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
        <p className={`${compact ? "mt-1 text-xs" : "mt-2 text-sm"} text-rose`} role="alert">
          {state.error}
        </p>
      )}
      {state.ok && !compact && <p className="mt-2 text-sm text-emerald-600">{state.ok}</p>}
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
    <div className="flex overflow-hidden rounded-full border border-[var(--hdr-line,var(--line))] text-xs">
      {(["my", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => onSet(l)}
          className={`px-2.5 py-1 ${lang === l ? "bg-lime font-semibold text-white" : "text-[var(--hdr-muted,var(--muted))] hover:text-[var(--hdr-fg,var(--fg))]"}`}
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

// Header that floats transparent over the homepage hero and turns into a white bar elsewhere.
// Children use the --hdr-* colour variables so they adapt automatically.
export function HeaderFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const overHero = path === "/";
  return (
    <header
      className={
        overHero
          ? "absolute inset-x-0 top-0 z-30 [--hdr-fg:#fff] [--hdr-muted:rgba(255,255,255,.72)] [--hdr-line:rgba(255,255,255,.28)] [--hdr-hover:rgba(255,255,255,.12)]"
          : "sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur [--hdr-fg:var(--fg)] [--hdr-muted:var(--muted)] [--hdr-line:var(--line)] [--hdr-hover:var(--panel-2)]"
      }
      style={{ color: "var(--hdr-fg)" }}
    >
      {children}
    </header>
  );
}
