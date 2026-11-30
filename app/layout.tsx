import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Noto_Sans_Myanmar } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { getT, type Key } from "@/lib/i18n";
import { balance, listSocialAccounts } from "@/lib/db";
import { DEMO_MODE, mmk } from "@/lib/config";
import { setLangAction, signOutAction } from "./actions";
import { AccountMenu, HeaderFrame, LangToggle } from "./components/client";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const myanmar = Noto_Sans_Myanmar({ variable: "--font-myanmar", subsets: ["myanmar"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "ShalClip — Myanmar clipping marketplace",
  description: "Streamers and brands pay Myanmar clippers per 1,000 views on TikTok and YouTube Shorts.",
  // absolute URLs for the share image; behind the tunnel the request host is localhost
  metadataBase: new URL(process.env.SITE_URL ?? "https://shalclip.com"),
  openGraph: { siteName: "ShalClip", type: "website" },
  // pre-launch demo data must never be indexed
  ...(DEMO_MODE ? { robots: { index: false, follow: false } } : {}),
};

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
  const nav: [string, string][] = [["/campaigns", t("campaigns")], ["/leaderboard", t("lb_title")], ["/help", t("help")]];
  if (user) nav.push(["/dashboard", t("dashboard")]);
  if (user?.role === "clipper") nav.push(["/dashboard/wallet", t("wallet")]);
  if (user?.role === "admin") nav.push(["/admin", t("admin")]);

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
            <nav className="mx-auto hidden gap-1 text-[13px] lg:flex">
              {nav.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="whitespace-nowrap rounded-full px-3 py-1.5 text-[var(--hdr-muted)] transition hover:bg-[var(--hdr-hover)] hover:text-[var(--hdr-fg)]"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <LangToggle lang={lang} onSet={setLangAction} />
              {user ? (
                <>
                  {user.role === "clipper" && (
                    <Link
                      href="/dashboard/wallet"
                      className="hidden whitespace-nowrap rounded-full border border-[var(--hdr-line)] px-3 py-1 font-mono text-xs xl:inline-flex"
                    >
                      {mmk(balance(user.id))}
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
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 text-[13px] lg:hidden">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="whitespace-nowrap rounded-full px-3 py-1 text-[var(--hdr-muted)]">
                {label}
              </Link>
            ))}
          </nav>
        </HeaderFrame>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line px-4 py-8 text-center text-xs text-muted">
          <div className="mb-2">
            <Logo />
          </div>
          {t("footer")}
          <div className="mt-3 flex justify-center gap-4">
            <Link href="/help" className="hover:text-fg">
              {t("help")}
            </Link>
            <Link href="/terms" className="hover:text-fg">
              {t("terms")}
            </Link>
            <Link href="/privacy" className="hover:text-fg">
              {t("privacy")}
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
