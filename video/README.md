# Ceteris videos

Instagram Reels and Stories for Ceteris, built with [HyperFrames](https://hyperframes.heygen.com)
(HTML and CSS rendered to MP4, frame by frame).

| File | What it is |
| --- | --- |
| [`STYLE-GUIDE.md`](STYLE-GUIDE.md) | The house style and editorial rules. Every video follows it. |
| [`template/`](template/) | The starting point for every video: 9:16, five beats, brand fonts, logo and colours. |
| [`template/frame.md`](template/frame.md) | The style guide written as exact values (hex, px, fonts, motion) for HyperFrames. |

## Reels

| Folder | Reel | Status |
| --- | --- | --- |
| [`2026-11-30-us-gas-egypt-europe/`](2026-11-30-us-gas-egypt-europe/) | Egypt and Europe are bidding for the same US gas | Done: voice, photos and music in |
| [`2026-12-02-egypt-tourism/`](2026-12-02-egypt-tourism/) | The region's tourists fell away. Egypt's still grew. | Voice and photos in; music needed: see its `CLIPS.md` |
| [`2026-12-02-defence-stocks/`](2026-12-02-defence-stocks/) | Are defence stocks a cheat code for investors? | Test cut 5: voice, price data (Yahoo Finance), photos and one-colour logos in; photo credits and music needed: see its `CLIPS.md` |
| [`2026-12-03-suez-comeback/`](2026-12-03-suez-comeback/) | The ships are coming back to Suez. Here's why. | Test cut 3: Andrew voice take, smoother motion (one camera, dissolves), drawn chart backgrounds, three supplied photos and the lines' logos; photo credits and music needed: see its `CLIPS.md` |
| [`2026-12-05-france-2027/`](2026-12-05-france-2027/) | France 2027: the race for second place | Test cut 6: 86 s, same voice and timing as test cut 3; the critics and the parties' replies on screen; two more programme measures per candidate, approved by the client (not in the brief); a group-portrait hook, "What's at stake" in house type, every headshot toned in the house colours (six licensed photos, Wikimedia Commons), everything else drawn; music needed: see its `CLIPS.md` |
| [`2026-12-07-nvidia-huang/`](2026-12-07-nvidia-huang/) | Nvidia after Jensen Huang | Test cut 1: 40 s, ten cards of text and charts, no voiceover; the price line from Nasdaq daily closes (via Yahoo Finance) under cards 1–8, every brief figure checked against them; one licensed photo of Huang (Wikimedia Commons), toned; music needed: see its `CLIPS.md` |
| [`2026-12-10-anduril/`](2026-12-10-anduril/) | What is Anduril? | Test cut 4: 65.3 s, Travis voice (cut only in true silence, with the brief's "yes" and "Ohio and near Baltimore" kept, since the take reads through them), captions word by word; a globe under the whole reel, on smooth camera curves with motion blur, that lights the countries as the voice names them; freely licensed photos in every beat with a place or product (Wikimedia Commons, toned), the headset with gold highlights, Hobbiton and the client's Eye of Sauron GIF for the names; Oculus, Meta, Anduril, Palantir and Rheinmetall logos; odometers and column charts; Ghost Shark shot and music needed: see its `CLIPS.md` |
| [`2026-12-16-g20-egypt/`](2026-12-16-g20-egypt/) | The G20, seen from Egypt | Test cut 2: 90.4 s, Travis voice at 1.1× (cut only in true silence, no sentence dropped), captions word by word; a matte globe under all eleven beats that lights the 19 members with a soft tick, then the EU and AU, Egypt in gold; a 21-seat summit table and the 85% ring; flags on the guest list, the dam split, the declaration and the hand-off; President al-Sisi's portrait beside Egypt for his two points, each point with drawn icons; a 100-cell renewables grid; al-Sisi and Abiy Ahmed on the dam split; five talks tiles with each leader over their country's outline (official portraits, toned in brass and cream); the Nile to the dam, Bab al-Mandab to Suez, the arc to the UK. The summit photos, the declaration text and music are still needed: see its `CLIPS.md` |

## What the template looks like

A 27.5-second news video in five beats, with placeholder pictures and copy:

| Beat | Time | File |
| --- | --- | --- |
| Hook: strongest shot, Anton headline, gold tag | 0–2.6 s | `compositions/hook.html` |
| What happened: one sentence, highlights, big number | 2.6–8 s | `compositions/what.html` |
| Why it matters: three beats, one line and one shot each | 8–20 s | `compositions/why-1.html`, `why-2.html`, `why-3.html` |
| Close: rhetorical question | 20–24 s | `compositions/close.html` |
| End card: logo, slogan, follow and DM lines, sources | 24–27.5 s | `compositions/endcard.html` |
| Tag and logo over every beat | 0–24 s | `compositions/chrome.html` |

`index.html` puts the beats in order. Shared fonts and treatments (the navy fade, the gold
highlight band, the credit line) live in `assets/ceteris.css`.

## Make a new video

The quickest way is to ask Claude in this repository: *"Make a Ceteris video from this brief"*,
attaching the brief and the photos or clips. Claude reads the style guide and starts from the
template. To do it by hand:

1. **Copy the template** to a new folder named after the date and story, and leave
   `template/` itself unchanged:

   ```bash
   cp -r video/template video/2026-12-01-story-name
   ```

2. **Add the pictures.** Put photos and clips in `assets/footage/` and point each beat's
   `<img src="...">` at them. For a clip, swap the `<img>` for
   `<video ... muted playsinline>` with the same `id`, `class` and `data-` attributes. Frame
   the subject in the centre, and fill in the `Photo: [credit]` line on every beat.
3. **Write the copy** in each beat's file, replacing the placeholder text. Keep every number,
   date, name and quote exactly as the brief gives it. To highlight words, copy an existing
   `cx-hl` span and put the same words in both inner spans.
4. **Set the tag** in `compositions/chrome.html`: `Breaking news` or `Explainer`.
5. **Change the length if needed.** Change a beat's `data-start` and `data-duration` in
   `index.html`, move the later beats along, and set the total on `#root`. To add a "why"
   beat, copy `why-3.html` to `why-4.html` and rename `why3` to `why4` inside it.
6. **Check, look, render.** Run these from inside the video's folder:

   ```bash
   npm run check
   ```

   ```bash
   npx hyperframes snapshot --at 0,5,10,22
   ```

   ```bash
   npx hyperframes render --quality delivery -o renders/story-name-9x16.mp4
   ```

   `npm run dev` opens the preview in a browser, where you can edit text and timing directly.

7. Go through the **"Before you deliver" checklist** in the style guide.

### Warnings you can expect from `npm run check`

- **`outside_safe_zone`**: HyperFrames uses Meta's ad safe zone, which keeps the bottom 35%
  of the frame clear. The style guide uses 250 px at the bottom and 200 px at the top, so the
  text block sits lower than HyperFrames would like.
- **`contrast_aa_failure` on a highlighted word**: the check measures the cream copy of the
  word hidden under the gold band. What viewers see is navy on gold, which reads fine.
- **`film_silent`**: the template has no sound. Add the voiceover and a quiet music bed as
  `<audio id="voice" ...>` and `<audio id="music" data-volume="0.2" ...>` in `index.html`.

## Fonts

- **Anton** (headlines) and **Tinos** ship in `template/assets/fonts/`, both under open
  licences. Tinos has the same letter widths as Times New Roman, and because the files are in
  the project every computer renders the video the same way. Neither font covers Arabic script.
- The "Ceteris" wordmark is already drawn inside the logo files, so Crimson Text isn't needed.
