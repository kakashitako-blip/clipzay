# ShalClip — Myanmar clipping marketplace

_Brand renamed from ClipZay to ShalClip (ရှယ်) on 2026-11-29. Internal names (repo, `clipzay.db`, systemd units, `/clipzay/` path) are unchanged._

**Live site:** https://shalclip.com (also www). Domain bought at Namecheap 2026-11-29, DNS on Cloudflare (Free), served from the
VPS by a **named** Cloudflare tunnel (`shalclip-tunnel.service`, config `/root/.cloudflared/shalclip.yml`, tunnel `shalclip`).
The old link https://kakashitako-blip.github.io/clipzay/ is now a static redirect to shalclip.com that keeps the path
(`deploy/pages-redirect-vps.sh`). The quick-tunnel forwarder (`clipzay-tunnel.service`, `clipzay-link.timer`,
`deploy/update-link*.sh`) is retired and disabled.

A middle platform between **campaign makers** (streamers, brands, musicians) and **clippers**.
Brands post a budget plus a rate per 1,000 views. Clippers cut short videos, post them on
**TikTok** (main) or YouTube Shorts, and get paid in kyat to KBZPay / WavePay / AYA / CB / bank.
Burmese-first UI with an English toggle.

## Run

```bash
npm install
npm run dev            # http://localhost:3030
curl localhost:3030/api/dev/seed   # demo data (dev only), every password = demo12345
```

Demo logins: `admin`, `kyawgaming` / `shwecola` (brands), `thura` / `mayzin` (clippers), `viewbuyer` (cheater).

## Money flow

1. Brand creates a campaign → status **Needs funding**.
2. Brand sends money to the platform's KBZPay/Wave account and submits the transaction ID (+ slip).
3. Admin approves the deposit → **10% fee** kept, 90% becomes the clipper pool → campaign goes live.
4. Clipper links + verifies a social account (code in bio), submits a clip link.
5. Brand/admin approves the clip. Views come in (auto for YouTube/TikTok, screenshot for FB/IG).
6. Earnings = `min(cap, views / 1000 × rate)` once `views ≥ min views`, paid from the pool until it runs out.
7. Earnings are **held 7 days**, then the clipper withdraws. Admin pays by KBZPay and marks it paid.
8. A campaign ends when it's out of budget, past its end date, or ended by the brand. Leftover budget shows as "refund due" for admin.

Every money movement goes through a SQLite transaction and a ledger table (`lib/db.ts`).

## Anti-fraud (fake / bought views)

Bought views cost cents per 1,000. Campaigns pay 1,000+ Ks per 1,000. So the system is built to catch fraud *before payout*:

| Layer | Where |
|---|---|
| Verified own accounts only (bio code); TikTok/IG links must contain the handle | `submitClip` |
| TikTok stats read automatically every hour from the public video page: views, likes, comments, shares, saves, followers, post date | `lib/tiktok.ts` |
| Short links (vm.tiktok.com) resolved; the poster must be the clipper's verified account | `resolveVideoUrl`, `submitClip` |
| Videos posted before the campaign was created are rejected (no recycling old viral clips) | `submitClip` |
| Deleted / privated videos are frozen for review | `markUnavailable` |
| Every view reading is snapshotted → view curve | `view_snapshots` |
| Risk score 0–100: engagement rate vs platform norm, no comments, sudden spike, one block of views, parked at cap, tiny account going viral | `lib/fraud.ts` |
| Score ≥ 60 → payout **frozen** until a human reviews | `rescore` / `creditClip` |
| Earnings held `HOLD_DAYS` (7) before withdrawable | `availableBalance` |
| No withdrawals while any clip is under review | `requestWithdrawal` |
| "Fake views" button → clip rejected, earnings clawed back to the campaign pool; admin can also ban | `markFraud` |
| One KBZPay/Wave number per account (stops fake-account farms) | `updatePayout` |
| Fallback if TikTok can't be read: TikTok Analytics screenshot (views, likes, comments, viewer locations) | view reports |

No automated check is perfect. The human review of flagged clips (brand + admin) is the final decision.

## Deploy (VPS)

The app is a persistent Node server plus a SQLite file, so it needs a disk. It won't run on Vercel or GitHub Pages.
`deploy/` has the admin-creation script and the daily backup. The live box runs `clipzay.service` (next start on 127.0.0.1:3030),
`shalclip-tunnel.service` (named cloudflared tunnel → shalclip.com), `clipzay-cron.timer` (TikTok view refresh every hour) and `clipzay-backup.timer` (daily, keeps 14).

