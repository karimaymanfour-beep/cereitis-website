# Clip list: "France 2027: the race for second place"

Test cut 6: 86.2 s, 1080 × 1920, 30 fps, on the ElevenLabs Kimo take (eleven v4). The voice and
the timing are unchanged from test cut 3. The question opens the reel over a group portrait of
the three (no names yet), and David Lisnard is named at 0:43.7. Test cut 6 adds two programme
measures per candidate, on screen only, that are not in the brief: the client asked for them
and approved each one (see "Added at the client's request").

There is no footage: the only photos are the six licensed headshots the brief asks for. They are
all cut out, aligned, lit and toned the same way, in the house colours: round crops on the
cards, cut-outs for the hook's group portrait. Every other beat is drawn from the brief's own
figures:

- the typographic list in "What's at stake";
- the arc of the four camps;
- the poll bars, record timelines and the courts calendar;
- Lisnard's line chart;
- the primary grid, the merge and runoff bars, and the gap bars.

The whole of `compositions/` is written by `tools/build-reel.mjs`. Make copy and timing changes
there and re-run it; don't edit the HTML by hand. The script refuses any on-screen line that
isn't in the brief or in its short list of approved additions (`ADDED`, with each line's
source), and any of the words the brief bans.

## Length: what was cut

Test cuts 1 and 2 ran 130 s. The take reads the brief's script in 144 s, so to reach about 90 s
whole sentences were cut from the voice (agreed on 5 December). Each cut falls at the end of a
sentence:

| Beat | Cut from the voice | On screen now |
| --- | --- | --- |
| What's at stake | "Two years in a row, France had none by the first of January." | The calendars, the "special laws" line, the hemicycle and the 2027-budget line. "No budget by 1 January, two years running" stays, as the last row of the list. |
| Le Pen | "Third in 2012, then runoffs in 2017 and 2022." | Nothing: the record timeline stays, from her name on. |
| Le Pen | Her critics and the RN's reply ("Her critics, from the Socialists to the centre… Moscow can't dictate French policy.") | In the critics strip: Retailleau's "doesn't add up", Kerrouche on the referendum, and "RN says: voters should decide by referendum". Off screen: the Russia lines and the "major crisis" line (no time left on the card). |
| Mélenchon | "Fourth twice, then third in 2022, 421,000 votes short." | The timeline, and "421,420 votes short of the runoff" under 2022. |
| Mélenchon | His critics and LFI's reply ("His critics, from the right to the Socialists… to be applied.") | In the critics strip: the brief's "Critics say" line and "LFI says". |
| Lisnard | "Critics question the label: his liberalism has been called very illiberal, politically and socially." | In the critics strip: "very illiberal" (quoted by LCP). The "40–50 provinces" programme line, which the voice never read, is the programme's third row. |

**The critics are on screen, not in the voice** (since test cut 5), and each card is treated the
same way. Under the panel, a strip behind a brass quote rule shows the brief's "Critics say" lines
word for word with their attribution, one at a time, and then the party's reply wherever the
brief gives one (the RN and LFI; it gives none for Lisnard). Each stays up for at least 3 s. To
put them back in the voice instead, delete the sentence's entry in `CUT` in
`tools/process-vo.py`, then re-run it and the build.

Nothing else in the audio changes from test cut 2. There is no added silence and no reading hold;
the voice runs straight through. The only pause after a line is 0.5 s after the closing line,
before the end card.

## Motion and backgrounds

- **Calm and even.**
  - Every reveal takes at least 0.45 s on a sine or power2 ease.
  - Words rise in with a soft blur.
  - Highlights sweep in over 0.6 s.
  - Bars fill over about 1 s.
  - Rings and lines draw on.
- **Dissolves, not cuts.** Each scene dissolves in over the one before (0.6 s). The cream end
  card wipes up over the close instead: a dissolve from navy to cream passes through grey.
- **Nothing zooms** except the house's slow push-ins: the faint map behind every screen, and
  the hook's group portrait (4.5% over 3.4 s, with a few pixels of drift for depth). No head
  scales up on its own.
- **No pops.** What a scene hides at the start is hidden from its first frame of the dissolve,
  and every line and arc draws on (test cuts 1 and 2 had flashes and one-frame pops).
