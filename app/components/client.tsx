"use client";

import { useActionState, useEffect, useRef, useState, ViewTransition } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "next/link";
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
    // only same-site paths: never let a server answer send the browser somewhere else
    if (state.go?.startsWith("/") && !state.go.startsWith("//")) {
      (window as { __czNavigating?: boolean }).__czNavigating = true; // SignedInRedirect stands down
      window.location.replace(state.go);
    }
  }, [state, reset]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state.error && (
        <p className={`${compact ? "mt-1 text-xs" : "mt-2 text-sm"} text-rose`} role="alert">
          {state.error}
        </p>
      )}
      {state.ok && !compact && <p className="mt-2 text-sm text-ok">{state.ok}</p>}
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
  variant?: "primary" | "accent" | "ghost" | "danger";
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

/** Password input with show/hide, for use inside <Field>. */
export function PasswordInput({
  id,
  name,
  autoComplete,
  minLength,
  className,
  showLabel,
  hideLabel,
}: {
  id: string;
  name: string;
  autoComplete: string;
  minLength?: number;
  className: string;
  showLabel: string;
  hideLabel: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <>
      <input id={id} name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} className={className} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-pressed={show}
        className="mr-2 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-line/60 hover:text-fg"
      >
        {show ? hideLabel : showLabel}
      </button>
    </>
  );
}

export function LangToggle({ lang, onSet }: { lang: "my" | "en"; onSet: (l: "my" | "en") => Promise<void> }) {
  // Quiet segmented control: the chosen language is a white chip on a soft track (no loud accent fill).
  return (
    <div className="inline-flex h-9 items-center rounded-full border border-[var(--hdr-line,var(--line))] p-[3px] align-middle text-[13px] leading-none">
      {(["my", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onSet(l)}
          aria-pressed={lang === l}
          className={`h-full rounded-full px-3.5 transition-colors xl:px-3 duration-150 ${
            lang === l
              ? "bg-[var(--hdr-hover,var(--panel-2))] font-semibold text-[var(--hdr-fg,var(--fg))]"
              : "text-[var(--hdr-muted,var(--muted))] hover:text-[var(--hdr-fg,var(--fg))]"
          }`}
        >
          {l === "my" ? "မြန်မာ" : "EN"}
        </button>
      ))}
    </div>
  );
}

/**
 * Light / dark switch. Dark is the default; a click saves the opposite of what is showing in the
 * "theme" cookie (read by the server into <html data-theme>, so the next page load paints right first time).
 * Icons swap in CSS (.theme-dark-only / .theme-light-only) so server and client markup always match.
 */
export function ThemeToggle({ label }: { label: string }) {
  const flip = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme !== "light";
    const next = dark ? "light" : "dark";
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
    const apply = () => {
      root.dataset.theme = next;
    };
    const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (d.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(apply);
    else apply();
  };
  return (
    <button
      type="button"
      onClick={flip}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--hdr-line,var(--line))] xl:h-9 xl:w-9 transition-colors duration-150 hover:bg-[var(--hdr-hover,var(--panel-2))]"
    >
      {/* moon while light (tap for dark), sun while dark */}
      <svg viewBox="0 0 16 16" className="theme-light-only h-4 w-4" aria-hidden>
        <path d="M13.2 9.6A5.5 5.5 0 0 1 6.4 2.8a5.5 5.5 0 1 0 6.8 6.8z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 16 16" className="theme-dark-only h-4 w-4" aria-hidden>
        <circle cx="8" cy="8" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </button>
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

/**
 * Header nav with the current section highlighted (plain text: the active link is full colour, the rest muted).
 * The page slides in the direction of travel (link to the right = forward).
 * `sheet` = the big rows inside the phone menu.
 */
