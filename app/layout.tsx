import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Myanmar } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n";
import { balance } from "@/lib/db";
import { mmk } from "@/lib/config";
import { setLangAction, signOutAction } from "./actions";
import { LangToggle } from "./components/client";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const myanmar = Noto_Sans_Myanmar({ variable: "--font-myanmar", subsets: ["myanmar"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "ClipZay — Myanmar clipping marketplace",
  description: "Streamers and brands pay Myanmar clippers per 1,000 views on TikTok, Facebook and YouTube.",
};

function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-black tracking-tight">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
        <rect x="2" y="2" width="24" height="24" rx="7" fill="var(--lime)" />
        <path d="M11 8.5v11l9-5.5z" fill="var(--ink)" />
      </svg>
      Clip<span className="text-lime">Zay</span>
    </span>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const { lang, t } = await getT();
  const nav: [string, string][] = [["/campaigns", t("campaigns")]];
  if (user) nav.push(["/dashboard", t("dashboard")]);
  if (user?.role === "clipper") nav.push(["/dashboard/wallet", t("wallet")]);
  if (user?.role === "admin") nav.push(["/admin", t("admin")]);

  return (
    <html lang={lang} className={`${geist.variable} ${geistMono.variable} ${myanmar.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line bg-ink/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
            <Link href="/">
              <Logo />
            </Link>
            <nav className="hidden gap-1 text-sm sm:flex">
              {nav.map(([href, label]) => (
                <Link key={href} href={href} className="rounded-md px-3 py-1.5 text-muted hover:bg-panel hover:text-fg">
                  {label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <LangToggle lang={lang} onSet={setLangAction} />
              {user ? (
                <>
                  {user.role === "clipper" && (
                    <Link href="/dashboard/wallet" className="pill border-lime/40 bg-lime/10 font-mono text-lime">
                      {mmk(balance(user.id))}
                    </Link>
                  )}
                  <form action={signOutAction}>
                    <button className="btn btn-ghost px-3 py-1.5 text-xs">{t("logout")}</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn btn-ghost px-3 py-1.5 text-xs">
                    {t("login")}
                  </Link>
                  <Link href="/signup" className="btn btn-primary px-3 py-1.5 text-xs">
                    {t("signup")}
                  </Link>
                </>
              )}
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-line px-3 py-1.5 text-sm sm:hidden">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="rounded-md px-3 py-1 text-muted">
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line px-4 py-6 text-center text-xs text-muted">{t("footer")}</footer>
      </body>
    </html>
  );
}
