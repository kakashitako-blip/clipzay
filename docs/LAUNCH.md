# Launch checklist

Before ShalClip opens to the public:

1. **Turn off demo mode.** Remove `DEMO_MODE=1` from `/root/clipzay/.env.production.local` on the VPS, then `systemctl restart clipzay`.
   - While it's on, the example campaigns and clippers show with no "Example" label, and the site is noindex.
   - Check afterwards: view the page source and confirm `<meta name="robots" content="noindex…">` is gone.
2. **Decide what happens to the examples** (`lib/campaign-sample.ts`, `lib/leaderboard-sample.ts`, `public/sample-avatars/`).
   - With demo mode off they still appear while the site is empty, but with an "Example · launch preview" label.
   - They disappear on their own once a real campaign or clipper exists.
   - To remove them completely, delete the two files and their imports (`app/page.tsx`, `app/campaigns/page.tsx`, `app/leaderboard/page.tsx`).
   - Also delete the demo dashboard: `app/demo/` (it already returns 404 once demo mode is off).
3. Domain: shalclip.com hold lifted 2026-11-30; quick tunnel and forwarder retired; github.io redirects to shalclip.com. ✅
   - Still to do: click the ICANN verification email before 12/14, and change the contact country from TH to VN.
4. Set real `PAY_KBZPAY` / `PAY_WAVEPAY` receiving numbers in the env.
5. TikTok app: production review submitted with shalclip.com URLs; switch to the production keys.
