# Clip list: "The G20, seen from Egypt"

Test cut 2: 90.4 s, 1080 × 1920, 30 fps. The voice is the brief's ElevenLabs script, read by
Travis (eleven v4). Captions are burned in, word by word, in the lower third. **There is no music
yet, and none of the summit photos is in yet** (see "Still needed"). The leaders are in, from
their official portraits; the summit itself is drawn for now, with a slot ready for each photo.

## What changed in test cut 2

The voice, the text and the timing are exactly as in test cut 1. Only the pictures changed.

- **The seats.** A summit table: 21 seats come up around it, clockwise, while "21" counts up in
  its centre. The ~85% ring is unchanged.
- **The guests.** Flags: Egypt's before "Egypt: invited", Kenya's and Nigeria's as their names
  type in. South Africa's flag goes grey on "wasn't", as the country does on the globe.
- **President al-Sisi.** His official portrait, cut out and toned in the house brass and cream,
  stands on the right from "What did Cairo come to say?" to the end of his two points. The globe
  holds Egypt on the left.
- **Egypt's points get icons.** A percentage sign by "1" and a lightning bolt by "2". Under
  "The cost of money": a percentage for borrowing costs, a stack of coins for debt, a brick wall
  for protectionism. Under "Supply must be": a padlock (secure), a leaf (sustainable), a price
  tag (affordable). Each one draws itself, line by line, as the voice names it. They are cream
  line drawings with one gold detail.
- **The renewables targets.** A grid of 100 cells, one per percentage point, replaces the two
  bars: 45 fill in gold on "45%" (2028), five more on "2030". It fills from the bottom row up.
- **The dam.** Flags by "Cairo" and "Addis Ababa", and each side's leader at the foot of its
  column: President al-Sisi and Prime Minister Abiy Ahmed, the same cut-out at the same size.
  Each is slate while the other side is read and turns brass while their own side is read.
- **The bilateral talks.** Five bigger tiles. Each has the country's outline behind its
  leader's portrait, toned in brass and cream, with the flag, the country and the leader's name:
  Emmanuel Macron, Narendra Modi, Sanae Takaichi, Recep Tayyip Erdoğan, Andy Burnham. They stay
  up, dimmed a little, under "Dinner: Mar-a-Lago".
- **The declaration card.** Egypt's and Brazil's flags on their rows, at the same size and in
  full colour.
- **Next.** The UK flag above "Next: United Kingdom, 2027".

The portraits are made by `tools/prepare-leaders.py`. It cuts each person out with MODNet (a
matting model), lines up every face on the same eye line and spacing, matches the exposure, and
maps the brightness onto the house colours. Flags are the open flag-icons set (MIT; the flags
themselves are public domain), in `assets/flags/`.

Eleven beats and the end card, in the brief's order. Everything on screen is in Times New Roman
(Tinos, the open font with the same letter widths, which the house already ships). Text is cream
on navy, and gold marks the numbers, Egypt and the route lines.

## The globe

A matte globe runs under the whole reel, as the brief asks: navy oceans, muted land, cream for
the G20 members, gold for Egypt and the routes. No glow. It is drawn from Natural Earth (public
domain) and moves on smooth camera curves, with motion blur while it moves.

- **Hook.** It turns west from Asia to the Americas. Each of the 19 members lights up as it comes
  round, with a soft tick (0.2 s to 4.4 s), then the EU and African Union outlines; Egypt turns
  gold inside the AU. It closes on Miami: Trump National Doral, 14–15 Dec.
- **Guests.** It turns to Africa. South Africa, lit since the hook, fades to grey on "wasn't
  invited". No reason is given.
- **Cairo to the hub.** Egypt in gold, Cairo pinned; then a close map of Egypt, outlined in gold,
  with the Idku and Damietta LNG terminals pinned.
- **The Nile.** A gold line runs up the Nile from the Delta, splits at Khartoum (the White Nile
  stays grey), follows the Blue Nile into Ethiopia and stops at the dam, pinned near the Sudan
  border. The river line is Natural Earth's (public domain), 3,359 km from the Damietta mouth to
  the dam.
- **Bab al-Mandab.** Pinned; a gold route line runs up the Red Sea to Suez. The route is our
  drawing of the geography, not a quote.
- **Next.** The globe pulls back over the Atlantic and a gold arc runs from Miami to the UK.

## Voice

The take is 104.7 s. To bring the reel nearer the brief's 75 s:

1. Each line starts and ends in the silence between the script's paragraphs, found in the take
   itself (quieter than −55 dBFS), keeping 0.08 s of it at each end.
2. Pauses shortened: 0.2 s after a sentence, 0.12 s after a comma, 0.34 s where the script turns
   ("Egypt was one.", "Two things.", the end of each target, "downstream.", "as a guest.") and
   0.55 s before "Still no deal." and after "in 2027." Only true silence is shortened; breaths
   and the soft ends of words stay whole. Each cut falls at the quietest point of its pause,
   crossfaded over 20 ms, and every cut and line edge was checked to fall in silence.