**Off-site backups (since 2026-11-29):** the same daily job then runs `deploy/offsite-backup.sh` (systemd drop-in
`/etc/systemd/system/clipzay-backup.service.d/offsite.conf`): a consistent DB snapshot + `data/uploads` (proof
screenshots) + watch files → one AES-256 encrypted archive → Cloudflare R2 bucket `shalclip-backups` (private,
`daily/shalclip-YYYY-MM-DD.tar.gz.enc`, kept 30 days). rclone ≥ 1.76 (Ubuntu's 1.60 gets 501s from R2) with remote
`r2` in `/root/.config/rclone/rclone.conf`; the R2 token can only read/write that one bucket. The encryption passphrase
is `BACKUP_PASS` in `/root/.shalclip-backup.env` **and** in the local gitignored `ADMIN_LOGIN.txt` — without it the
archives can't be opened. Restore steps are in the header of `deploy/offsite-backup.sh` (restore tested 2026-11-29).

The app lives in `/srv/clipzay` and runs as the unprivileged `clipzay` user (since 2026-11-30): code is root-owned and
read-only to it; only `data/` and `.next/cache` are writable (systemd `ProtectSystem=strict`). The env file is root:clipzay 640
(the app sees those values in its environment anyway). A failed backup sends a Telegram alert (`deploy/alert.sh`, settings in
`/root/.clipzay-alert.env`).

Redeploy: `deploy/deploy.sh` (rsync the source excluding node_modules/.next/data/.env*, then on the VPS
`npm ci && npm run build`, fix ownership, `systemctl restart clipzay`).

## TikTok login (official Login Kit)

Clippers tap **Continue with TikTok** on *My accounts*. TikTok proves they own the account (no bio code), and with the
`video.list` scope ShalClip reads their clips' views from TikTok's official Display API (`/v2/video/query/`) instead of
the public page. Tokens are AES-256-GCM encrypted (`TOKEN_KEY`); access tokens last 2 h and are refreshed automatically,
refresh tokens rotate (180 days). Code: `lib/tiktok-auth.ts`, `lib/tiktok-session.ts`, `app/api/auth/tiktok/*`.

Setup: developers.tiktok.com → Manage apps → create app → add **Login Kit** (Web) with redirect URI
`https://shalclip.com/api/auth/tiktok/callback/` (the env uses this one since 2026-11-29; the old github.io URI is still
registered and also works, because the redirect page passes `?code&state` on) and scopes `user.info.basic, user.info.profile, user.info.stats, video.list`. Terms/Privacy URLs:
`/terms`, `/privacy`. Put `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REDIRECT_URI` in the VPS env. Sandbox mode
works right away for listed test accounts; public use needs TikTok's app review.

## Fake-view experiments

`tools/watch.mjs` records public TikTok stats every 15 min on the VPS (`clipzay-watch.timer`) for the links in
`data/watch.txt`. Score the recordings with the real rules:

```bash
ssh root@161.97.124.27 cat /srv/clipzay/data/watch.csv | node tools/report.mts
```

Stop it: `systemctl disable --now clipzay-watch.timer`.

## Env

| Var | Default | |
|---|---|---|
| `ADMIN_USERS` | `admin` in dev, none in prod | usernames that get admin — pre-create them with `deploy/create-admin.mjs` |
| `PAY_KBZPAY`, `PAY_WAVEPAY`, … | — | `"09xxxxxxxxx\|Account Name"` shown on the fund page |
| `FEE_PCT` | 10 | platform cut of deposits |
| `HOLD_DAYS` | 7 | earnings lock period |
| `RISK_THRESHOLD` | 60 | freeze payouts at this risk score |
| `MIN_DEPOSIT` / `MIN_WITHDRAW` | 50000 / 5000 | MMK |
| `YT_API_KEY` | — | free YouTube Data API key for auto view counts |
| `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` / `TIKTOK_REDIRECT_URI` | — | TikTok Login Kit app credentials |
| `TOKEN_KEY` | — | 32-byte hex key that encrypts stored TikTok tokens |
| `CONTACT_EMAIL` | — | shown on /terms and /privacy |
| `CRON_SECRET` | — | protects `GET /api/cron/refresh` (call hourly) |
| `DATA_DIR` | `./data` | SQLite DB + uploaded screenshots |

## Known limits

- TikTok data is read from the public page (no official API yet). If TikTok changes the page, clips fall back to screenshot proof until the reader is fixed. The official TikTok login API (clipper connects their account) is the long-term upgrade.
- TikTok rounds very large numbers (e.g. 20.9M) — irrelevant at normal clip sizes.
- Public data can't show *who* watched (bot vs human, country). A cheater who also buys likes/comments/saves can look normal — hence the freeze + human review + 7-day hold.
- Payments in and out are manual (admin confirms). There are no KBZPay/Wave merchant APIs wired in yet.
