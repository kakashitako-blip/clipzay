# ClipZay — Myanmar clipping marketplace

**Live site:** https://kakashitako-blip.github.io/clipzay/ — a permanent GitHub Pages link that forwards to the
current Cloudflare tunnel. The VPS repoints it automatically within ~2 min of a tunnel change
(`clipzay-link.timer` → `deploy/update-link-vps.sh`, using a gh-pages deploy key). Manual fallback from a Mac: `sh deploy/update-link.sh`.

A middle platform between **campaign makers** (streamers, brands, musicians) and **clippers**.
Brands post a budget plus a rate per 1,000 views. Clippers cut short videos, post them on
TikTok / Facebook / YouTube / Instagram, and get paid in kyat to KBZPay / WavePay / AYA / CB / bank.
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
| Every view reading is snapshotted → view curve | `view_snapshots` |
| Risk score 0–100: engagement rate vs platform norm, no comments, sudden spike, one block of views, parked at cap | `lib/fraud.ts` |
| Score ≥ 60 → payout **frozen** until a human reviews | `rescore` / `creditClip` |
| Earnings held `HOLD_DAYS` (7) before withdrawable | `availableBalance` |
| No withdrawals while any clip is under review | `requestWithdrawal` |
| "Fake views" button → clip rejected, earnings clawed back to the campaign pool; admin can also ban | `markFraud` |
| One KBZPay/Wave number per account (stops fake-account farms) | `updatePayout` |
| FB/IG proof = Insights screenshot with likes, comments, audience country | view reports |

No automated check is perfect. The human review of flagged clips (brand + admin) is the final decision.

## Deploy (VPS)

The app is a persistent Node server plus a SQLite file, so it needs a disk. It won't run on Vercel or GitHub Pages.
`deploy/` has the admin-creation script and the daily backup. The live box runs `clipzay.service` (next start on 127.0.0.1:3030),
`clipzay-tunnel.service` (cloudflared HTTPS), `clipzay-cron.timer` (view refresh every 2 h) and `clipzay-backup.timer` (daily, keeps 14).

Redeploy: `rsync` the source (excluding node_modules/.next/data/.env*), then `npm ci && npm run build && systemctl restart clipzay`.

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
| `CRON_SECRET` | — | protects `GET /api/cron/refresh` (call every 1–3 h) |
| `DATA_DIR` | `./data` | SQLite DB + uploaded screenshots |

## Known limits

- TikTok view counts are read from the public page and may break when TikTok changes it. Facebook and Instagram have no public view API for other people's reels, so they rely on screenshot proof plus review.
- Payments in and out are manual (admin confirms). There are no KBZPay/Wave merchant APIs wired in yet.
- There's no check on the clip's post date yet (a clipper could submit an old video), so reviewers should check it.
