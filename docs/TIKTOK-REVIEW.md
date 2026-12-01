# TikTok app review kit (Login Kit + Display API)

Goal: take the ShalClip TikTok app from **Sandbox** (only listed test accounts can log in) to **Live** (every clipper can use
"Continue with TikTok"). No company documents are needed: TikTok reviews the website, the form text and a demo video.
Prepared 2026-12-01 from TikTok's App Review Guidelines.

## 0. Before you submit (blockers)

- [ ] **Chrome "Dangerous site" warning is gone** on `https://shalclip.com/api/auth/tiktok/start`. Reviewers will see it too.
  1. https://search.google.com/search-console → Add property → **Domain** → `shalclip.com`.
  2. Copy the TXT record → Cloudflare → shalclip.com → DNS → Add record (Type TXT, Name `@`) → Verify.
  3. Left menu **Security & Manual Actions → Security issues**. If something is listed: fix note + **Request review**
     ("This is TikTok's official Login Kit OAuth flow. We never collect TikTok passwords; the URL only redirects to tiktok.com/v2/auth/authorize.").
  4. Optional: report the false positive at https://safebrowsing.google.com/safebrowsing/report_error/
- [ ] **URL properties verified** in the TikTok developer portal (App → URL properties → Domain `shalclip.com` → it gives a
  `tiktok-developers-site-verification=…` TXT value → add it in Cloudflare DNS exactly like step 2 → Verify).
- [ ] **CONTACT_EMAIL** set in the VPS env (shown on /terms and /privacy; currently empty). Use a support address, not a personal one.
- [x] DEMO_MODE off on the live site (2026-12-01) — example campaigns are labelled "Example", the demo dashboard is gone.
- [x] Terms + Privacy linked in the footer of every page (no menu needed), Privacy explains each TikTok scope.
- [x] Bio-code verification and YouTube hidden, so the only account flow is TikTok Login.
- [ ] Remove the old `kakashitako-blip.github.io/clipzay/…` redirect URI from the app (keep only the shalclip.com one).

## 1. App details (copy into the form)

| Field | Value |
|---|---|
| App name | ShalClip |
| Category | Entertainment (or "Utilities" if Entertainment is not offered for web) |
| Platform | Web |
| Website URL | https://shalclip.com |
| Terms of Service URL | https://shalclip.com/terms |
| Privacy Policy URL | https://shalclip.com/privacy |
| Redirect URI | https://shalclip.com/api/auth/tiktok/callback/ |
| Products | Login Kit, Display API (whichever product lists `video.list` in the portal) |
| Scopes | user.info.basic, user.info.profile, user.info.stats, video.list |

**Description** (short, plain, no hype):

> ShalClip is a marketplace in Myanmar where streamers, musicians and brands pay creators ("clippers") for short clips of their
> content. A brand posts a campaign with a budget and a rate per 1,000 views. Clippers post clips on their own TikTok account and
> submit the link on ShalClip. Clippers connect their TikTok account with Login Kit so we can confirm the account is theirs and read
> the view counts of the videos they submit, then pay them per 1,000 real views. ShalClip never posts, edits or deletes anything on
> TikTok.

## 2. Why each scope is needed (one box per scope)

- **user.info.basic** — Identifies the clipper's TikTok account (open ID, display name, avatar) so the account shown on ShalClip
  is the one they logged in with. Shown on the clipper's "My accounts" page.
- **user.info.profile** — Reads the TikTok username. Clip links contain the @username, and we only accept clips posted by the
  clipper's own connected account. Without it a clipper could submit someone else's video and get paid for it.
- **user.info.stats** — Reads follower and video counts. Shown to the clipper on "My accounts" and used in our fake-view check
  (a brand-new account with very few followers suddenly getting a huge view count is flagged for human review before payout).
- **video.list** — Reads view, like, comment and share counts of the clipper's own videos that they submit to a campaign. Payment
  is calculated per 1,000 views, so we need the real numbers from TikTok instead of numbers typed in by the clipper. We only query
  the video IDs the clipper submits.

## 3. Demo video (record with the Sandbox app, on shalclip.com)

Rules from TikTok: show the real website (the address bar must show `shalclip.com`, same domain as the Website URL), show every
selected scope being used, MP4/MOV, at most 5 videos of 50 MB each. If a scope is not visible in the video, remove it before
submitting.

Setup: in the developer portal → Sandbox → add your own TikTok account as a **target user**. Use a normal Chrome window
(not incognito), 1280×800 or larger, Burmese or English UI (English is easier for reviewers). Record with QuickTime
(File → New Screen Recording) or the macOS screenshot toolbar (⇧⌘5). Aim for 1.5–3 minutes, no music needed.

| # | Show | Proves |
|---|---|---|
| 1 | Open `https://shalclip.com`, scroll the home page slowly, point at Terms and Privacy in the footer. | Real website, policies visible |
| 2 | Click **Start clipping** (or Sign up → Clipper), create an account, or log in to an existing clipper account. | Who uses it |
| 3 | Go to **My accounts**, click **Continue with TikTok**. | Login Kit entry point |
| 4 | On TikTok's consent page, pause 3 s on the permission list, then **Authorize**. | All 4 scopes requested |
| 5 | Back on ShalClip: the connected card shows avatar + display name + @username + **followers · videos** and "Linked". | user.info.basic, .profile, .stats |
| 6 | Open **Campaigns**, open one, paste a link to one of **your own** TikTok videos, submit. | Clip submission |
| 7 | Open **Dashboard**: the clip shows its view count read from TikTok (say it out loud or zoom in on the number). | video.list |
| 8 | Back on **My accounts** click **Remove** on the TikTok account. | User can disconnect |

Tip: keep the cursor still while pages load and pause about one second on every result, so reviewers can read it.

## 4. After submitting

- Review usually takes a few days. Rejections come with a reason; fix only that and resubmit.
- After approval nothing changes in the code: the same `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` start working for everyone.
