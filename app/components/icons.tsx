/** One line-icon set for the whole site (24px grid, stroke = currentColor). Replaces emoji, which render
 * differently on every phone and look cheap next to the type. Add a path here instead of using an emoji. */
const PATHS = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  at: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 15h2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  scissors:
    "M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12",
  megaphone: "M3 11v3l2 .6M3 11l15-5v13L5 14.6M3 11v3m2 .6 1 3.9a2 2 0 0 0 3.9-1L9.3 16M21 10v3",
  shield: "M12 21s7.5-3.6 7.5-9.5V5.5L12 3 4.5 5.5v6C4.5 17.4 12 21 12 21Z",
  shieldCheck: "M12 21s7.5-3.6 7.5-9.5V5.5L12 3 4.5 5.5v6C4.5 17.4 12 21 12 21ZM9 12l2 2 4-4",
  pulse: "M3 12h4l2.5-6 5 12 2.5-6h4",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  scale: "M12 4v16M8 20h8M5 7h14M12 4l-1 3M5 7l-3 7a3 3 0 0 0 6 0L5 7Zm14 0-3 7a3 3 0 0 0 6 0l-3-7Z",
  hourglass: "M6 3h12M6 21h12M7 3v3.5a5 5 0 0 0 10 0V3M7 21v-3.5a5 5 0 0 1 10 0V21",
  ban: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.6 5.6l12.8 12.8",
  banknote: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6.5 12h.01M17.5 12h.01",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm-6-3a6 6 0 0 0 12 0M12 18v3",
  film: "M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h16M4 16h4M16 8h4M16 16h4",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  alert: "M12 4 2.5 20h19L12 4ZM12 10v4.5M12 17.5h.01",
  idCard: "M3 5h18v14H3zM9 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 16a3 3 0 0 1 6 0M14.5 10H18M14.5 14H18",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  clip: "M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8",
  calendar: "M4 6h16v15H4zM16 3v4M8 3v4M4 11h16",
  heart: "M12 20s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.4 12 20 12 20Z",
  comment: "M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2Z",
  bookmark: "M18 21l-6-4-6 4V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2Z",
  share: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  trophy:
    "M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8 21h8M9 21l1-3h4l1 3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2",
  pause: "M9 5v14M15 5v14",
  checkCircle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.3l2.7 2.7L16 9.5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-4 w-4", strokeWidth = 1.8 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Inline icon + label that sits on the text baseline (for headings, banners and pills). */
export function IconLabel({ name, children, className = "" }: { name: IconName; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <Icon name={name} className="h-[1.05em] w-[1.05em]" />
      {children}
    </span>
  );
}

/** Rank 1–3 badge in the podium tints (gold / silver / bronze) instead of medal emoji. */
const RANK_TINT = [
  "bg-[#FCD34D]/25 text-[#9A6B00] ring-[#FCD34D]/60 dark:bg-[#FCD34D]/20 dark:text-[#FCD34D] dark:ring-[#FCD34D]/50",
  "bg-[#E2E8F0]/70 text-[#4B5570] ring-[#CBD2DE] dark:bg-[#E2E8F0]/15 dark:text-[#E2E8F0] dark:ring-[#E2E8F0]/45",
  "bg-[#FB923C]/20 text-[#A4480F] ring-[#FB923C]/50 dark:bg-[#FB923C]/20 dark:text-[#FDBA74] dark:ring-[#FB923C]/45",
];
const RANK_TINT_DARK = [
  "bg-[#FCD34D]/20 text-[#FCD34D] ring-[#FCD34D]/50",
  "bg-[#E2E8F0]/15 text-[#E2E8F0] ring-[#E2E8F0]/45",
  "bg-[#FB923C]/20 text-[#FDBA74] ring-[#FB923C]/45",
];
export function RankBadge({ rank, dark = false, className = "h-6 w-6 text-[11px]" }: { rank: number; dark?: boolean; className?: string }) {
  const tint = (dark ? RANK_TINT_DARK : RANK_TINT)[rank - 1] ?? "";
  return (
    <span className={`inline-flex items-center justify-center rounded-full font-mono font-semibold ring-1 ${tint} ${className}`} aria-label={`#${rank}`}>
      {rank}
    </span>
  );
}