export function NavLinks({ items, sheet = false }: { items: [string, string][]; sheet?: boolean }) {
  const path = usePathname();
  // Link the user just clicked: highlight it at once instead of after the server round trip
  // (the VPS is far from Myanmar/Vietnam, so a page can take a second to arrive). Cleared when the route lands.
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(null);
  const isActive = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const routeIndex = items.findIndex(([href]) => isActive(href));
  const pending = clicked && clicked.from === path ? items.findIndex(([href]) => href === clicked.href) : -1;
  const current = pending >= 0 ? pending : routeIndex;
  useEffect(() => setClicked(null), [path]); // route landed (or back/forward): drop the optimistic link
  return (
    <>
      {items.map(([href, label], i) => {
        const active = i === current;
        const dir = routeIndex < 0 || i === routeIndex ? [] : [i > routeIndex ? "nav-forward" : "nav-back"];
        return (
          <Link
            key={href}
            href={href}
            transitionTypes={dir}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab/window
              if (i !== routeIndex) setClicked({ href, from: path });
            }}
            aria-current={i === routeIndex ? "page" : undefined}
            className={
              sheet
                ? `flex items-center justify-between border-b border-line py-4 text-[17px] font-medium ${active ? "text-lime" : "text-fg"}`
                : `nav-u whitespace-nowrap py-2 font-medium transition-colors duration-150 ${
                    active ? "text-[var(--hdr-fg)]" : "text-[var(--hdr-muted)] hover:text-[var(--hdr-fg)]"
                  }`
            }
          >
            {label}
            {sheet && (
              <svg viewBox="0 0 12 12" className="h-3 w-3 opacity-40" aria-hidden>
                <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            )}
          </Link>
        );
      })}
    </>
  );
}

/**
 * Phone / tablet menu: a round menu button that opens a full-screen white sheet with the site map, the language
 * switch and the sign-in buttons. Closes on route change, Escape, or the close button.
 */
export function MobileMenu({
  logo,
  items,
  lang,
  onSetLang,
  menuLabel,
  closeLabel,
  themeLabel,
  footer,
}: {
  logo: React.ReactNode;
  items: [string, string][];
  lang: "my" | "en";
  onSetLang: (l: "my" | "en") => Promise<void>;
  menuLabel: string;
  closeLabel: string;
  themeLabel: string;
  footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={menuLabel}
        aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hdr-line)] transition-colors duration-150 hover:bg-[var(--hdr-hover)] xl:hidden"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
          <path d="M2.5 5.5h11M2.5 10.5h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={menuLabel}
          className="menu-sheet fixed inset-0 z-50 flex flex-col bg-page text-fg [--hdr-fg:var(--fg)] [--hdr-muted:var(--muted)] [--hdr-line:var(--line)] [--hdr-hover:var(--panel-2)] [--hdr-accent:var(--lime)] xl:hidden"
        >
          <div className="mx-auto flex h-16 w-full max-w-6xl shrink-0 items-center justify-between px-4">
            {logo}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={closeLabel}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition-colors duration-150 hover:bg-panel-2"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <nav className="mx-auto w-full max-w-6xl flex-1 overflow-y-auto px-4 pt-2">
            <NavLinks items={items} sheet />
          </nav>
          <div className="mx-auto w-full max-w-6xl space-y-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
            <div className="flex items-center gap-2">
              <LangToggle lang={lang} onSet={onSetLang} />
              <ThemeToggle label={themeLabel} />
            </div>
            {footer}
          </div>
        </div>,
          // portal to <body>: the solid header's backdrop-filter would otherwise trap a fixed child inside its 64 px
          document.body,
        )}
    </>
  );
}

