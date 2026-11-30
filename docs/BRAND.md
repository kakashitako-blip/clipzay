# ShalClip brand (v1.1, Nov 2026)

Long-form brand guide. The files AI skills read first are `/brand.md` (intake answers) and `/MOTION.md` (look, timing and nevers, built from `examples/`); `/CLAUDE.md` tells every session to read MOTION.md before designing. If anything here disagrees with those, they win.
Visual version: `docs/brand-sheet.html` (published as the "ShalClip Brand Book" artifact).
Code tokens live in `app/globals.css`; keep all of them in sync.

Feeling: **premium**. Rule above all: **never look like a scam ad**. Three looks by job: A Night stage (ads, heroes, end cards), B Daylight ledger (UI, explainers, numbers), C Podium glass (payouts, ranks, milestones).

## Core
- Name: **ShalClip**. ရှယ် = Burmese slang for "awesome". Wordmark is always Latin; write ရှယ်ကလစ် only in body text.
- What: Myanmar clipping marketplace. Brands/streamers fund campaigns, clippers post clips on TikTok / YouTube Shorts and earn kyat per 1,000 real views.
- Promise: every view checked, every kyat traceable (TikTok-read views, 7-day hold, human final call, appeals).
- Personality: hype but honest · exact · local first · fair referee.
- Audiences: clippers (18–30, phone + CapCut, want fast visible income); brands (want proof of real views).

## Logo
- Mark: Shal Blue rounded square (24u, radius 8 = ⅓ side) + white play triangle (11u tall, 9u wide, nudged right). SVG in `app/layout.tsx`.
- Wordmark: "Shal" Instrument Serif italic + "Clip" Geist Semibold.
- Variants: blue mark on white/Mist (primary); blue mark on Night/Navy; inverted (white square, blue triangle) on Shal Blue; one-colour navy.
- Clear space ¼ of mark width. Min size: mark 20 px / 8 mm, lockup 96 px wide.
- Don't: stretch, recolour, gradient/glow, change corners, place on busy photos without a plate.

## Colour
| Token | Hex | Use |
|---|---|---|
| Shal Blue | #2F62FF | accent, links, logo, ONE key CTA per screen |
| Ink Navy | #0D1630 | text, primary buttons |
| Night | #0B1226 | dark bands, end cards |
| White | #FFFFFF | page (≈60% of any layout) |
| Violet | #7B5CFF | gradient partner only |
| Mist | #F3F5FA | panels, inputs |
| Line | #E4E7EF | borders |
| Muted | #626A88 | captions (darkened 2026-11-30: old #6A7290 was 4.35:1 on Mist) |
| Light Blue | #8FA9FF | Shal Blue on dark grounds (8.2:1 on Night) |
| Rose | #E2335F | error / reject / ban |
| Paid green | #047857 | approved / paid |
| Amber | #D97706 | pending / review |

- Balance ≈ 60 white / 28 navy / 10 blue / 2 status.
- Signature gradient: `linear-gradient(90deg in oklch, #2F62FF, #7B5CFF)` (always OKLCH interpolation). Progress bars, meters, max one shape per video. Never behind text or on the logo.
- OKLCH: Shal Blue .564 .239 265; every neutral sits at hue 267–273 with chroma < .06. Keep new greys in that band.
- Contrast: navy/white 17.9, blue/white 4.9 (OK 14 px+), muted/white 5.3, muted/Mist 4.9, blue on Night 3.8 (large text only; use #8FA9FF for small text on dark).

## Type (all Google Fonts)
- **Geist** 400/600/700: UI, headlines, body.
- **Instrument Serif Italic** 400: 1–3 English highlight words per headline, coloured Shal Blue. Never body, never Burmese.
- **Noto Sans Myanmar** 400/600/700: all Burmese. Line-height ≥ 1.75. Highlight Burmese words with Shal Blue colour (bold), not italics. In code use `<Em>` from `app/components/ui.tsx`; it picks the right treatment by script.
- **Geist Mono** 400/500: money, views, codes. Money format `20,000 Ks` (Ks after the number; not "MMK" in UI).
- Web scale: Display 56/1.02 · H1 36 · H2 24 · body 15/1.6 · label 11 caps +12% tracking.

## Colour grade ("Shal Grade") — ShalClip's own videos/photos only
Cool navy shadows, protected warm skin, punchy blue, clean highlights. Campaign clips follow the paying brand, not this.

In grading order (color-motion: changing the order changes the result):
1. Exposure/WB: Exposure 0 · Brightness +4 · Temperature −6 · Tint 0
2. Contrast: Contrast +12 · Highlights −10 · Shadows +6 · black point lifted to ~6%
3. Saturation: Saturation +6 · HSL Blue +15 sat / −4 light · Aqua +8 · Orange −5 sat / +5 light · Green −10
4. Split-tone (each ≤ 15%): shadows 225° @ 12% · highlights 40° @ 5%
5. Unify: Vignette +5 · Sharpen +10 · Grain 0
Save as CapCut preset "Shal Grade". If skin looks grey/pink, pull Temperature to −3.
Export H.264 1080×1920 tagged Rec.709; judge in Chrome or on the phone, never QuickTime.

## Social & video (9:16, 1080×1920)
- Safe area: 65 px left, 160 px right, 250 px top, 480 px bottom (TikTok UI covers right edge + bottom quarter).
- Captions: Geist ExtraBold / Noto Sans Myanmar Bold, white box + navy text (0.3 em radius); key word/number in Shal Blue box with white text; 72 px (headlines 110 px), ≤2 lines, middle third.
- Watermark: white mark + "ShalClip", top-left in safe area, 70% opacity.
- End card 1.5 s: Night ground, centred lockup, URL in Geist Mono.
- Post/cover: Mist ground, navy headline with one serif-italic blue word, rate in a navy pill.
- Profile picture: mark alone on Shal Blue.

## UI
- Buttons & pills: fully round (999 px). Navy = default primary; Blue = the single most important action; danger = outlined rose.
- Cards: 22 px radius (1.4rem), 1 px Line border, no shadow. Inputs: 13 px radius on Mist.
- 4 px spacing unit (gaps 12/16/24), 1152 px max width. Icons: emoji, one per label, never in headlines.

## Voice
Burmese first, spoken style, short sentences, exact numbers, say why + what next when saying no. No hype or income promises.
- Use: ကလစ်, view, campaign, Ks, ငွေထုတ်, hold, appeal, KBZPay · Wave.
- Avoid: passive income, အလကား ပိုက်ဆံ, guaranteed, MMK in UI, ငွေ အမြန်, formal government Burmese (…အား …ပါသည်), system error words.

## Motion
- From the site: card moves 500 ms `cubic-bezier(.2,.8,.2,1)`, hovers 150 ms, press scale 0.97 / 80 ms, hero drift 22 s.
- color-motion defaults: enters ease-out `cubic-bezier(.16,1,.3,1)`, state changes 150–300 ms, colour washes 400–800 ms.
- No bounce or overshoot. Respect reduced motion.
- Video (decided 2026-11-30):
  - 30 fps.
  - Calm captions: one phrase per block, 300 ms fade-up, hold ≥1.2 s, 150 ms out, no word-by-word.
  - Headline 110 px, captions 72 px on 1080×1920.
  - 4% grain on dark grounds only.
