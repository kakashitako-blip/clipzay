# MOTION.md — ShalClip

Read this in full before designing, generating or animating anything for ShalClip.
Built from four frames of the live site in `examples/` (home.png, campaigns.png, leaderboard.png, help.png) plus the values the site's code actually uses. Colours in `brand.md` win over anything sampled from a frame. Where the frames can't tell, it says **ASK ME**.

Feeling: **premium**. Calm confidence, expensive restraint. Never a scam ad.

## The three looks (pick by job, never mix inside one shot)

| Look | Seen in | Use it for |
|---|---|---|
| **A · Night stage** | home.png hero | Video openers, ads, hero sections, end cards |
| **B · Daylight ledger** | campaigns.png, help.png | Product UI, explainers, numbers, how-it-works |
| **C · Podium glass** | leaderboard.png | Celebrations: payouts, ranks, milestones |

- **A:** Night ground, a blurred collage of creator covers behind a top-down orange glow, white type, one highlight word in the light orange gradient, orange gradient pill CTA.
- **B:** White ground, hairline cards, big mono numbers in Shal Orange, an amber→flame progress bar.
- **C:** Night ground, translucent cards tinted gold, silver or bronze, a Shal Orange avatar disc, white mono money.

## 1. Colours

| Hex | Name | Job |
|---|---|---|
| #C94208 | Shal Orange | The one accent as text or a solid fill: links, key numbers, avatar discs, selected states, "Shal" in the wordmark (4.9:1 on White, 4.5:1 on Mist) |
| #F5680F → #D4370A | Brand gradient | Fills only: the CTA pill, the logo mark (#FFA21F → #E23D0B), the app icon. `linear-gradient(135deg in oklch, …)`. White text on it |
| #0D1630 | Ink Navy | All text on light, primary buttons, caption text |
| #0B1226 | Night | Ground of looks A and C, end cards |
| #FFFFFF | White | Ground of look B; type and CTAs on looks A and C |
| #FFA463 | Light Orange | Shal Orange on dark grounds (small accents, "Shal" in the reversed wordmark). 9.5:1 on Night |
| #FFA21F · #EF4A0D | Amber · Flame | Only as the two ends of the progress gradient |
| #F3F5FA | Mist | Panels, chips, inputs, the dot-meter track |
| #E4E7EF | Line | 1 px hairlines on cards and tables |
| #626A88 | Muted | Captions, labels (4.9:1 on Mist, 5.3:1 on White) |
| #C92A52 | Rose | Reject / error only (4.9:1 on Mist; was #E2335F until 2026-12-01) |
| #047857 | Green | Done: approved, verified, paid, active, linked. Status only |
| #2563EB | Pending Blue | Waiting: pending, under review, appeal open, proof requested (5.2:1 White). Status only. Added 2026-12-03 so pending never reads as the orange brand |
| #A16207 | Caution | Warnings only: risk, missing tags, refund due, sample badges (4.9:1 White; was #B45309 Amber until 2026-12-03) |
| #25F4EE · #FF4D3D | TikTok cyan · YouTube red | 6 px platform dots only |
| #FCD34D · #E2E8F0 · #FB923C | Gold · Silver · Bronze | Look C card tints at 20–25% → 5% white, ring at 40–50% |

