# Clip list: "France 2027: the race for second place"

Test cut 2: 130.3 s, 1080 × 1920, 30 fps, on the ElevenLabs Kimo take (eleven v4). The question
opens the reel, the grey silhouette waits in the corner, and David Lisnard is named at 1:19.7.

There is no footage: the only photos are the six licensed headshots the brief asks for. They are
all cut out, aligned and lit the same way, in identical round crops. Every other beat is drawn
from the brief's own figures:

- the icons, calendars and hemicycle in "What's at stake";
- the arc of the four camps;
- the poll bars, record timelines and the courts calendar;
- Lisnard's line chart;
- the primary grid, the merge and runoff bars, and the gap bars.

The whole of `compositions/` is written by `tools/build-reel.mjs`. Make copy and timing changes
there and re-run it; don't edit the HTML by hand. The script refuses any on-screen line that
isn't in the brief, and any of the words the brief bans.

## Length

The reel runs 130 s against the brief's "about 110 s", and the reveal lands at 1:19.7 instead
of 1:04. The read itself is 119 s of voice, even sped up 1.1× (about 195 words a minute, already a
brisk pace).
The rest is short reading holds, added so each screen can be read:

- the 2027-budget line, which is on screen but not read;
- the critics after "Russia.";
- Lisnard's chart after "So far: 15%";
- the Senate dinner;
- the closing line.

There are two ways to get closer to 110 s:

- **The brief's optional split** (recommended):
  - Part 1 runs 0–100.7 s: the hook through the Lisnard card.
  - Part 2 is the primary, the "if united" bars and the close, about 30 s with the end card.

  The build can write both from the same code.
- **A faster read** at 1.2× saves about 10 s, at about 210 words a minute. That is too
  hurried for cards this dense, so I don't recommend it.

## Motion and backgrounds

These follow the notes on the Suez reel.

- **Calm and even.**
  - Every reveal takes at least 0.45 s on a sine or power2 ease.
  - Words rise in with a soft blur.
  - Highlights sweep in over 0.6 s.
  - Bars fill over about 1 s.
- **Dissolves, not cuts.** Each scene dissolves in over the one before (0.6–0.7 s).
  - What a scene hides at the start is already hidden from its first frame of the dissolve.
    In test cut 1 it wasn't, so finished charts flashed up and the silhouette jumped at the
    reveal.
  - Test cut 2 also fixes these:
    - Lisnard's line now draws from June to November; in test cut 1 it appeared in one frame;
    - the runoff bars and the "if united" labels fade in rather than pop;
    - the caption band fades out with the end card.
- **No plain backgrounds.** A faint outline of France (Natural Earth) sits behind every screen,
  a shade off the navy, with a slow push-in. On the end card it is navy on cream.
- **No outlines on text.**

## Colour code (the brief's)

- **Gold:** the candidate being discussed, meaning their ring, poll bar, figures and name in
  lists. It also marks the subject's key words (the highlight band).
- **Grey:** everyone else. Headshots of anyone not being discussed are in grey.
- There are no party colours, flags, logos, slogans or rally footage anywhere.

## Beats

### Hook (and cover), 0–3.9 s

On screen:
- Frame 0 already reads.
- The grey silhouette with a navy "?" in a gold ring sits between grey Le Pen and Mélenchon.
- "France's 2027 polls" sits above the Anton question "Who's the man who came out of
  nowhere?".
- The silhouette then shrinks into the corner under the logo (grey ring) and stays there
  until the reveal.

Source on screen: none.

### What's at stake, 3.9–16.9 s

On screen:
- Three drawn icons: Élysée, army, nuclear. Each lights on its word.
- "Macron can't run (two-term limit)" and "The winner commands the army and holds the nuclear
  decision (art. 15)", with highlights.
- Then two calendars flip to 1 January, 2025 and 2026, and "NO BUDGET" is stamped on each.
- The line about the emergency "special laws".
- A pictogram hemicycle splits, with an arrow to the Senate.
- "2027 budget: rejected by the National Assembly on 4 November, now in the Senate".

Source on screen: none.

### The camps, 16.9–19.7 s

On screen:
- An arc running Left · Centre · Right · Far right, with the names from the brief and the "?"
  on the right.
- Le Pen and Mélenchon turn gold on "two".

Source on screen: none.

### Marine Le Pen, 19.7–52.9 s

On screen:
- **Header:** her portrait, name, "Rassemblement national · far right", "Leads the RN group in
  the National Assembly".
- **Poll band:** "So far" 34–39% (bar to 34, range to 39).
- **Record:** timeline 2012 3rd, 2017 runoff 33.9%, 2022 runoff 41.45%, 2027 4th run.
- **Programme:** "€140bn" big, with "savings by 2032", plus two more lines. Retailleau's
  "doesn't add up" sits under it.
- **The courts:** the conviction line and a calendar strip:
  - it runs from 5 Dec 2026 to the first round;
  - "early April" is marked;
  - "18 April: first round".
- **Critics say:** Kerrouche, legal experts (AFP), Attal, and the 2014 loan.
- **"RN says"** below them.

Source on screen: the Ifop-Fiducial footnote.

### Jean-Luc Mélenchon, 52.9–77.2 s

On screen:
- The same card.
- **Poll band:** 17.5%.
- **Record:** timeline 4th, 4th, 3rd 21.95%, with "421,420 votes short of the runoff".
- **Programme (1,069 measures):** "€1,700" big, plus two lines.
- **Critics say**, with "LFI says" below.

