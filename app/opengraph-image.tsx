import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Link-preview card (Facebook, Telegram, Viber, X) in look A "Night stage" from MOTION.md.
// English only: the OG renderer can't shape Myanmar script correctly, so Burmese would come out broken.
export const alt = "ShalClip — Clip Myanmar's biggest moments. Get paid for every view.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const [geist600, geist800, serif, mono] = await Promise.all([
    font("Geist_wght_600.ttf"),
    font("Geist_wght_800.ttf"),
    font("Instrument-Serif_ital_1.ttf"),
    font("Geist-Mono_wght_500.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          color: "#fff",
          fontFamily: "Geist",
          background:
            "radial-gradient(70% 70% at 50% 0%, rgba(47,98,255,.55), rgba(47,98,255,0) 70%), radial-gradient(40% 50% at 8% 100%, rgba(123,92,255,.25), rgba(123,92,255,0) 70%), #0b1226",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 28 28">
            <rect x="2" y="2" width="24" height="24" rx="8" fill="#2f62ff" />
            <path d="M11 8.5v11l9-5.5z" fill="#fff" />
          </svg>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 38, fontWeight: 600, letterSpacing: -0.8 }}>
            <span style={{ fontFamily: "Instrument Serif", fontStyle: "italic", fontWeight: 400, fontSize: 44 }}>Shal</span>
            <span>Clip</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 84, fontWeight: 800, letterSpacing: -3, lineHeight: 1.04 }}>
            <span>Clip Myanmar&apos;s&nbsp;</span>
            <span style={{ fontFamily: "Instrument Serif", fontStyle: "italic", fontWeight: 400, color: "#8fa9ff", letterSpacing: -1 }}>
              biggest moments.
            </span>
          </div>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, letterSpacing: -3, lineHeight: 1.04 }}>Get paid for every view.</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {["TikTok", "YouTube Shorts", "KBZPay · Wave"].map((x) => (
              <div
                key={x}
                style={{ display: "flex", border: "1px solid rgba(255,255,255,.25)", borderRadius: 999, padding: "8px 18px", fontSize: 22, color: "rgba(255,255,255,.85)" }}
              >
                {x}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontFamily: "Geist Mono", fontSize: 26, color: "rgba(255,255,255,.7)" }}>shalclip.com</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: geist600, weight: 600, style: "normal" },
        { name: "Geist", data: geist800, weight: 800, style: "normal" },
        { name: "Instrument Serif", data: serif, weight: 400, style: "italic" },
        { name: "Geist Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
