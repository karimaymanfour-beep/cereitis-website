---
version: 1
name: Ceteris — video frame
description: >
  The Ceteris house look for vertical video, taken from ../STYLE-GUIDE.md (the brief for our
  video editor). Sober, premium and editorial, like the Financial Times or Bloomberg: one strong
  photo or clip at the centre, bold Anton headlines, gold highlights, a calm navy-and-cream
  palette and short, human sentences. Never flashy, never "AI-generated".
unit: the frame — 1080×1920 (9:16) primary; 1080×1350 (4:5) on request
principle: footage is the hero · text supports it · facts are fixed

colors:
  navy: "#13213A"        # backgrounds; text on cream
  cream: "#F4F1EA"       # backgrounds; text on navy
  gold: "#D9A955"        # accents on navy only: tag, key phrase, big number, highlight band
  gold-dark: "#9A6E2E"   # numbers and accents on cream
  brass: "#B8873B"       # the small square in the logo; quote rules; end-card rule
  brown-muted: "#5A5446" # section labels on cream
  grey: "#6F6F6F"        # sources and small print
  sand: "#E8DAC0"        # highlight band under key words on cream

typography:
  # Anton is always uppercase. Tinos is Times New Roman's metric twin (same widths),
  # shipped as files so every render matches; swap in licensed Times New Roman files if wanted.
  hook:         { fontFamily: "Anton", px: 118, lineHeight: 0.98, upper: true, maxLines: 2 }
  question:     { fontFamily: "Anton", px: 150, lineHeight: 0.96, upper: true, maxLines: 2 }
  big-number:   { fontFamily: "Anton", px: 232, lineHeight: 0.86, color: "{colors.gold}" }
  number-label: { fontFamily: "Anton", px: 54, lineHeight: 1.0, upper: true }
  line:         { fontFamily: "Tinos", px: 60, weight: 400, lineHeight: 1.18, maxLines: 2 }
  sentence:     { fontFamily: "Tinos", px: 52, weight: 400, lineHeight: 1.2, maxLines: 2 }
  caption:      { fontFamily: "Tinos", px: 48, weight: 400, lineHeight: 1.2, maxLines: 2 }
  tag:          { fontFamily: "Tinos", px: 30, weight: 700, tracking: "0.14em", upper: true }
  credit:       { fontFamily: "Tinos", px: 28, style: italic }
  slogan:       { fontFamily: "Tinos", px: 46, style: italic }
  cta:          { fontFamily: "Tinos", px: 40 }
  small-print:  { fontFamily: "Tinos", px: 28, color: "{colors.grey}" }
  wordmark:     "Crimson Text italic — only inside the logo files; never set it as text"

spacing:
  margin-x: "72px"            # side margins, every frame
  safe-top: "200px"           # no text above y = 200
  safe-bottom: "250px"        # no text below y = 1670; text blocks are bottom-anchored here
  chrome-row: "y 200–272"     # tag top left, logo top right
  credit-row: "y 292"         # per-shot credit, right-aligned under the logo
  feed-4x5-margins: "72px on every side"

components:
  footage:
    description: "Full-bleed photo or clip, subject centred (object-position 50% 40%). Natural colour, light grade via `npx hyperframes media-treatment`, never CSS filters. Slow push-in 1.0 → 1.035–1.05 over the shot, on the wrapper (.cx-push), never on the media."
  fade-bottom:
    description: "Navy fade where text sits: transparent → navy over ~960 px (1,220 px when the text block is taller), many eased stops so it doesn't band. Footage bleeds into navy with no hard edge. Nothing darker than needed."
  fade-top:
    description: "Light navy gradient, 62% → 0 over the top 460 px, so the tag and logo read over any picture."
  tag:
    description: "Solid gold block, navy Tinos bold caps, tracked 0.14em. Top left at x 72, y 212. Text: BREAKING NEWS or EXPLAINER."
  logo:
    file: "assets/brand/ceteris-logo-compact-reversed.svg (cream, over footage) · ceteris-logo-compact.svg (navy, on cream)"
    description: "The Seal: square with serif C, thin border, brass square bottom right, then 'Ceteris' in italic. Top right, 226 px wide, soft shadow over footage. Move it top left only if it would cover a face or a hand."
  highlight:
    description: "2–4 key words per screen. A gold band (on navy) or pale-sand band (on cream) sweeps in left to right in 0.4 s, power2.inOut; the words turn navy as it passes. Built as .cx-hl > .cx-hl-fill, animated with clip-path."
  big-number:
    description: "One per video: oversized gold Anton (e.g. '132 of 350 seats'), label beside it in cream Anton. Or a faint giant numeral behind a headline (the '5' of 'five years') at 15–25% opacity."
  captions:
    description: "Always on when there is a voice. Tinos 48 px, cream, two lines max, key words in gold, over the soft fade or on navy. One group on screen at a time."
  end-card:
    description: "Cream ground (colour flood from navy, 0.45 s). Navy compact logo centred, 'Ceteris · All else is never equal' in italic, brass rule, 'Follow us for more · DM us to write for us', then sources and photo credits in grey small print above the bottom safe line."

motion:
  principle: "Restrained. Cuts on the beat, slow push-ins, simple fades."
  text-in: "Word by word, blur 6 px → 0 and opacity 0 → 1 in 0.14 s, 70 ms apart, no slide. Big lines blur in as one (8 px → 0, 0.16–0.2 s)."
  hold: "A landed line is dead still. Hold ~0.5 s + 0.3 s a word; the last line at least 2.6 s."
  cuts: "Every 2–3 s on footage; hard cuts between beats; the end card arrives by colour flood."
  banned: "Emoji, stickers, neon, glow, 3D text, AI-looking gradients, stock 'whoosh' transitions, bounces, flashy transitions, breathing/pulsing loops, more than two lines of text on screen at once."
---

# Ceteris — video frame

Every Ceteris video should look and read like our Instagram posts. The editorial rules (voice,
facts, credits, the delivery checklist) live in [`../STYLE-GUIDE.md`](../STYLE-GUIDE.md) and
bind every video as much as the values above.

## Do

- Let the picture lead: subject centred, text in the bottom third over the navy fade.
- Put the strongest shot, the Anton headline and the tag in the first 2 seconds. It must work
  with the sound off. No names in the hook.
- Keep one key phrase in gold per headline, and 2–4 highlighted words per screen.
- Keep every word between y 200 and y 1670, with 72 px side margins.
- Credit every photo and clip on screen (top right, under the logo) and again on the end card.
- End on a rhetorical question in Anton, then the end card.

## Don't

- Put text over a face or a raised hand.
- Darken the footage more than the text needs, or desaturate, tint or vignette it.
- Show more than two lines of text at once.
- Change any number, date, name or quote from the brief, or invent a quote. Keep "provisional"
  on figures that aren't final.
- Use party colours anywhere except inside charts.

## Beats (news video, 30–60 s; explainers up to 90 s by adding "why" beats)

| Beat | Time | What's on screen |
| --- | --- | --- |
| Hook | 0–2 s (template: 2.6 s) | Strongest shot, Anton headline with one gold phrase, tag |
| What happened | 2–8 s | One sentence, key words highlighted, the one big number |
| Why it matters | 8–25 s | Two or three beats, one line each, a new shot each ("What if…?") |
| Close | last 3–5 s | Rhetorical question in Anton |
| End card | 2–3 s (template: 3.5 s, so the last line can be read) | Logo, slogan, follow / DM lines, sources and credits |