/**
 * Wraps each page: on a route change the old page fades/slides out and the new one in (direction from the
 * nav's transition types; plain links get a soft fade-up). Same-route updates (forms, filters) don't animate here.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <ViewTransition
      key={path}
      enter={{ "nav-forward": "slide-fwd", "nav-back": "slide-back", default: "page-in" }}
      exit={{ "nav-forward": "slide-fwd", "nav-back": "slide-back", default: "page-out" }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  );
}

/** Crossfade for content that swaps within one route (tab/filter changes keyed by a search param). */
export function SwapFade({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <ViewTransition key={k} enter="swap-in" exit="swap-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

// Header that floats transparent over the homepage hero and turns into a white bar elsewhere.
// Children use the --hdr-* colour variables so they adapt automatically.
/** The home hero stays pinned while the next section slides up over it like a sheet (owner, 2026-12-08:
 *  "add a transition between these two sections"). Pinned at top = min(0, screen − hero height), so a hero taller
 *  than the screen still scrolls to its bottom before it pins. */
export function CoverHero({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [top, setTop] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setTop(Math.min(0, innerHeight - el.offsetHeight));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      removeEventListener("resize", fit);
    };
  }, []);
  return (
    <section ref={ref} className={`sticky ${className}`} style={{ position: "sticky", top }}>
      {children}
    </section>
  );
}

export function HeaderFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const overHero = path === "/";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // boolean state: React skips re-renders while the value doesn't change, so no rAF throttle needed
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);
  // Homepage: transparent over the hero, then a white bar once you scroll. Other pages: white bar, shadow when scrolled.
  const transparent = overHero && !scrolled;
  return (
    <header
      data-home={overHero ? "" : undefined}
      className={`group/hdr ${overHero ? "fixed" : "sticky"} inset-x-0 top-0 z-30 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out ${
        transparent
          ? "border-transparent bg-transparent [--hdr-fg:#fff] [--hdr-muted:rgba(255,255,255,.72)] [--hdr-line:rgba(255,255,255,.28)] [--hdr-hover:rgba(255,255,255,.12)] [--hdr-accent:#ffa463] [--hdr-cta-bg:var(--grad)] [--hdr-cta-fg:#fff]"
          : `border-line bg-page/85 backdrop-blur-md [--hdr-fg:var(--fg)] [--hdr-muted:var(--muted)] [--hdr-line:var(--line)] [--hdr-hover:var(--panel-2)] [--hdr-cta-bg:var(--grad)] [--hdr-cta-fg:#fff] ${
              scrolled ? "shadow-[0_8px_30px_-18px_rgba(13,22,48,0.35)]" : ""
            }`
      }`}
      style={{ color: "var(--hdr-fg)", viewTransitionName: "site-header" }}
    >
      {children}
      {/* thin scroll-progress line (CSS scroll-driven; hidden where unsupported) */}
      <span aria-hidden className="scroll-progress" />
    </header>
  );
}

/**
 * Scroll-reveal fallback for browsers without CSS scroll-driven animations (older Safari/Firefox):
 * elements below the fold start hidden and rise in when they enter the viewport. Content above the
 * fold, no-JS visitors and reduced-motion users always see everything.
 */
export function ScrollReveal() {
  const path = usePathname();
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll<HTMLElement>(".reveal")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    els.forEach((el) => {
      const i = [...(el.parentElement?.children ?? [])].indexOf(el);
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      el.classList.add("io-hidden");
    });
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.remove("io-hidden");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);
  return null;
}

