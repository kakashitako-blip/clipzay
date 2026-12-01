# Launch checklist

Before ShalClip opens to the public:

1. **Turn off demo mode.** Remove `DEMO_MODE=1` from `/srv/clipzay/.env.production.local` on the VPS, then `systemctl restart clipzay`.
   - While it's on, the example campaigns and clippers show with no "Example" label, and the site is noindex.
   - Check afterwards: view the page source and confirm `<meta name="robots" content="noindex…">` is gone.
2. **Decide what happens to the examples** (`lib/campaign-sample.ts`, `lib/leaderboard-sample.ts`, `public/sample-avatars/`).
   - With demo mode off they still appear while the site is empty, but with an "Example · launch preview" label.
   - They disappear on their own once a real campaign or clipper exists.
   - To remove them completely, delete the two files and their imports (`app/page.tsx`, `app/campaigns/page.tsx`, `app/leaderboard/page.tsx`).
   - Also delete the demo dashboard: `app/demo/` (it already returns 404 once demo mode is off).
3. Domain: shalclip.com hold lifted 2026-11-30; quick tunnel and forwarder retired; github.io redirects to shalclip.com. ✅
   - ICANN verification email clicked (2026-12-01). ✅ Check the Namecheap contact country is VN, not TH.
4. **Payments — on hold (2026-12-01):** the team is still designing the payment system (MMQR vs manual KBZPay/Wave).
   Until then no `PAY_*` numbers are set, so brands can't fund campaigns. Decide the flow first, then wire it in.
5. **Google Safe Browsing:** "Deceptive pages" flag, review requested 2026-12-01 (see docs/TIKTOK-REVIEW.md §0). Must clear first.
6. **TikTok app:** review kit in docs/TIKTOK-REVIEW.md. After approval, put the **production** client key/secret in the env.
7. **First real campaign(s):** line up 1–3 streamers/brands before opening to clippers.
8. Optional: move the app to a Singapore VPS for Myanmar latency; Facebook page + ShalClip TikTok account.
