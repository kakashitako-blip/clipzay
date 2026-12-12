import * as db from "@/lib/db";
import { hashPassword } from "@/lib/session";

// Dev-only demo data. Visit http://localhost:3030/api/dev/seed once on an empty database.
// Every demo account's password is "demo12345".
export async function GET() {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  if (db.getAuthByUsername("admin")) return Response.json({ ok: false, message: "already seeded" });

  const pw = hashPassword("demo12345");
  const mk = (username: string, displayName: string, role: db.Role) =>
    db.createUser({ username, displayName, passwordHash: pw, role });

  mk("admin", "ShalClip Admin", "admin");
  const kyaw = mk("kyawgaming", "Kyaw Gaming (MLBB streamer)", "brand");
  const shwe = mk("shwecola", "Shwe Cola", "brand");
  const music = mk("yangonbeats", "Yangon Beats", "brand");
  const clippers = [
    mk("thura", "Thura Clips", "clipper"),
    mk("mayzin", "May Zin", "clipper"),
    mk("aungedit", "Aung Edits", "clipper"),
  ];

  const camp = (brand: db.User, c: Parameters<typeof db.createCampaign>[1], fund: number) => {
    const id = db.createCampaign(brand.id, { brandLabel: brand.display_name, ...c });
    db.createDeposit(brand.id, id, fund, "kbzpay", `KBZ${id}${Date.now() % 100000}`, null);
    const dep = db.listDeposits({ campaignId: id })[0];
    db.decideDeposit(dep.id, true, "seed");
    return id;
  };

  const c1 = camp(
    kyaw,
    {
      title: "Kyaw Gaming — MLBB rank push highlights",
      category: "game",
      description:
        "Clip the funniest, most hype moments from my Mobile Legends rank push streams. Vertical 9:16, 20–60s, Burmese subtitles help a lot.",
      rules: "Tag @kyawgaming in caption\nNo reuploading full VOD sections\nNo misleading titles",
      sourceUrl: "https://www.facebook.com/kyawgaming/videos",
      platforms: ["tiktok", "youtube"],
      ratePer1k: 1500,
      maxPerClip: 150_000,
      minViews: 5_000,
      endsAt: null,
    },
    2_000_000,
  );
  const c2 = camp(
    shwe,
    {
      title: "Shwe Cola Thingyan challenge",
      category: "comedy",
      description: "Use our Thingyan ad footage and make a funny reaction / remix. Keep the bottle on screen for 3+ seconds.",
      rules: "Product visible for 3+ seconds\nNo alcohol, no politics\nAdd #ShweColaThingyan",
      sourceUrl: "https://drive.google.com/drive/folders/demo",
      platforms: ["tiktok"],
      ratePer1k: 2500,
      maxPerClip: 300_000,
      minViews: 10_000,
      endsAt: null,
    },
    5_000_000,
  );
  camp(
    music,
    {
      title: "New single 'Inya Lake' — lyric edits",
      category: "music",
      description: "Make lyric edits or dance clips using the chorus of our new single.",
      rules: "Use the official audio\nCredit the artist",
      sourceUrl: "https://www.youtube.com/@yangonbeats",
      platforms: ["tiktok", "youtube"],
      ratePer1k: 1000,
      maxPerClip: 80_000,
      minViews: 2_000,
      endsAt: null,
    },
    1_000_000,
  );

  // linked + verified accounts
  const handles = ["thura.clips", "mayzin.mm", "aung.edits"];
  clippers.forEach((u, i) => {
    db.addSocialAccount(u.id, "tiktok", handles[i], `https://www.tiktok.com/@${handles[i]}`);
    db.addSocialAccount(u.id, "youtube", handles[i], `https://www.youtube.com/@${handles[i]}`);
    for (const a of db.listSocialAccounts(u.id)) db.setSocialStatus(a.id, "verified");
  });

  const views = [184_000, 52_300, 9_800, 410_000, 27_500, 3_200];
  let vi = 0;
  clippers.forEach((u, i) => {
    const accts = db.listSocialAccounts(u.id);
    for (const [cid, a] of [
      [c1, accts[1]], // YouTube Short on the MLBB campaign
      [c2, accts[0]], // TikTok on the Shwe Cola campaign
    ] as const) {
      const url =
        a.platform === "tiktok"
          ? `https://www.tiktok.com/@${a.handle}/video/74${i}${cid}0000000${vi}`
          : `https://www.youtube.com/shorts/yt${i}${cid}demo${vi}`;
      db.submitClip(u.id, cid, a.id, url, a.platform);
      const clip = db.listClipsByClipper(u.id).find((k) => k.url === url)!;
      if (vi % 5 !== 4) {
        db.reviewClip(clip.id, { id: 0, role: "admin" }, true, "");
        const v = views[vi % views.length];
        // healthy organic engagement: ~5% likes, ~0.3% comments
        db.setVerifiedViews(clip.id, v, {
          likes: Math.round(v * 0.05),
          comments: Math.round(v * 0.003),
          shares: Math.round(v * 0.004),
          saves: Math.round(v * 0.006),
          followers: 1_000 + i * 4_000,
        });
      }
      vi++;
    }
  });

  // A bought-views clip: slow organic start, then a flat block of 90K views with almost no likes.
  const cheat = mk("viewbuyer", "Quick Cash Clips", "clipper");
  db.addSocialAccount(cheat.id, "tiktok", "quick.cash", "https://www.tiktok.com/@quick.cash");
  const ca = db.listSocialAccounts(cheat.id)[0];
  db.setSocialStatus(ca.id, "verified");
  const curl = `https://www.tiktok.com/@quick.cash/video/7499000000001`;
  db.submitClip(cheat.id, c1, ca.id, curl, "tiktok");
  const ck = db.listClipsByClipper(cheat.id)[0];
  db.reviewClip(ck.id, { id: 0, role: "admin" }, true, "");
  db.setVerifiedViews(ck.id, 1_200, { likes: 60, comments: 4 });
  db.setVerifiedViews(ck.id, 2_600, { likes: 110, comments: 6 });
  db.setVerifiedViews(ck.id, 3_400, { likes: 140, comments: 7 });
  db.setVerifiedViews(ck.id, 98_000, { likes: 180, comments: 8, shares: 2, saves: 3, followers: 41 });

  return Response.json({ ok: true, login: "admin / kyawgaming / thura … password demo12345" });
}
