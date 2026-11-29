// Scores the fake-view experiment recordings with ShalClip's real risk rules.
// usage (from the Mac):
//   ssh root@161.97.124.27 cat /root/clipzay/data/watch.csv | node tools/report.mts
import { readFileSync } from "node:fs";
import { scoreRisk, RISK_THRESHOLD, type Snapshot } from "../lib/fraud.ts";

type Row = { at: string; video: string; views: number; likes: number; comments: number; shares: number; saves: number; followers: number | null; status: string };

const rows: Row[] = readFileSync(0, "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((l) => {
    const [at, video, views, likes, comments, shares, saves, followers, status] = l.split(",");
    return { at, video, views: +views, likes: +likes, comments: +comments, shares: +shares, saves: +saves, followers: followers ? +followers : null, status };
  });

const byVideo = new Map<string, Row[]>();
for (const r of rows) byVideo.set(r.video, [...(byVideo.get(r.video) ?? []), r]);

const fmtTime = (iso: string) => iso.slice(5, 16).replace("T", " ");
for (const [video, all] of byVideo) {
  console.log(`\n=== ${video}`);
  const ok = all.filter((r) => r.status === "ok");
  const bad = all.filter((r) => r.status !== "ok");
  if (bad.length) console.log(`  ⚠ ${bad.length} unreadable/missing readings: ${[...new Set(bad.map((b) => b.status))].join(", ")}`);
  if (!ok.length) continue;
  const snaps: Snapshot[] = [];
  let peak = 0;
  let prev: Row | null = null;
  console.log("  time (UTC)      views     +views   likes  comm  shr  save  foll   ER%   score  flags");
  for (const r of ok) {
    snaps.push({ views: Math.max(r.views, peak), likes: r.likes, at: r.at.slice(0, 19).replace("T", " ") });
    const drop = peak > 0 && r.views < peak * 0.9 ? ` 📉 dropped ${(100 - (r.views / peak) * 100).toFixed(0)}% from peak` : "";
    peak = Math.max(peak, r.views);
    const risk = scoreRisk({
      platform: "tiktok",
      views: peak,
      likes: r.likes,
      comments: r.comments,
      shares: r.shares,
      saves: r.saves,
      followers: r.followers,
      snapshots: snaps,
      capViews: 0,
    });
    const er = ((r.likes + r.comments + r.shares + r.saves) / Math.max(r.views, 1)) * 100;
    const dv = prev ? r.views - prev.views : 0;
    console.log(
      `  ${fmtTime(r.at)}  ${String(r.views).padStart(8)}  ${(dv >= 0 ? "+" : "") + dv}`.padEnd(40) +
        `${String(r.likes).padStart(6)} ${String(r.comments).padStart(5)} ${String(r.shares).padStart(4)} ${String(r.saves).padStart(5)} ${String(r.followers ?? "").padStart(5)}  ${er.toFixed(2).padStart(5)}  ${risk.score >= RISK_THRESHOLD ? "🧊" : "  "}${String(risk.score).padStart(3)}  ${risk.flags.join(",")}${drop}`,
    );
    prev = r;
  }
}
