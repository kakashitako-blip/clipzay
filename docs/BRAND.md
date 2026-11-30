# ShalClip brand (v1.0, Nov 2026)

Source of truth for anyone (human or AI) making ShalClip designs, videos or posts.
Visual version: `docs/brand-sheet.html` (published as the "ShalClip Brand Book" artifact).
Code tokens live in `app/globals.css`; keep both in sync.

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
| Muted | #6A7290 | captions |
| Rose | #E2335F | error / reject / ban |
| Paid green | #047857 | approved / paid |
| Amber | #D97706 | pending / review |

- Balance ≈ 60 white / 28 navy / 10 blue / 2 status.
- Signature gradient: 90°, #2F62FF → #7B5CFF. Progress bars, meters, max one shape per video. Never behind text or on the logo.
- Contrast: navy/white 17.9, blue/white 4.9 (OK 14 px+), muted/white 4.8, blue on Night 3.8 (large text only; use #8FA9FF for small text on dark).

## Type (all Google Fonts)
- **Geist** 400/600/700: UI, headlines, body.
- **Instrument Serif Italic** 400: 1–3 English highlight words per headline, coloured Shal Blue. Never body, never Burmese.
- **Noto Sans Myanmar** 400/600/700: all Burmese. Line-height ≥ 1.75. Highlight Burmese words with Shal Blue colour (bold), not italics.
- **Geist Mono** 400/500: money, views, codes. Money format `20,000 Ks` (Ks after the number; not "MMK" in UI).
- Web scale: Display 56/1.02 · H1 36 · H2 24 · body 15/1.6 · label 11 caps +12% tracking.

## Colour grade ("Shal Grade") — ShalClip's own videos/photos only
Cool navy shadows, protected warm skin, punchy blue, clean highlights. Campaign clips follow the paying brand, not this.

CapCut Adjust: Brightness +4 · Contrast +12 · Saturation +6 · Exposure 0 · Highlights −10 · Shadows +6 · Temperature −6 · Tint 0 · Sharpen +10 · Vignette 0 · Grain 0.
HSL: Blue sat +15 / light −4 · Aqua sat +8 · Orange sat −5 / light +5 · Green sat −10.
Lightroom/Premiere: shadow split-tone 225° @ 15%, highlights none, lift black point to ~6%.
Save as CapCut preset "Shal Grade". If skin looks grey/pink, pull Temperature to −3.

## Social & video (9:16, 1080×1920)
- Safe area: 65 px left, 160 px right, 250 px top, 480 px bottom (TikTok UI covers right edge + bottom quarter).
- Captions: Geist ExtraBold / Noto Sans Myanmar Bold, white box + navy text (0.3 em radius); key word/number in Shal Blue box with white text; 64–80 px, ≤2 lines, middle third.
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
- UI 200 ms `cubic-bezier(.2,.8,.2,1)`; video text 300 ms expo-out in, 150 ms out; hero ambient drift 22 s.
- Buttons scale 0.97 on press; numbers count up on first view. No bounce. Respect reduced motion.
