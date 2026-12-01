import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Noto_Sans_Myanmar } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { getLang, getT, type Key } from "@/lib/i18n";
import { balance, listSocialAccounts } from "@/lib/db";
import { DEMO_MODE, mmk } from "@/lib/config";
import { setLangAction, signOutAction } from "./actions";
import { AccountMenu, HeaderFrame, LangToggle, NavLinks, PageTransition, ScrollReveal } from "./components/client";
import { SocialLinks } from "./components/social";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const myanmar = Noto_Sans_Myanmar({ variable: "--font-myanmar", subsets: ["myanmar"], weight: ["400", "600", "700"] });

// Burmese by default: Facebook/Telegram/Viber crawlers send no cookie, so link previews come out in Burmese.
const META = {
  my: {
    title: "ShalClip — မြန်မာ clipping marketplace",
    description:
      "Streamer နဲ့ brand တွေရဲ့ ဗီဒီယိုကို TikTok မှာ clip လုပ်ပြီး view ၁,၀၀၀ တိုင်းအတွက် ကျပ်ငွေ ရယူပါ။ View အစစ်ကိုပဲ ပေးပါတယ်။",
    locale: "my_MM",
  },
  en: {
    title: "ShalClip — Myanmar clipping marketplace",
    description: "Streamers and brands pay Myanmar clippers per 1,000 views on TikTok.",
    locale: "en_US",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const m = META[await getLang()];
  return {
    title: m.title,
    description: m.description,
    // absolute URLs for the share image; behind the tunnel the request host is localhost
    metadataBase: new URL(process.env.SITE_URL ?? "https://shalclip.com"),
    openGraph: { siteName: "ShalClip", type: "website", title: m.title, description: m.description, locale: m.locale },
    // pre-launch demo data must never be indexed
    ...(DEMO_MODE ? { robots: { index: false, follow: false } } : {}),
  };
}

// Browser bar / phone status bar in the brand's Night (MOTION.md look A)
export const viewport: Viewport = { themeColor: "#0b1226" };

function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
        <rect x="2" y="2" width="24" height="24" rx="8" fill="var(--lime)" />
        <path d="M11 8.5v11l9-5.5z" fill="#fff" />
      </svg>
      <span>
        <span className="serif text-[19px]">Shal</span>Clip
      </span>
    </span>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const { lang, t } = await getT();
  // Wallet / admin / profile live in the account menu; the top nav stays the public site map.
  const nav: [string, string][] = [
    ["/", t("home")],
    ["/campaigns", t("campaigns")],
    ["/leaderboard", t("lb_title")],
    ["/how-it-works", t("nav_how")],
    ["/brands", t("nav_brands")],
    ["/help", t("help")],
  ];
  if (user) nav.push([user.role === "admin" ? "/admin" : "/dashboard", t(user.role === "admin" ? "admin" : "dashboard")]);
  else if (DEMO_MODE) nav.push(["/demo/dashboard", t("dashboard")]);

  return (
    <html
      lang={lang}
      className={`${geist.variable} ${geistMono.variable} ${serif.variable} ${myanmar.variable} overflow-x-clip antialiased`}
    >
      <body className="flex min-h-screen flex-col overflow-x-clip font-sans">
        <HeaderFrame>
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
            <Link href="/">
              <Logo />
            </Link>
            <nav className="mx-auto hidden gap-0.5 text-[13px] xl:flex">
              <NavLinks items={nav} />
            </nav>
            <div className="ml-auto flex items-center gap-2 xl:ml-0">
              <LangToggle lang={lang} onSet={setLangAction} />
              {user ? (
                <>
                  {user.role === "clipper" && (
                    <Link
                      href="/dashboard/wallet"
                      className="hidden whitespace-nowrap rounded-full border border-[var(--hdr-line)] px-3 py-1 font-mono text-xs xl:inline-flex"
                    >
                      {mmk(balance(user.id), t("ks"))}
                    </Link>
                  )}
                  <AccountMenu
                    name={user.display_name}
                    username={user.username}
                    roleLabel={t(`pf_role_${user.role}` as Key)}
                    avatarUrl={listSocialAccounts(user.id).find((a) => a.avatar_url)?.avatar_url ?? null}
                    links={[
                      { href: "/dashboard/profile", label: t("pf_title") },
                      ...(user.role === "clipper"
                        ? [
                            { href: "/dashboard/accounts", label: t("pf_tiktok_menu") },
                            { href: "/dashboard/wallet", label: t("wallet") },
                          ]
                        : []),
                      { href: "/dashboard", label: t("dashboard") },
                      ...(user.role === "admin" ? [{ href: "/admin", label: t("admin") }] : []),
                    ]}
                    logoutLabel={t("logout")}
                    onSignOut={signOutAction}
                  />
                </>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-2 rounded-full border border-[var(--hdr-line)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide transition hover:bg-[var(--hdr-hover)]"
                >
                  <span aria-hidden>→</span> {t("login")}
                </Link>
              )}
            </div>
          </div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 text-[13px] xl:hidden">
            <NavLinks items={nav} mobile />
          </nav>
        </HeaderFrame>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          <PageTransition>{children}</PageTransition>
          <ScrollReveal />
        </main>
        <footer className="border-t border-line bg-panel-2/60 px-4 pb-8 pt-14 text-sm">
          <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
            <div className="space-y-4">
              <Link href="/">
                <Logo />
              </Link>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted">{t("ft_tagline")}</p>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg">{t("ft_contact")}</div>
                <div className="-ml-2 mt-2">
                  <SocialLinks soonLabel={t("soon")} />
                </div>
                {process.env.CONTACT_EMAIL && (
                  <a href={`mailto:${process.env.CONTACT_EMAIL}`} className="mt-1 inline-block text-[13px] text-muted hover:text-fg">
                    {process.env.CONTACT_EMAIL}
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["TikTok", "KBZPay", "WavePay"].map((x) => (
                  <span key={x} className="pill border-line bg-white text-[10px] text-muted">
                    {x}
                  </span>
                ))}
              </div>
            </div>
            {(
              [
                [t("ft_product"), [["/campaigns", t("campaigns")], ["/leaderboard", t("lb_title")], ["/how-it-works", t("nav_how")], ["/brands", t("nav_brands")]]],
                [t("ft_support"), [["/help", t("help")], ["/help#money", "FAQ"], ["/signup", t("signup")], ["/login", t("login")]]],
                [t("ft_legal"), [["/terms", t("terms")], ["/privacy", t("privacy")]]],
              ] as [string, [string, string][]][]
            ).map(([head, links]) => (
              <div key={head}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg">{head}</div>
                <ul className="mt-4 space-y-2.5">
                  {links.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} prefetch={false} className="text-[13px] text-muted transition-colors hover:text-fg">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-muted">
            <span>
              © {new Date().getFullYear()} ShalClip. {t("ft_rights")}
            </span>
            <span>{t("ft_made")}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
