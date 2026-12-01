import { Em, Words } from "./ui";
import { Icon, type IconName } from "./icons";

export { Icon };

/** Label + icon-prefixed input wrapper (look B "Daylight ledger"). */
export function Field({
  id,
  label,
  icon,
  hint,
  prefix,
  children,
}: {
  id: string;
  label: string;
  icon: IconName;
  hint?: string;
  prefix?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-fg">
        {label}
      </label>
      <div className="group relative flex items-center rounded-2xl border border-line bg-panel-2 transition-[border-color,background,box-shadow] duration-150 focus-within:border-lime focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(47,98,255,0.12)]">
        <span className="pointer-events-none pl-4 text-muted transition-colors group-focus-within:text-lime">
          <Icon name={icon} />
        </span>
        {prefix && <span className="pl-2.5 text-sm text-muted">{prefix}</span>}
        {children}
      </div>
      {hint && <p className="mt-1.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

/** Class for the bare <input> inside <Field>. */
export const fieldInput = "h-12 w-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-fg outline-none placeholder:text-muted/70";

/** Look A "Night stage" side panel: glow, grain, serif/blue highlight headline, benefit list. */
export function StagePanel({
  eyebrow,
  pre,
  em,
  items,
  children,
  className = "",
}: {
  eyebrow: string;
  pre: string;
  em: string;
  items: [string, string][];
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-8 ${className}`}>
      <div>
        <span className="eyebrow bg-white/10 text-white/65">{eyebrow}</span>
        <h2 className="mt-5 text-[2.1rem] font-semibold leading-[1.12] tracking-tight text-white sm:text-[2.75rem]">
          <Words text={pre} />
          <br />
          <Em dark>{em}</Em>
        </h2>
      </div>
      <ul className="space-y-4">
        {items.map(([title, desc]) => (
          <li key={title} className="flex gap-3.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime/20 text-sky ring-1 ring-sky/30">
              <Icon name="check" className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="text-[15px] font-medium text-white">{title}</div>
              <div className="text-[13px] text-white/55">{desc}</div>
            </div>
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}

/** Two-pane auth shell: form first on phones, stage panel on the left from lg. */
export function AuthShell({ panel, children }: { panel: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="su mx-auto grid max-w-5xl overflow-hidden rounded-[1.8rem] border border-line bg-white shadow-[0_30px_80px_-40px_rgba(13,22,48,0.45)] lg:grid-cols-[1fr_1.05fr]">
      <div className="grain relative order-2 overflow-hidden bg-night px-6 py-10 sm:px-10 lg:order-1 lg:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(80% 55% at 20% 0%, rgba(47,98,255,.45), transparent 70%), radial-gradient(50% 40% at 100% 100%, rgba(123,92,255,.22), transparent 70%)",
          }}
        />
        <div className="relative">{panel}</div>
      </div>
      <div className="order-1 px-6 py-10 sm:px-10 lg:order-2 lg:py-14">{children}</div>
    </div>
  );
}