Source on screen: Ifop-Fiducial.

### The reveal and David Lisnard, 77.2–100.7 s

On screen:
- On "And the man…", the corner silhouette comes to the centre and its ring turns gold.
- The "?" fades in the pause.
- His photo comes through in the same crop by "David", with "David Lisnard" in Anton.
- On "Mayor", the portrait takes its card place.
- **Who he is:** three lines.
- **Since June:** a line chart 2 → 3.5 → 7 → 9* → 15.
- **Poll band:** "2% (June) →" then 15%.
- **Programme:** "€80bn" big, plus two lines.
- **Critics say** under it.

Source on screen: the chart footnote (LCP, Ifop-Fiducial, *Entrevue) and the band's footnote.

### His obstacle, 100.7–109.9 s

On screen:
- Four headshots with scores: Lisnard in colour and gold, the others in grey.
- "For" ticks (Attal, Retailleau, Lisnard) and an "against" cross (Philippe).
- The legend line.
- A dinner-table icon with "30 Nov, Senate dinner: no deal".

Source on screen: "Scores: Ifop-Fiducial…"

### If united, 109.9–118.3 s

On screen:
- The four bars merge into one gold 22% bar beside Mélenchon's grey 20%.
- Runoff bars, Le Pen 53 against Lisnard 47 (gold), tagged "closest".
- Runoff bars, Le Pen 68 against Mélenchon 32.

Source on screen: Ifop-Fiducial.

### Close, 118.3–127.1 s

On screen:
- "Polls, not votes."
- Gap bars, Mélenchon 17.5% against Lisnard 15%, with a "2.5 pts" bracket.
- Grey Le Pen and Mélenchon, and an empty dashed slot "?" labelled "Right-and-centre
  candidate", which pulses once.
- "The right still hasn't picked its candidate."

Source on screen: Ifop-Fiducial.

### End card, 127.1–130.3 s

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

Every on-screen line is the brief's own. These are placement and timing choices, made so every
screen can be read:

- **Retailleau's "her savings plan 'doesn't add up'"** sits under the €140bn in Le Pen's
  programme, not in her closing critics block. Four critics plus the RN's reply came to 76
  words in 11 s, too many to read. Next to the savings figure it gets 5 s on its own.
- **Lisnard's "first run"** sits in his header under the party line, where it stays for the
  whole card.
- **The camps arc runs left to right as seen from the Assembly chair:** Left, Centre, Right,
  Far right. The brief's visual note lists them as far right, left, centre, right.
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
  screen for 9 s in the beat just before. Every other figure stays up for 3 s or more.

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
- **Colour.** Face brightness is matched, and colour is calmed a little.
- **Grey version.** It also writes a grey version of each head, and the silhouette, which is
  Lisnard's own outline in flat grey, so the reveal lands in exactly the same crop.

Rebuild the heads with:

```
python3 -I tools/prepare-heads.py <portraits-dir> <modnet.onnx>
```

The photos are git-ignored, since the repository is public. The credits are on the end card
and note "cut out and regraded", because CC BY asks for changes to be indicated.

**ShareAlike:** Lisnard's photo is CC BY-SA 4.0, so our cut-out of it is itself under CC BY-SA
4.0. Credit it that way wherever the headshot is reused on its own.

## Voiceover

**The take:** ElevenLabs, Kimo, eleven v4, edited by `tools/process-vo.py`:

- It is split into the nine lines.
- Pauses are shortened, keeping the script's [pause] and [long pause] beats.
- Silence is added where a reading hold needs it (after "Russia." and "So far: 15%").
- It is sped up 1.1×, pitch unchanged.
- It is levelled to -17 LUFS. The rendered stereo mix measures -14 LUFS.

**Where the take departs from the timed script** (the brief calls the script "the exact text
read"):

| Line | Script | Take | In the reel |
| --- | --- | --- | --- |
| 4 | "Marine Le Pen, far-right Rassemblement national." | "…far-right **candidate of the** Rassemblement national." | Kept: same meaning |
| 4 | "…would bypass Parliament, and accuse her…" | "…would bypass Parliament **and human rights**, and accuse her…" | **Cut** (`SNIP`): not in the brief, no source |
| 5 | "Jean-Luc Mélenchon, far-left La France insoumise." | "…far-left **candidate of** La France insoumise." | Kept: same meaning |
| 5 | "…using the Palestinian cause to win votes." | "…using the Palestinian cause **and minority groups** to win votes." | **Cut** (`SNIP`) |

The "minority groups" phrase is in the brief's ElevenLabs block. It is not in the timed script,
the on-screen text or the sources, which cite the Palestinian cause only. To put it back,
empty its tuple in `SNIP` and re-run `tools/process-vo.py`.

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
- [ ] The three cards share one layout. Their screen time follows the voice: 33 s, 24 s and
  24 s.
- [ ] Length about 110 s, with the reveal at 1:04. **Not met: 130 s, reveal at 1:19.7** (see
  Length).
- [x] The silhouette stays on screen until the reveal.
- [x] "So far" is on every poll figure.
- [ ] Each number on screen at least 3 s. All but the four scores in the merge (see above).
- [ ] Instagram AI label switched on.
- [x] Sources line and date on the end card. Still to do: put them in the post caption too.
- [x] No prediction in our own voice. Every poll figure is attributed.
- [x] No "intelligence" or "spy" anywhere. The build refuses both.
- [ ] On posting day, check for Cour de cassation news on Le Pen's appeal, and for changes to
  the primary (dates, rules, Philippe's position).