3. Played 10% faster, pitch unchanged, with Rubber Band.
4. No sentence is cut: the brief offers no optional cuts.

That leaves 82.6 s of voice. With the end card (3 s) and short holds so every number stays up
long enough to read (the seats 0.7 s, the energy targets 0.6 s, "Still no agreement" 0.45 s,
the dinner 0.5 s, the closing question 0.8 s), the reel runs 90.4 s.

The take reads "Al-Sisi" as "Al Sisi", which is how it is said; the screen writes "al-Sisi" as
the brief does.

## Beats

| Beat | Time | On screen | Visual |
| --- | --- | --- | --- |
| Hook | 0–4.8 s | "Egypt isn't in the G20." then "Why was President al-Sisi there?" | The globe turning west, the members lighting up with a soft tick, then the EU and AU outlines, Egypt gold; it closes on Miami with the pin "Trump National Doral · 14–15 Dec" |
| Seats | 4.8–9.1 s | "21 seats" · "~85% of the world economy" | A summit table: 21 seats come up around it while "21" rolls in at its centre; a thin gold ring fills to 85%. Miami stays pinned above while the members dim. The pool photo of the leaders' table goes across the top when it arrives |
| Guests | 9.1–16.6 s | "Guests picked by the host" · "Egypt: invited" · "alongside Kenya and Nigeria", then "South Africa" · "member · not invited" | The guest list types itself out, each country with its flag; "Egypt" turns gold. The globe turns to Africa and South Africa, and its flag, fade to grey |
| What did Cairo come to say? | 16.6–19.5 s | "What did Cairo come to say?" · "President al-Sisi" · a big gold "1" and "2" | The globe turns to Egypt, Cairo pinned, on the left; President al-Sisi's portrait comes up on the right. A percentage icon by "1", a bolt by "2" |
| 1 · The cost of money | 19.5–26.7 s | "1 The cost of money" · "Borrowing costs", "Debt", "Protectionism", each with a small gold up arrow | Each row on the voice's word, with its icon drawing itself (percentage, coins, wall). Egypt and the portrait stay above. The presidency photo of him at the table, or session footage, can replace the portrait when it arrives |
| 2 · Energy | 26.7–39.5 s | "2 Energy" · "Supply must be" secure, sustainable, affordable · "Renewables" 45% by 2028, 50% by 2030 | The three words with their icons (padlock, leaf, price tag); then a grid of 100 cells: 45 fill in gold on "45%", five more on "2030". Benban (aerial) goes across the top when it arrives |
| The hub, and the Nile | 39.5–46.6 s | "Regional energy hub" · "LNG terminals" · "The Nile: international law" | The globe closes on a gold-outlined map of Egypt with Idku and Damietta pinned; then it tilts south as a gold line traces the Nile upstream |
| The dam | 46.6–64.8 s | "Grand Ethiopian Renaissance Dam" · "Blue Nile · opened 2025", then the split: "Cairo": binding deal, warns of drought and floods · "Addis Ababa": 86% of the Nile starts here, rejects claims · "Still no agreement" | The line splits at Khartoum and runs to the dam, pinned. The split screen holds both sides for the whole exchange, at the same size and colour, each with its flag and its leader (Abdel Fattah al-Sisi, Abiy Ahmed); the side being read is at full strength and its leader turns brass. It ends on "Still no agreement" over the river |
| Between sessions | 64.8–69.1 s | "Bilateral talks" · France, India, Japan, Türkiye, UK, each with its leader's name · "Dinner: Mar-a-Lago" | Five tiles come up, 0.15 s apart: the country's outline (Natural Earth) behind the leader's portrait, the flag, the names. Then the Mar-a-Lago line, with the tiles dimmed behind it. The official handshake and reception photos replace them when they arrive |
| The final text | 69.1–79.8 s | "Doral Declaration" · "Egypt: signed as guest" · "Brazil: not listed", then "Free navigation: Bab al-Mandab" | The declaration as a cream card, each row with its flag: Egypt highlighted, in gold. Then the globe zooms to Bab al-Mandab and the route runs up the Red Sea to Suez |
| Next | 79.8–87.4 s | The UK flag · "Next: United Kingdom, 2027" · "Will Africa's finance ask make the agenda?" | The globe pulls back over the Atlantic; a gold arc runs from Miami to the UK |
| End card | 87.4–90.4 s | Logo, slogan, "Follow us for more · DM us to write for us", "Sources: Egyptian presidency (via Ahram Online, Daily News Egypt), Council of the EU, White House", "Information as of 16 December 2026", the portrait credits, "Maps: Natural Earth (countries, rivers) · Flags: flag-icons (MIT)" | The cream ground wipes up from the bottom |

Captions run from the seats beat to the final text, in the brief's spelling. The hook's question
and the closing question are on screen in full, so they have no captions. Numbers in the captions
are gold.

## Where the screen departs from the brief or the style guide