// Avatar + name button in the header. Opens a small menu showing who is logged in, with profile/account links and log out.
export function AccountMenu({
  name,
  username,
  roleLabel,
  avatarUrl,
  links,
  logoutLabel,
  onSignOut,
}: {
  name: string;
  username: string;
  roleLabel: string;
  avatarUrl: string | null;
  links: { href: string; label: string }[];
  logoutLabel: string;
  onSignOut: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const avatar = (size: string) =>
    avatarUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`} />
    ) : (
      <span className={`${size} flex items-center justify-center rounded-full bg-grad text-sm font-semibold text-white`}>
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    );

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-9 items-center gap-2 rounded-full border border-[var(--hdr-line)] pl-1 pr-3 text-[13px] leading-none transition hover:bg-[var(--hdr-hover)]"
      >
        {avatar("h-7 w-7")}
        <span className="hidden max-w-[9rem] truncate font-medium sm:inline">{name}</span>
        <svg viewBox="0 0 12 12" className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-panel text-fg shadow-xl"
        >
          <div className="flex items-center gap-3 border-b border-line p-4">
            {avatar("h-10 w-10")}
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{name}</div>
              <div className="truncate text-xs text-muted">@{username}</div>
              <span className="mt-1 inline-block rounded-full bg-panel-2 px-2 py-0.5 text-[12px] text-muted">{roleLabel}</span>
            </div>
          </div>
          <nav className="py-1 text-sm">
            {links.map((l) => (
              <a key={l.href} href={l.href} role="menuitem" className="block px-4 py-2.5 hover:bg-panel-2">
                {l.label}
              </a>
            ))}
          </nav>
          <form action={onSignOut} className="border-t border-line">
            <button role="menuitem" className="w-full px-4 py-2.5 text-left text-sm text-rose hover:bg-rose/5">
              {logoutLabel}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Opens the browser's print dialog (receipts: "Save as PDF"). */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-primary">
      {label}
    </button>
  );
}

/**
 * Login / sign-up pages only. Browsers (iOS Chrome especially) can show these from their back/forward cache or
 * Next's client cache after the person signed in elsewhere (another tab, the TikTok → Safari hop), so the server's
 * "already signed in" redirect never runs. Re-check on load, on bfcache restore and when the tab comes back.
 */
export function SignedInRedirect({ to = "/dashboard" }: { to?: string }) {
  useEffect(() => {
    let done = false;
    const check = async () => {
      if (done || document.visibilityState !== "visible" || (window as { __czNavigating?: boolean }).__czNavigating) return;
      try {
        const r = await fetch("/api/auth/me", { cache: "no-store" });
        if ((await r.json()).signedIn && !(window as { __czNavigating?: boolean }).__czNavigating) {
          done = true;
          window.location.replace(to);
        }
      } catch {
        /* offline: leave the page as it is */
      }
    };
    check();
    const onShow = () => check();
    // after a submit, in case the browser still doesn't move on: look again a few times
    const onSubmit = () => [1500, 3500, 7000].forEach((ms) => setTimeout(check, ms));
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onShow);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onShow);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [to]);
  return null;
}

/** Renders its children only on the landing page (/). Used for the site footer. */
export function LandingOnly({ children }: { children: React.ReactNode }) {
  return usePathname() === "/" ? <>{children}</> : null;
}

/** "Continue with Google". On the sign-up page it passes the role picked above it (only used for a new account). */
export function GoogleButton({ label }: { label: string }) {
  const start = () => {
    const role = (document.querySelector('input[name="role"]:checked') as HTMLInputElement | null)?.value;
    window.location.assign(`/api/auth/google/start${role === "brand" ? "?role=brand" : ""}`);
  };
  return (
    // The page's one CTA (owner, 2026-12-11: "isn't popping"): the orange gradient pill, Google's G kept on a white disc
    <button type="button" onClick={start} className="btn btn-accent h-14 w-full gap-3 text-[16px] font-semibold">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white shadow-sm">
      <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
      </svg>
      </span>
      {label}
    </button>
  );
}

export function OrDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-[12px] uppercase tracking-[0.12em] text-muted">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/**
 * A small pop-over menu on a native <details>: closes on a click outside, on Escape and once an option (a link)
 * is picked, so soft navigation doesn't leave it hanging open.
 */
export function Dropdown({
  summary,
  children,
  align = "left",
  className = "",
  width = "w-[min(calc(100vw-2rem),24rem)]",
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  align?: "left" | "right";
  className?: string;
  width?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const down = (e: PointerEvent) => {
      if (d.open && !d.contains(e.target as Node)) d.open = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && d.open) {
        d.open = false;
        d.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <details
      ref={ref}
      className={`relative ${className}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a") && ref.current) ref.current.open = false;
      }}
    >
      <summary className="list-none [&::-webkit-details-marker]:hidden">{summary}</summary>
      <div
        className={`absolute top-full z-30 mt-2 ${width} rounded-[22px] border border-line bg-panel p-4 shadow-[0_18px_50px_-18px_rgba(13,22,48,.55)] ${
          align === "right" ? "right-0" : "left-0"
        }`}
      >
        {children}
      </div>
    </details>
  );
}