- **No plain backgrounds.** A faint outline of France (Natural Earth) sits behind every screen,
  a shade off the navy, with a slow push-in. On the end card it is navy on cream.
- **No outlines on text.**

## Colour code (the brief's)

- **Gold:** the candidate being discussed, meaning their ring, poll bar, figures and name in
  lists. It also marks the subject's key words (the highlight band) and, in "What's at stake",
  the line being spoken (a bar in the margin).
- **Grey:** everyone else.
- **The headshots follow the same code in the house palette:** the candidate being discussed is
  toned navy → brass → sand → cream (warm), anyone else navy → slate → cream (cool). No camera
  colour is left in any face.
- There are no party colours, flags, logos, slogans or rally footage anywhere.

## Beats

### Hook (and cover), 0–3.4 s

On screen:
- Frame 0 already reads.
- A group portrait, no circles: Lisnard in front, in the centre, in the warm tone; Le Pen and
  Mélenchon behind him on either side, in the cool tone, fading into the navy at the
  shoulders (Le Pen's photo has podium microphones below that line). Nobody is named.
- "France's 2027 polls" sits above the Anton question "Who's the man who came out of
  nowhere?".
- A slow push-in on the group; the two behind drift apart a touch.

Source on screen: none.

### What's at stake, 3.4–10.6 s

On screen, in the house type, with no icons, each line on its words:
- **MACRON CAN'T RUN** (Anton), with the gold marker band sweeping under "can't run", and
  "Two-term limit".
- A hairline, then the label "The winner" and three Anton lines between hairlines:
  - **COMMANDS THE ARMY**;
  - **HOLDS THE NUCLEAR DECISION**, "Art. 15";
  - **NO BUDGET BY 1 JANUARY,** "two years running".

A gold bar in the margin moves down to the line being said; lines already said step back.

Source on screen: none.

### The camps, 10.6–12.4 s

On screen:
- An arc running Left · Centre · Right · Far right, with the names from the brief and the "?"
  on the right.
- Le Pen and Mélenchon turn gold on "two".

Source on screen: none.

### Marine Le Pen, 12.4–30.3 s

On screen:
- **Header:** her portrait, name, "Rassemblement national · far right", "Leads the RN group in
  the National Assembly".
- **Record:** timeline 2012 3rd, 2017 runoff 33.9%, 2022 runoff 41.45%, 2027 4th run.
- **Poll band:** "So far" 34–39% (bar to 34, range to 39).
- **Programme:** "€140bn" big, with "savings by 2032", plus the brief's two lines and two
  added ones (on screen only): "Retirement at 62, or 60 if work began before 20" and "A
  mandatory capitalisation pillar for pensions".
- **Critics strip** (on screen only), from "140" on: "Her savings plan 'doesn't add up'" (Bruno
  Retailleau); on "referendum", "A constitutional rewrite by referendum (art. 11) would bypass
  Parliament" (PS senator Eric Kerrouche); then "RN says: Voters should decide by referendum".
- **The courts:** the conviction line and a calendar strip:
  - it runs from 5 Dec 2026 to the first round;
  - "early April" is marked;
  - "18 April: first round".

Source on screen: the Ifop-Fiducial footnote.

### Jean-Luc Mélenchon, 30.3–41.5 s

On screen:
- The same card.
- **Record:** timeline 4th, 4th, 3rd 21.95%, 4th run, with "421,420 votes short of the runoff"
  under 2022 (on screen only).
- **Poll band:** 17.5%.
- **Programme (1,069 measures):** "€1,700" big, plus the brief's two lines and two added ones
  (on screen only): "Pay gap capped at 1 to 20 within a company" and "Wealth tax (ISF)
  restored, with a climate component".
- **Critics strip** (on screen only), from "he's second": "LFI uses the Palestinian cause to win
  votes" (from Bruno Retailleau on the right to Olivier Faure, PS); then "LFI says: It is calling
  for international law and UN resolutions to be applied".

Source on screen: Ifop-Fiducial.

### The reveal and David Lisnard, 41.5–58.9 s

On screen:
- The reveal happens in place, in the card.
  - His portrait comes in like the others, in the cool tone with a grey ring, beside "The man
    who came out of nowhere?".
  - On "David" it turns to the warm tone, the ring turns gold, and the question gives way to
    his name.
- **Who he is:** three lines.
- **Since June:** a line chart 2 → 3.5 → 7 → 9* → 15.
- **Poll band:** "2% (June) →" then 15%.
- **Programme:** "€80bn" big, plus "Not every departing civil servant replaced" and "40–50
  'provinces' by referendum" (on screen only), and two added lines (on screen only): "Pensions
  above €2,200 frozen" and "Legal entries cut to 100,000 a year (380,000 last year)".
- **Critics strip** (on screen only), from "wants": "His liberalism is 'very illiberal'
  politically and socially" (quoted by LCP).

Source on screen: the chart footnote (LCP, Ifop-Fiducial, *Entrevue) and the band's footnote.

### His obstacle, 58.9–67.3 s

On screen:
- Four headshots with scores: Lisnard in the warm tone with a gold ring, the others in the
  cool tone.
- "For" ticks (Attal, Retailleau, Lisnard) and an "against" cross (Philippe).
- The legend line.
- A dinner-table icon with "30 Nov, Senate dinner: no deal", from "Philippe refuses".

Source on screen: "Scores: Ifop-Fiducial…"

### If united, 67.3–75.8 s

On screen:
- The four bars merge into one gold 22% bar beside Mélenchon's grey 20%.
- Runoff bars, Le Pen 53 against Lisnard 47 (gold), tagged "closest".
- Runoff bars, Le Pen 68 against Mélenchon 32.

Source on screen: Ifop-Fiducial.

### Close, 75.8–83.2 s

On screen:
- "Polls, not votes."
- Gap bars, Mélenchon 17.5% against Lisnard 15%, with a "2.5 pts" bracket.
- Le Pen and Mélenchon in the cool tone, and an empty dashed slot "?" labelled "Right-and-centre
  candidate", which pulses once.
- "The right still hasn't picked its candidate."

Source on screen: Ifop-Fiducial.

### End card, 83.2–86.2 s

On screen:
- The logo, slogan and calls to action, over a faint France outline.
- The sources line.
- "Data as of 5 December 2026 · Polls are voting intentions, not results".
- The photo credits.

Source on screen: all sources.

### Captions

The captions are burned in, in English, word by word, in the lower third, from line 2 on. The
hook's question is already on screen.

- The text is the script as read, with the names spelled right.
- Each word's time comes from the take's own transcript.
- Figures are in gold.

### Where the screen departs from the brief's wording or layout

Every on-screen line is the brief's own, except the six programme measures added at the
client's request (next section). These are placement and timing choices:

- **The critics, the parties' replies, Mélenchon's 421,420 and Lisnard's provinces are on screen
  only**, while the voice says something else (see Length). Le Pen's Russia lines and the "major
  crisis" line didn't fit her card.
- **The record timelines** stay on both cards though the voice now says only "fourth run". They
  come in with the name, so each is up for about 4 s.
- **Lisnard's "first run"** sits in his header under the party line.
- **The camps arc runs left to right as seen from the Assembly chair:** Left, Centre, Right,
  Far right. The brief's visual note lists them as far right, left, centre, right.
- **No silhouette.** The brief's corner silhouette, and its "the corner silhouette moves to
  centre", were dropped at the client's request. The hook shows the three faces instead,
  unnamed, and the reveal is the name, in the card.
- **The headshots are toned** in the house colours at the client's request. The style guide
  otherwise asks for natural colour.
- **Lisnard's line chart:**
  - The months of the points come from the brief's sources:
    - June and late September (LCP);
    - late October and 27–30 November (Ifop);
    - mid-November (Entrevue).
  - The days inside each month are placed approximately.
  - **The 9% point is marked "*… to be confirmed"**, as the brief says.
  - Entrevue is credited on the chart but isn't in the brief's end-card sources line. Add it
    there if the point stays.
- **The four primary scores** are on screen for about 1.3 s in the "if united" bars before
  they merge. The brief's rule is 3 s for every number, but the same four scores were on
  screen for 8 s in the beat just before. Every other figure stays up for 3 s or more.

## Added at the client's request (not in the brief)

The client asked for more of each programme on screen ("More measures in the programme"). Each
of these six lines was researched in the press, proposed, and approved by the client on 6
December 2026 before it went in. They are on screen only; the voice is unchanged. The build
holds them in `ADDED` in `tools/build-reel.mjs` and refuses any other line that isn't in the
brief.

| Card | On screen | Source |
| --- | --- | --- |
| Le Pen | Retirement at 62, or 60 if work began before 20 | Her pension plan, presented 17 Nov 2026 (France 24, Europe 1, Public Sénat) |
| Le Pen | A mandatory capitalisation pillar for pensions | The same plan (LCP, Europe 1, Public Sénat) |
| Mélenchon | Pay gap capped at 1 to 20 within a company | *L'Avenir en commun*, published 6 Nov 2026 (LCP; lavenirencommun.org) |
| Mélenchon | Wealth tax (ISF) restored, with a climate component | The same programme (LCP) |
| Lisnard | Pensions above €2,200 frozen | Lisnard on Europe 1 ("un gel des retraites de plus de 2200 euros") |
| Lisnard | Legal entries cut to 100,000 a year (380,000 last year) | Lisnard to *Le Figaro Magazine*, reported by Europe 1 |

To check before posting:

- **Lisnard's 100,000.** It is the figure he gave in the *Figaro Magazine* interview. His
  party's programme was reported elsewhere as "dividing by eight" legal entries (about 48,000).
  We use the interview figure; switch it if the programme's own text says otherwise.
- **Lisnard's €2,200.** The date of the Europe 1 interview is not confirmed.
- **Sources on the end card.** Europe 1, LCP and Public Sénat are already on its sources line.
  France 24 is not; Le Pen's two lines are also covered by the other three.

## Headshots

| Who | Commons file | Author | Licence |
| --- | --- | --- | --- |
| Marine Le Pen | [`Marine_Le_Pen_2025_(3x4_cropped).jpg`](https://commons.wikimedia.org/wiki/File:Marine_Le_Pen_2025_(3x4_cropped).jpg) | Vox España | CC0 |
| Jean-Luc Mélenchon | [`Jean_Luc_Mélenchon_en_mai_2026-_55261894422_(cropped).jpg`](https://commons.wikimedia.org/wiki/File:Jean_Luc_M%C3%A9lenchon_en_mai_2026-_55261894422_(cropped).jpg) | jlm2017.fr (Flickr) | CC BY 4.0 |
| David Lisnard | [`David_Lisnard_en_2026_(cropped).jpg`](https://commons.wikimedia.org/wiki/File:David_Lisnard_en_2026_(cropped).jpg) | Grégor Sauvagère | CC BY-SA 4.0 |
| Édouard Philippe | [`Edouard_Philippe_3x4_crop.jpg`](https://commons.wikimedia.org/wiki/File:Edouard_Philippe_3x4_crop.jpg) | Wasasaq8 | CC0 |
| Gabriel Attal | [`Gabriel_Attal_in_2026.jpg`](https://commons.wikimedia.org/wiki/File:Gabriel_Attal_in_2026.jpg) | Stenbocki maja | CC BY 4.0 |
| Bruno Retailleau | [`Bruno_Retailleau_-_Ministre_de_l'Intérieur_français_(3x4_cropped).jpg`](https://commons.wikimedia.org/wiki/File:Bruno_Retailleau_-_Ministre_de_l%27Int%C3%A9rieur_fran%C3%A7ais_(3x4_cropped).jpg) | Anthonymontardyfr | CC BY 4.0 |

Each is the lead image of the person's English Wikipedia article. Glucksmann appears by name
only: his Commons portrait is under the European Parliament's own terms, not a CC licence.

**Treatment:** `tools/prepare-heads.py` makes the six look like one set:

- **Cut-out.** MODNet portrait matting (Apache-2.0) cuts each person out, so podiums, flags
  and banners are gone.
- **Crop.** The crop comes from the eyes, so every face sits at the same height and scale.
- **Backdrop.** One navy studio backdrop goes behind everyone.
- **Light.** Face brightness is matched.
- **Tone.** Brightness is mapped onto a ramp of brand colours: warm (navy, brass, pale sand,
  cream) for `head-<name>.jpg`, cool (navy, slate, cream) for `head-<name>-grey.jpg`.
- **Cut-outs.** For the hook, Le Pen, Lisnard and Mélenchon are also written as head-and-shoulders
  PNGs with a transparent background, in both tones, faded out wherever the source picture
  ends.

Rebuild the heads with:

```
python3 -I tools/prepare-heads.py <portraits-dir> <modnet.onnx>
```

The photos are git-ignored, since the repository is public. The credits are on the end card
and note "cut out and toned", because CC BY asks for changes to be indicated.

**ShareAlike:** Lisnard's photo is CC BY-SA 4.0, so our cut-out of it is itself under CC BY-SA
4.0. Credit it that way wherever the headshot is reused on its own.

## Voiceover

**The take:** ElevenLabs, Kimo, eleven v4, edited by `tools/process-vo.py`:

- It is split into the nine lines.
- The sentences listed under Length are cut, each at a sentence end.
- Pauses are shortened, keeping the script's [pause] and [long pause] beats. Pauses only get
  shorter: no silence is added.
- It is sped up 1.1×, pitch unchanged, as in test cuts 1 and 2.
- It is levelled to -17 LUFS. The rendered stereo mix measures -14 LUFS.

**Where the take departs from the timed script** (the brief calls the script "the exact text
read"):

| Line | Script | Take | In the reel |
| --- | --- | --- | --- |
| 4 | "Marine Le Pen, far-right Rassemblement national." | "…far-right **candidate of the** Rassemblement national." | Kept: same meaning |
| 5 | "Jean-Luc Mélenchon, far-left La France insoumise." | "…far-left **candidate of** La France insoumise." | Kept: same meaning |

The take also added "and human rights" to Le Pen's critics, which isn't in the brief and has no
source, and "and minority groups" to Mélenchon's. Both sat in the critics sentences, which are
now cut.

**Listen for pronunciation.** The transcript heard some names oddly, which may only be the
transcriber, but check them by ear:

- "Mélenchon" (as "Menachem");
- "Lisnard" (as "Lissnart");
- "La France insoumise" (as "La France en Sumise");
- "Les Républicains" (as "L'Éretube Bliquin");
- "Ifop" (as "IFAB" and "Yphop").

**AI voice:** turn on Instagram's "Label as made with AI" when posting.

The voice files are git-ignored. Rebuild them with `tools/transcribe-vo.py`, then
`tools/process-vo.py <take> assets/audio/words.json assets/audio 1.1`.

## Still to add

- **Music:** low, steady instrumental with light tension, no lyrics, ducked under the voice
  (the brief's words). Save it as `assets/audio/music-bed.wav` and re-run the build, which
  mixes it in on its own.

## The brief's checklist

- [ ] On posting day, check for a newer poll (Ifop barometer, OpinionWay, Elabe, Toluna
  Harris) and update the numbers if one is out.
- [ ] Confirm Philippe 8%, Attal 3.5% and Retailleau 3% in Ifop's full results PDF, and Le
  Pen's birthright-citizenship measure on the RN's programme page. Also confirm Lisnard's
  mid-November 9% (Entrevue).
- [x] Every face: licensed photo, same crop and treatment. No rally footage, flags, party logos
  or slogans.
- [x] The three cards share one layout, with "critics say" lines on each (on screen only; Le
  Pen's Russia lines left out for time). Their screen time follows the voice: 18 s, 11 s and
  17 s.
- [ ] The six added programme lines (not in the brief): check Lisnard's 100,000 against his
  programme's own text and the date of his €2,200 interview (see "Added at the client's
  request").
- [x] Length: 86 s against the brief's 110 s, as agreed. The reveal lands at 0:43.7, not 1:04.
- [ ] The corner silhouette: dropped at the client's request. The hook shows the three faces,
  unnamed, and Lisnard is named at the reveal.
- [x] "So far" is on every poll figure.
- [ ] Each number on screen at least 3 s. All but the four scores in the merge (see above).
- [ ] Instagram AI label switched on.
- [x] Sources line and date on the end card. Still to do: put them in the post caption too.
- [x] No prediction in our own voice. Every poll figure is attributed.
- [x] No "intelligence" or "spy" anywhere. The build refuses both.
- [ ] On posting day, check for Cour de cassation news on Le Pen's appeal, and for changes to
  the primary (dates, rules, Philippe's position).