- **Hero glow:** `radial-gradient(70% 55% at 50% 0%, rgba(47,98,255,.45), transparent 70%)` over a Night fade (35% → 55% → 95%).
- **Status colours never use the brand orange (2026-12-03):** done = Green, waiting = Pending Blue, problem = Rose, caution = Caution yellow. Orange means "look here / tap this", not a state.
- **Brand colour changed 2026-12-03 (owner's call):** Shal Orange #2F62FF → Shal Orange + an amber→red-orange gradient. Navy neutrals stay: orange on navy is the pair.
- **Dark mode is the DEFAULT (owner's call, 2026-12-03).** Every visitor gets dark on the first visit, whatever the device setting. The sun/moon switch (header on desktop, menu sheet on phones) saves a `theme=light` cookie; the server writes `<html data-theme>` from it, so there is no flash. Design and check every new screen dark first, then light. Same navy family, lifted orange:

  | Hex | Name | Use in dark mode |
  |---|---|---|
  | #0A0F1E | Page | Ground |
  | #111829 | Panel | Cards, inputs, menus |
  | #192136 | Mist (dark) | Chips, tracks, soft panels |
  | #243049 | Line | Hairlines |
  | #E8ECF6 | Ink (light) | Text; also the fill of secondary buttons (with Page-colour text) |
  | #8F98B5 | Muted | Captions (5.6:1 on Mist dark) |
  | #FF8A3D | Shal Orange (lifted) | Links, key numbers, selected states (6.8:1 on Mist dark) |
  | #05080F | Night | Hero and dark sections, now a shade below Page |
  | #34D399 · #8FB3FF · #FACC15 · #FB7185 | Green · Pending Blue · Caution · Rose | Status text |

  Discs and badges with white text use the brand gradient (`bg-grad`), never the lifted orange. White-only things (the white pill button, QR codes, print) stay white in both themes, with Ink Navy text hard-set. Printing is always light.
- **Progress gradient:** `linear-gradient(90deg in oklch, #FFA21F, #EF4A0D)`. Always interpolate in OKLCH, never raw sRGB.
- **Highlight-word gradient:** on light `#E0560C → #BF300A` (both ends ≥ 4.3:1 on White); on Night `#FFC27A → #FF7D3A`. Clipped to the text (`background-clip: text`) with 0.12 em vertical padding so Burmese marks are not cut.
- **Contrast audit (2026-12-01):** every text colour is ≥ 4.5:1 on its ground. Links are Shal Orange (Light Orange on dark), never the light end of a gradient. On dark grounds, status text uses lifted tints (green #6EE7B7, amber #FDE68A). Rank badge text on light uses darker shades of the medal tints (#9A6B00 · #4B5570 · #A4480F). On Night, white text is at least 50% opacity.
- **OKLCH audit (2026-11-30):** every neutral sits in hue 267–273, the old Shal Orange was 265. Keep any new neutral inside that band with chroma ≤ 0.05.

## 2. Fonts and sizes
- **Z06-Walone** (ZinBo) is the main font, decided 2026-12-04: Regular 400 for body, Bold 700 for headlines and UI, for both Burmese and English. Only those two weights exist, so 500 renders as 400 and 600 as 700. Geist and Noto Sans Myanmar stay as fallbacks for glyphs Walone lacks (dashes, arrows, the kyat sign). **Geist Mono** for money, views and counts.
- **Highlight words (English and Burmese, decided 2026-12-01):** the headline font in bold, the orange highlight gradient on light grounds, the light orange gradient on dark. No serif, no italics. The logo matches: "Shal" in Shal Orange and "Clip" in Ink Navy on light grounds; Light Blue and white on dark; both Geist 600.
- **Web sizes:**
  - Hero 42 px (phone) → 72 px (desktop), line-height 1.05, tracking −2%.
  - Section title 30 → 48 px.
  - Body 15 px / 1.6 (Burmese 1.75).
  - Eyebrow label 13 px, weight 500, Muted, plain text (no pill, no caps). The grey 10 px caps pill was retired on 2026-12-03 (owner: "looks vibe coded"), with the Navbar Gallery reference.
- **Restraint rules for the website (decided 2026-12-03):**
  - One highlight word per page, in the hero only. Section titles are plain Ink Navy (white on Night).
  - No decorative chips above headlines. Section headers follow one pattern: title, optional muted line, a muted "see all →" link on the right.
  - Header: one 64 px row. Plain-text links (active = full colour, no pill), a quiet segmented language switch (white chip on a soft track, never an orange fill), controls 36 px tall, one CTA pill. On phones, a menu button opens a full-screen white sheet.
  - Arrows (→) only on text links, never inside filled buttons.
  - Every app page opens with an h1 at 30 px, Geist 600, tracking −2%. No weight above 700 anywhere (no font-black).
  - Step numbers and icon tiles are neutral: Mist disc, Ink Navy number or icon. Shal Orange stays for the one CTA, links, key money numbers and selected states.
- **Video text sizes (1080×1920), decided 2026-11-30:**
  - Headline 110 px, Geist Bold or Noto Sans Myanmar Bold.
  - Captions 72 px, at most 2 lines, inside the safe area.

## 3. Timing (in, hold, out)

**From the code:**

| What | Value |
|---|---|
| Carousel card move | 500 ms `cubic-bezier(.2,.8,.2,1)` |
| Hovers and colour changes | 150 ms |
| Button press | scale 0.97 for 80 ms |
| Hero background drift | 22 s ease-in-out loop |

**color-motion defaults (use until told otherwise):**
- Enters ease-out `cubic-bezier(.16,1,.3,1)`.
- State changes 150–300 ms. Full-screen colour washes 400–800 ms.
- Ambient drift 8–20 s. The 22 s hero sits just above that range, which is fine for "barely noticeable".

**Captions, decided 2026-11-30 ("calm"):**
- Each phrase appears as one block: fade-up 300 ms `cubic-bezier(.16,1,.3,1)`, rising 12 px.
- Hold at least 1.2 s, exit as a 150 ms fade.
- No word-by-word karaoke highlighting. The one key word or number may sit in a Shal Orange box.

**Cut rhythm:** not set. Default to cutting on phrase ends, with shots no shorter than 1.5 s, and ask if a piece needs faster.

## 4. How things move
- **Frame rate:** 30 fps for all promos and social video (decided 2026-11-30).
- Movement is smooth and slow-settling: cards slide and tilt into a fanned stack (look A/B carousel), never bounce or overshoot.
- **Depth comes from:**
  - soft shadows (`0 18px 50px -18px rgba(13,22,48,.55)`)
  - phone-shaped cards (radius 26 px, 9:16) leaning a few degrees
  - blur behind, sharp in front
- **Handmade feel:** none in the frames. It is precise digital, not hand-drawn.

## 5. Texture and finish
- Flat, clean surfaces.
- **Grain, decided 2026-11-30:** 4% fine noise on dark grounds only (looks A and C, end cards). It stops gradient banding.
  - Never on white or Mist grounds, never on text plates (video/motion work).
  - **Website, changed 2026-12-08 (owner):** one fixed film-grain layer over the whole site, like the reference site: 13% on dark, 7% on light (measured: pixel noise ≈ ±5 on dark grounds).
- Glass only in look C (translucent tint + hairline ring). Everything else is opaque.
- **Corners:**
  - pills 999 px
  - cards 22 px
  - clip cards 26 px
  - inputs 13 px
- **Video grade (Shal Grade):** for ShalClip's own footage only.
  - Order: exposure/white balance → contrast → saturation → split-tone → unify.
  - Cool navy shadows (225° at ≤ 15%), skin protected, a faint warm lift in highlights (40° at ≤ 5%).
  - Export H.264 tagged Rec.709 and judge it in Chrome, not QuickTime.

## 6. Five things ShalClip motion must never do
1. **Look like a scam ad.**
   - No piles of cash or coins.
   - No flashing red/yellow.
   - No "earn lakhs from home" income claims.
   - No fake countdown timers.
2. **Look like a CapCut template.**
   - No neon, glitch, RGB split, shake or lens-flare packs.
   - No more than one effect per shot.
3. **Slant Burmese.** No fake italics or a serif on Myanmar text, and no Burmese squeezed below 1.6 line-height.
4. **Bend the brand colours.**
   - No rainbow gradients.
   - No gradient or glow on the logo.
   - No second loud accent next to Shal Orange.
5. **Put real creators' faces in our own ads without permission.** The covers in home.png are demo placeholders only.

## 7. One example done right: 12 s promo "Clip it. Get paid."

1. **0.0–2.5 s (look A).** Night ground, the blurred cover collage drifting slowly, the orange glow breathing at the top. "ကလစ်လုပ်" sets in white Noto Sans Myanmar Bold, then the English word **moments** fades up in the light orange gradient below it. Ease-out, about 300 ms each.
2. **2.5–6.0 s (look B).** A wipe to white. A campaign card slides up 24 px and settles. **1,000 Ks / 1K views** counts up in Geist Mono Shal Orange. The progress bar fills amber→flame over 1.2 s.
3. **6.0–9.0 s (look C).** Back to Night. Three podium cards rise in the order 2, 1, 3, staggered 80 ms. The gold card sits highest, and the white mono money counts to 326,250 Ks.
4. **9.0–12.0 s (end card).** Night ground, the lockup centred, "shalclip.com" in Geist Mono at 70% white. The orange gradient pill CTA "Clip စလုပ်မယ်" fades in. Hold for 1.5 s, no music sting.
