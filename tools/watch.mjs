// Fake-view experiment recorder (read-only: fetches public TikTok pages).
// Every run appends one stats row per watched video.
//   URLs:  $DATA_DIR/watch.txt  (one TikTok video link per line)
//   rows:  $DATA_DIR/watch.csv
// Runs every 15 min on the VPS via clipzay-watch.timer. Stop: systemctl disable --now clipzay-watch.timer
import { readFileSync, appendFileSync, existsSync } from "node:fs";

const DIR = process.env.DATA_DIR ?? "data";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const list = `${DIR}/watch.txt`;
const csv = `${DIR}/watch.csv`;
const urls = existsSync(list)
  ? readFileSync(list, "utf8")
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => /^https:\/\/(www\.)?tiktok\.com\/@[\w.\-]+\/video\/\d+/.test(s))
  : [];
if (!existsSync(csv)) appendFileSync(csv, "at,video,views,likes,comments,shares,saves,followers,status\n");

for (const raw of urls) {
  const url = raw.split("?")[0];
  const at = new Date().toISOString();
  const row = (...v) => appendFileSync(csv, [at, url, ...v].join(",") + "\n");
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "en-US" },
      signal: AbortSignal.timeout(20_000),
    });
    const m = (await r.text()).match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
    const d = m && JSON.parse(m[1]).__DEFAULT_SCOPE__?.["webapp.video-detail"];
    if (!d) row("", "", "", "", "", "", "unreadable");
    else if (d.statusCode) row("", "", "", "", "", "", `missing_${d.statusCode}`);
    else {
      const it = d.itemInfo.itemStruct;
      const st = { ...it.stats, ...it.statsV2 };
      row(st.playCount, st.diggCount, st.commentCount, st.shareCount, st.collectCount, it.authorStats?.followerCount ?? "", "ok");
    }
  } catch {
    row("", "", "", "", "", "", "error");
  }
  await new Promise((res) => setTimeout(res, 1500));
}