- **Length: 90.4 s**, not 75. The take is 104.7 s; at 1.1× with tight pauses the voice alone is
  82.6 s. Reaching 75 s would need about 1.25×, which sounds hurried. The cleanest way is a
  faster or shorter read. The style guide allows explainers up to 90 s.
- **No summit photos yet.** The brief allows only the Egyptian presidency, the White House, the
  G20 pool and licensed agencies, and none of those is reachable from the build machine, so the
  summit is drawn for now. Each photo slot is ready: put the files in a folder, run
  `python3 -I tools/prepare-photos.py <folder>` (the names are in its header), add each credit to
  `PHOTO` in `tools/build-reel.mjs`, and rebuild.
- **The signatory list doesn't scroll.** The brief's scroll that stops on "Egypt" needs the full
  White House text, which isn't in hand, and inventing the list isn't an option. The declaration
  is a card with the brief's three lines instead.
- **The soft ticks.** The brief asks for a soft tick as each member lights up; the style guide
  says no sound effects. They follow the brief: one short, quiet click per country, in the first
  4.4 s only (`assets/audio/ticks.wav`). Drop the `ticks` audio from `index.html` to remove them.
- **The dam beat, neutral by design.** Egypt's gold fill is off for the whole beat, so neither
  side has the house's accent colour. "86%" is in bold cream, not gold, so it matches Cairo's
  side. Both sides are on screen for the whole exchange at the same size.
- **"alongside Kenya and Nigeria"** is added under "Egypt: invited", from the brief's facts. The
  voice doesn't say it. Delete `L3` in the guests beat to drop it.
- **"Bilateral talks"**, **"Supply must be"** and **"Renewables"** are short labels from the
  script, added so the tiles and the grid read without the voice.
- **The leaders' portraits and names** were added at the editor's request. They are official
  portraits, not summit photos (table below). The names aren't in the brief; each is sourced in
  `SOURCED` in `tools/build-reel.mjs`. The five talks are the brief's: Ahram Weekly lists
  meetings with "the presidents of ... France ... Turkey ... and the prime ministers of India,
  the UK and Japan". The UK prime minister is Andy Burnham, in office since 20 July 2026.
- **Two leaders on the dam beat.** President al-Sisi didn't name the dam at the G20 (the brief).
  The portraits stand for each government's position, not for anything said in Miami. Both get
  the same cut, size and tone, and the same brass while their side is read.
- **Icons** are cream line drawings with one gold detail, for Egypt's two points only, as the
  editor asked. They aren't the flat one-colour icons the house keeps for polls.

## Portraits

All are from Wikimedia Commons. Each is cut out and toned by `tools/prepare-leaders.py`. The
files themselves are git-ignored, so fetch them again to rebuild.

| Leader | Commons file | Credit, licence |
| --- | --- | --- |
| Abdel Fattah al-Sisi | AbdelFattah Elsisi (cropped).jpg | Egypt's Ministry of Communications and IT, CC BY 4.0 |
| Abiy Ahmed | Prime Minister of Ethiopia Abiy Ahmed Ali (cropped).jpg | Office of the Prime Minister of Ethiopia, public domain |
| Emmanuel Macron | Emmanuel Macron 2025 (cropped).jpg | Nebojša Tejić/STA, public domain |
| Narendra Modi | The official portrait of Shri Narendra Modi, the Prime Minister of the Republic of India.jpg | PMO India, GODL-India |
| Sanae Takaichi | Official portrait of Sanae Takaichi, Prime Minister of Japan (HD).jpg | Cabinet Public Affairs Office (via MOFA), CC BY 4.0 |
| Recep Tayyip Erdoğan | Turkish President Recep Tayyip Erdoğan in January 2024 (cropped).jpg | Rory Arnold (No 10), CC BY 2.0 |
| Andy Burnham | Prime Minister Andy Burnham portrait (cropped).jpg | UK Prime Minister's Office, OGL 3 |

To use your own photos instead, save each as `<key>.jpg` in a folder (keys: sisi, abiy,
macron, modi, takaichi, erdogan, burnham). Measure the pupils, set `EYES` in the script, run
`python3 -I tools/prepare-leaders.py <folder> <modnet.onnx>`, then update the credits in
`LEADERS` in `tools/build-reel.mjs`.

## Still needed

1. **Summit photos**, from the presidency, the White House, the pool or a licensed agency:
   - the leaders' table (pool);
   - President al-Sisi at the table, behind the "Egypt" name plate (presidency);
   - session footage, or a still;
   - Benban solar park (aerial);
   - the dam (aerial footage, or a still);
   - the five handshake photos: France, India, Japan, Türkiye, the UK;
   - the Mar-a-Lago reception (presidency or White House only, the brief says).
2. **The declaration text** from the White House, for the scrolling signatory list (re-check it
   on the day of posting, as the brief says).
3. **Music**: low, steady, instrumental, with a clear pulse, ducked under the voice.
4. **A faster or shorter read**, if the reel must be 75 s.
5. **Instagram's AI label**, on when posting (the voice is ElevenLabs).
