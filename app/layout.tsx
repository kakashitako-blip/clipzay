import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Myanmar } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import { cookies } from "next/headers";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { getLang, getT, type Key } from "@/lib/i18n";
import { balance, listSocialAccounts } from "@/lib/db";
import { DEMO_MODE, mmk, PRIVATE_MODE } from "@/lib/config";
import { setLangAction, signOutAction } from "./actions";
import { AccountMenu, HeaderFrame, LangToggle, MobileMenu, ThemeToggle, NavLinks, PageTransition, ScrollReveal, LandingOnly } from "./components/client";
import { SocialLinks } from "./components/social";
import { ChatWidget } from "./components/chat-widget";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], preload: false }); // fallback only: Walone covers Latin
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Main site font: Z06-Walone (ZinBo). Covers Latin + Unicode Burmese; Geist / Noto fill any missing glyphs (dashes, arrows, kyat sign).
const walone = localFont({
  variable: "--font-walone",
  display: "swap",
  src: [
    { path: "./fonts/walone-regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/walone-bold.woff2", weight: "700", style: "normal" },
  ],
});
const myanmar = Noto_Sans_Myanmar({ variable: "--font-myanmar", subsets: ["myanmar"], weight: ["400", "700"], preload: false }); // fallback only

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
    <span className="inline-flex items-center gap-2 text-[17px] font-semibold leading-none tracking-tight">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
        <defs>
          <linearGradient id="shal-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffa21f" />
            <stop offset="1" stopColor="#e23d0b" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="24" height="24" rx="8" fill="url(#shal-mark)" />
        <path d="M11 8.5v11l9-5.5z" fill="#fff" />
      </svg>
      <span>
        <span className="text-[color:var(--hdr-accent,var(--lime))]">Shal</span>Clip
      </span>
    </span>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const { lang, t } = await getT();
  // dark by default (owner's call 2026-12-03); light only when the visitor picked it with the sun/moon switch
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  // Wallet / admin / profile live in the account menu; the top nav stays the public site map.
  // Signed out, every page but sign-up/legal is behind the sign-in wall (proxy.ts), so the site links are hidden.
  const nav: [string, string][] = !user ? [] : [
    ["/", t("home")],
    ["/campaigns", t("campaigns")],
    ["/leaderboard", t("lb_title")],
    ["/how-it-works", t("nav_how")],
    ["/brands", t("nav_brands")],
    ["/help", t("help")],
  ];
  // Desktop bar: the logo already goes home, and signed-in pages live in the account menu.
  const siteNav = nav.slice(1);
  if (user) nav.push([user.role === "admin" ? "/admin" : "/dashboard", t(user.role === "admin" ? "admin" : "dashboard")]);
  else if (DEMO_MODE) nav.push(["/demo/dashboard", t("dashboard")]);

  return (
    <html
      lang={lang}
      data-theme={theme}
      className={`${walone.variable} ${geist.variable} ${geistMono.variable} ${myanmar.variable} overflow-x-clip antialiased`}
    >
      <body className="flex min-h-screen flex-col overflow-x-clip font-sans">
        <HeaderFrame>
          <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-10 px-5 sm:px-8 lg:px-12">
            <Link href="/" aria-label="ShalClip" className="flex h-9 shrink-0 items-center leading-none">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-7 text-[14px] xl:flex">
              <NavLinks items={siteNav} />
            </nav>
            <div className="ml-auto flex items-center gap-2.5">
              <div className="hidden items-center gap-2.5 xl:flex">
                <LangToggle lang={lang} onSet={setLangAction} />
                <ThemeToggle label={t("theme_toggle")} />
              </div>
              {user ? (
                <>
                  {user.role === "clipper" && (
                    <Link
                      href="/dashboard/wallet"
                      className="hidden h-9 items-center whitespace-nowrap rounded-full border border-[var(--hdr-line)] px-3.5 font-mono text-[13px] leading-none transition-colors duration-150 hover:bg-[var(--hdr-hover)] xl:inline-flex"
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
                <>
                  {/* opening soon (PRIVATE_MODE): no sign-up CTA, the pill is Log in */}
                  {!PRIVATE_MODE && (
                  <Link
                    href="/login"
                    className="hidden h-9 items-center rounded-full px-3.5 text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--hdr-hover)] sm:inline-flex"
                  >
                    {t("login")}
                  </Link>
                  )}
                  <Link
                    href={PRIVATE_MODE ? "/login" : "/signup?role=clipper"}
                    className="inline-flex h-9 items-center whitespace-nowrap rounded-full [background:var(--hdr-cta-bg)] px-4 text-[14px] font-semibold text-[var(--hdr-cta-fg)] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.97]"
                  >
                    {t(PRIVATE_MODE ? "login" : "start_clipping")}
                  </Link>
                </>
              )}
              <MobileMenu
                logo={<Logo />}
                items={nav}
                lang={lang}
                onSetLang={setLangAction}
                menuLabel={t("nav_menu")}
                closeLabel={t("nav_close")}
                themeLabel={t("theme_toggle")}
                footer={
                  user ? null : PRIVATE_MODE ? (
                    <Link href="/login" className="btn btn-accent h-12 w-full">
                      {t("login")}
                    </Link>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/login" className="btn btn-ghost h-12">
                        {t("login")}
                      </Link>
                      <Link href="/signup?role=clipper" className="btn btn-accent h-12">
                        {t("start_clipping")}
                      </Link>
                    </div>
                  )
                }
              />
            </div>
          </div>
        </HeaderFrame>
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-8 sm:px-8 lg:px-12">
          <PageTransition>{children}</PageTransition>
          <ScrollReveal />
        </main>
        <LandingOnly>
        <footer className="border-t border-line bg-panel-2/60 px-5 pb-8 pt-14 text-sm sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-[1600px] gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
            <div className="space-y-4">
              <Link href="/">
                <Logo />
              </Link>
              <p className="max-w-xs text-[14px] leading-relaxed text-muted">{t("ft_tagline")}</p>
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-fg">{t("ft_contact")}</div>
                <div className="-ml-2 mt-2">
                  <SocialLinks soonLabel={t("soon")} />
                </div>
                {process.env.CONTACT_EMAIL && (
                  <a href={`mailto:${process.env.CONTACT_EMAIL}`} className="inline-block py-1.5 text-[14px] text-muted hover:text-fg">
                    {process.env.CONTACT_EMAIL}
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["TikTok", "KBZPay", "WavePay"].map((x) => (
                  <span key={x} className="pill border-line bg-panel text-[11px] text-muted">
                    {x}
                  </span>
                ))}
              </div>
            </div>
            {(
              [
                [t("ft_product"), [["/campaigns", t("campaigns")], ["/leaderboard", t("lb_title")], ["/how-it-works", t("nav_how")], ["/guide", t("nav_guide")], ["/brands", t("nav_brands")]]],
                [t("ft_support"), [["/help", t("help")], ["/help#money", "FAQ"], ["/signup", t("signup")], ["/login", t("login")]]],
                [t("ft_legal"), [["/terms", t("terms")], ["/privacy", t("privacy")]]],
              ] as [string, [string, string][]][]
            ).map(([head, links]) => (
              <div key={head}>
                <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-fg">{head}</div>
                <ul className="mt-3 space-y-0.5">
                  {links.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} prefetch={false} className="inline-block py-1.5 text-[14px] text-muted transition-colors hover:text-fg">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-12 flex max-w-[1600px] flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-muted">
            <span>
              © {new Date().getFullYear()} ShalClip. {t("ft_rights")}
            </span>
            <span>{t("ft_made")}</span>
          </div>
        </footer>
        </LandingOnly>
        <ChatWidget
          lang={lang}
          labels={
            lang === "en"
              ? {
                  open: "Ask ShalClip", title: "ShalClip help", sub: "AI assistant · answers any time", close: "Close",
                  hello: "Hi! Ask me anything about ShalClip: how clipping works, getting paid, views, or launching a campaign.",
                  placeholder: "Type your question…", send: "Send",
                  suggestions: ["How do I start clipping?", "When do I get paid?", "How are views checked?", "How do brands launch a campaign?"],
                }
              : {
                  open: "ShalClip ကို မေးမယ်", title: "ShalClip အကူအညီ", sub: "AI အကူ · အချိန်မရွေး ဖြေပေးတယ်", close: "ပိတ်မယ်",
                  hello: "မင်္ဂလာပါ။ ShalClip အကြောင်း ဘာမဆို မေးလို့ရပါတယ် — ကလစ်လုပ်ပုံ၊ ငွေရပုံ၊ view စစ်ပုံ၊ campaign တင်ပုံ။",
                  placeholder: "မေးခွန်း ရေးပါ…", send: "ပို့မယ်",
                  suggestions: ["ကလစ် ဘယ်လို စလုပ်ရမလဲ?", "ငွေ ဘယ်တော့ ရမလဲ?", "View တွေကို ဘယ်လို စစ်လဲ?", "Brand က campaign ဘယ်လို တင်ရလဲ?"],
                }
          }
        />
      </body>
    </html>
  );
}
