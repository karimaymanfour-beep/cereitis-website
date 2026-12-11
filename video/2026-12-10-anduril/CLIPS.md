# Clip list: "What is Anduril?"

Test cut 4: 65.3 s, 1080 × 1920, 30 fps. The voice is the brief's ElevenLabs script, read by
Travis (eleven v4). Captions are burned in, word by word, in the lower third. **There is no music
yet, and the hook's Ghost Shark shot is still to come** (see "Still needed").

Eight beats and the end card, in the brief's order. The model beat is cut (see "Voice").
Everything on screen is in Times New Roman (Tinos, the open font with the same letter widths,
which the house already ships). Text is cream on navy, and gold marks the numbers.

## What changed in test cut 4

The note on cut 3: perfect, but the voice still sounds buggy; it cuts on some numbers and in
the Baltimore part. Only the voice and the timing that follows it changed.

- **The numbers.** Each line was cut out of the take at Whisper's word times, which run up to
  0.6 s early. That clipped the tail of "$61 billion" at the end of the founder beat, and left
  the end of "price" at the start of the critics line. Each line now starts and ends in the
  silence between the paragraphs, measured in the take itself.
- **Baltimore.** "in Ohio and near Baltimore" was cut as the brief allows, but the voice reads
  "factories in Ohio" in one breath, so the cut fell in the middle of a word. The same was true
  of "yes" ("drones, yes, but"). Both phrases are back. The globe now pins Ohio on "Ohio" and
  Baltimore on "Baltimore".
- **Pauses.** Only true silence is shortened now. Breaths and the soft ends of words are never
  cut, and every cut is checked to fall in silence.
- **Length.** The reel is 2.3 s longer, 65.3 s. The hardware beat's hold after the line is
  shorter (0.5 s, was 1.2 s), since the voice itself now runs longer under the factories.

## What changed in test cut 3

The notes on cut 2: good, but the audio glitches now and then, the globe isn't smooth; add the
Eye of Sauron GIF to the Lord of the Rings beat (credit GIPHY); make the Oculus headset monotone
in our colours with gold highlights; add the Facebook (Meta) and Oculus logos.

- **Voice.** The glitches came from the pause cuts, not the render (the reel's sound matches the
  voice files sample for sample). Some cuts fell through a breath with an 8 ms fade, so the
  breath started abruptly. Each cut now falls at the quietest point of its pause, with a 20 ms
  crossfade, and the 10% speed-up uses Rubber Band instead of ffmpeg's atempo, which smeared some
  consonants. The words land within 0.03 s of where they were, so the picture is unchanged.
- **Globe.** Its camera used to stop and restart at every key: four stops in three seconds in the
  hardware beat, with 80 to 120 degree turns in under a second. Now it moves on smooth curves,
  stops only where it changes direction, and each turn takes 2 s or more:
  - the US to Australia starts once the $20bn has landed;
  - Australia to the Atlantic is one sweep east, over the US on "fighter drones";
  - the founder turn takes 4 s.
  The globe is also drawn with motion blur whenever it moves more than a few pixels a frame.
  Australia now sits higher, clear of the captions. The US light fades on "built in its own
  factories", so the factories label reads on plain land.
- **The names beat.** Hobbiton opens it. On "The Lord of the Rings" the Eye of Sauron GIF fades in
  over it and stays to the end of the beat, credited "via GIPHY".
- **The hook.** The headset is toned in navy and slate with gold highlights (the strap, the edges,
  the hinges). The faint mark behind it is now the Oculus logo.
- **The founder beat.** The Oculus logo → the Meta logo, over "Sold to Facebook in 2014".

## What changed from test cut 1

The notes on cut 1: more visual, smoother, more engaging; no cheap visuals; not the hook or the
Lattice visuals; no monotone icons (those are for polls); always a visual, with photos, a Tolkien
photo and the companies' logos behind; no plain screens; still professional.

- **One globe behind the whole reel** in place of the flat map. A single camera turns it between
  the beats: the headset sits on its horizon, then it turns to Australia (lit, Sydney pinned), the
  United States, the Atlantic with a gold line to Germany and both factories pinned, and sinks to
  a slow horizon behind the beats that have no place.
- **A photo in every beat that has one**: the Oculus headset over a faint giant "OCULUS"; Luckey;
  Lattice on a screen at a US Air Force exercise; a Sentry tower, a Ghost-X drone and a Roadrunner
  for "sensors, drones and weapons"; the Fury; the Pentagon; Hobbiton for the names. Photos are
  toned in the house colours, with a slow push-in.
- **Logos and flags**: Anduril (hook, founder, critics, names), Palantir (names), Rheinmetall (on
  the globe, by Germany); the Australian flag in the hook and the US flag by the Army deal, drawn
  in their own colours.
- **No icons, tick boxes or dashed boxes.** The "If it lists, watch" list has large gold numerals
  that light up on the voice's words; the critics beat has large quotation marks and the Anduril
  logo, faint, behind both sides.
- **Numbers roll in** on odometers ($2bn, $61bn, $20bn, $2.2bn); columns grow to scale.
- **Smoother**: each beat hands over to the next (the outgoing one fades 0.2 s before the cut,
  the next fades in over 0.5 s), and every reveal takes at least 0.45 s on a soft ease.
- **The hook**: the headset, then a hard cut on "headset" to the globe on Australia with the
  question, the Australian flag line and the Anduril logo line.

The whole of `compositions/` and `assets/js/world.js` are written by `tools/build-reel.mjs`. Make
copy and timing changes there and re-run it; don't edit the HTML by hand. The build refuses:

- any on-screen line that isn't in the brief, apart from four listed lines, each with its source;
- any of the house's banned words, on screen or in the captions;
- a cue word the voice doesn't say.

How to rebuild:

```bash
HF_HUB_DISABLE_XET=1 python3 -I tools/transcribe-vo.py assets/audio/vo-take.mp3 assets/audio/words.json medium.en
```

```bash
python3 -I tools/process-vo.py assets/audio/vo-take.mp3 assets/audio/words.json assets/audio 1.1
```

```bash
python3 -I tools/prepare-assets.py <luckey.jpg> <modnet.onnx> <anduril.svg> <palantir.svg>
```

```bash
python3 -I tools/prepare-photos.py <folder of Commons downloads>
```

```bash
cp ../2026-12-02-defence-stocks/assets/logos/rheinmetall.png assets/logos/
```

```bash
ffmpeg -ignore_loop 0 -i <the GIF> -t 7.65 -vf "fps=30,scale=1080:-2:flags=lanczos,unsharp=5:5:0.4,format=yuv420p" -c:v libx264 -crf 15 -preset slow -an -movflags +faststart assets/footage/eye.mp4
```

```bash
NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs
```

The arguments and file names of both Python tools are listed in their docstrings (the photo
tool also makes the toned headset and the cream Meta and Oculus logos); the ffmpeg line makes the
GIF a 30 fps clip of three loops; the globe
needs three packages in a scratch folder (see the top of `build-reel.mjs`). A photo that isn't on
disk is left out and its beat keeps the globe and the logos. The voice files, photos, logos and
renders are git-ignored: licensed media and trademarks in a public repository.

## Voice

The take is 72.7 s. To bring the reel near the brief's 60 s:

1. Each line starts and ends in the silence between the script's paragraphs, found in the take
   itself (quieter than −55 dBFS), keeping 0.08 s of it at each end. Whisper's word times run up
   to 0.6 s early, so cutting on them clipped words.
2. Pauses shortened: 0.2 s after a sentence, 0.12 s after a comma, a little more where the
   script asks for a pause. Only true silence counts as pause, so breaths and the soft ends of
   words stay whole. No silence is added. Each cut falls at the quietest point of its pause and
   is crossfaded over 20 ms.
3. Played 10% faster, pitch unchanged, with Rubber Band (ffmpeg's rubberband filter).
4. The model beat cut ("It builds with its own money first, then sells."), the brief's cut "to
   get back to 60 seconds". It is still in `vo-03.wav`. Add `model: 3` to `LINE` in the build
   to put it back (about +3 s); it then needs its card.

The brief's first two cuts, "yes" and "in Ohio and near Baltimore", are **not** made. The take
reads straight through both ("drones, yes, but" and "factories in Ohio") with no pause to cut
in, so each cut clipped a word (test cut 3 made them; see the notes on it above).

That leaves 58.7 s of voice. The reel runs 65.3 s because of the end card (3 s) and short holds,
so every number and line stays on screen long enough to read: the hardware globe (0.5 s), the
money beat (0.2 s), and the names (1.0 s) with the open question (0.6 s), which stand in for the
brief's "[long pause]".

Whisper hears "Andoril" and "Lucky". That suggests AN-dor-il and LUCK-ee, but **please listen
to the take** for "Anduril" and "Palantir" (the brief's pronunciation check).

## Beats

| Beat | Time | On screen | Visual |
| --- | --- | --- | --- |
| Hook | 0–5.4 s | "Why is the Oculus founder building AI underwater drones?", then the Australian flag with "Ghost Shark, Australia's US$1.1bn order" and the Anduril logo with "valued at $61bn" | The Oculus headset, large, toned navy and slate with gold highlights, over the Oculus logo, faint and large, labelled "The Oculus VR headset", with a slow push-in and the globe's horizon below. A hard cut on "headset" (2.4 s) turns the globe to Australia, lit gold, with Sydney pinned and pulsing; the question comes in on the cut. The Ghost Shark shot goes across the top when it arrives |
| The founder | 5.4–19.3 s | "Palmer Luckey created Oculus". A 2014 → March 2017 → 2017 rail. Under it: the Oculus logo → the Meta logo, "Sold to Facebook in 2014", about $2bn, then the Anduril logo, "co-founded the same year", valued at $61bn. Beside the photo: "Out in March 2017", "Luckey: Facebook 'fired me'" and "Facebook (2018): his departure 'was not due to his political views'" | Luckey's photo, cut out and toned (the reel's only face), the globe turning to the US behind. Each dot lands on its year in the voice; $2bn and $61bn roll in on odometers; the two quotes come in on "He says" and "Facebook said" and stay up to the end of the beat |
| Lattice | 19.3–27.1 s | "Lattice" · "AI software linking sensors, drones and weapons" · the US flag, "US Army agreement: up to $20bn (March 2026)" | A US Air Force photo of Lattice on a screen at an exercise, toned, across the top. A gold line links three photos as the voice names them: a Sentry tower (sensors), a Ghost-X drone (drones) and a Roadrunner (weapons). On "The US Army" the deal takes the title's place, $20bn rolls in, and the links give way to the globe, where the United States lights up |
| The hardware | 27.1–35.0 s | Ghost Shark, underwater drones (Australia, US$1.1bn) · Fury, fighter drone (US Air Force) · Barracuda, cruise missiles · on the globe: Factories: Ohio (about $1bn), near Baltimore ($3.7bn) · Rheinmetall's logo with "Europe: partnership with Germany's Rheinmetall (June 2025)" | One line per product, on the voice's words. The globe turns to Australia (lit, Sydney pinned), then to the Atlantic as the Fury photo (US Air Force) comes in across the top on "fighter drones": the US lit, a gold line drawn to Germany on "cruise missiles", then Ohio and Baltimore pinned as the voice names them |
| The money | 35.0–45.8 s | Revenue: about $1bn (2024), $2.2bn (2025) · Valuation: $14bn (Aug 2024), $30.5bn (Jun 2025), $61bn (May 2026) · No IPO filing yet; Luckey: IPO "in the next few years" · "If it lists, watch:" the brief's three points · Talks at about $100bn reported by Reuters, not confirmed · Not investment advice | Two column charts, each to scale, the gold column's figure rolling in. Then the Pentagon (aerial photo, toned) across the top, "If it lists, watch:" and three lines numbered in large gold numerals, each lighting up on "profits", "dependence" and "price" |
| Critics | 45.8–50.6 s | "Critics say" · "Drone crashes and test failures, reported in late 2025" · "Anduril's CEO says" · "Traditional rivals are 'fighting dirty'" | The two sides in the same layout, each under a large faint quotation mark, the Anduril logo faint and large behind them, the globe below. No product photo here: a picture of one product beside "crashes and test failures" would point at it |
| The names | 50.6–57.3 s | Anduril: Aragorn's sword, "Flame of the West" · Palantir: Tolkien's seeing stones, AI software for the Pentagon · Partners since December 2024 · Erebor: Luckey's new bank · the Lonely Mountain in The Hobbit | A photo of a hobbit hole at Hobbiton, the films' set in New Zealand, toned warm, across the top; on "The Lord of the Rings" the Eye of Sauron (the GIF, from the films) fades in over it and stays to the end of the beat; the two logos in cream with their Tolkien meanings, each on the voice's words; then the partnership and Erebor |
| Open question | 57.3–62.3 s | "Is AI defence the next tech boom?" · "And why does it keep borrowing from Tolkien?" · "Tell us in the comments" | Near black, as the brief asks, with the globe turning faintly behind; the two questions one after the other |
| End card | 62.3–65.3 s | Logo, slogan, "Follow us for more · DM us to write for us", "Sources: TechCrunch, Reuters, WSJ, Semafor, Rheinmetall", "Information as of 10 December 2026", the credits | The cream ground wipes up from the bottom |

Captions run from the founder beat to the names beat. The hook's question and the open question
are on screen in full, so they have no captions. Numbers in the captions are gold.

## Where the screen departs from the brief or the style guide

- **Length: 65.3 s**, not 60 (see "Voice"). The cleanest way to 60 s is a new, shorter read.
  A faster voice would need about 1.2×, which starts to sound hurried, and cutting more of the
  script would lose content.
- **More photos than the house's two or three shots**, as the notes on cut 1 asked ("always a
  visual", photos and logos, no plain screens). They are stills, not clips, and each beat still
  has its drawn part: the globe, the columns, the odometers.
- **The names beat** has a photo of Hobbiton and the Eye of Sauron GIF, where the brief says
  "Text only, no film stills". The notes on cut 1 asked for a Tolkien photo and the notes on cut 2
  for this GIF. The GIF is footage from the films (New Line Cinema), passed around on GIPHY:
  GIPHY doesn't license it for reuse, and the rights are the studio's. To leave it out, delete
  `assets/footage/eye.mp4` and re-run the build; deleting `assets/footage/tolkien.jpg` too
  brings the beat back to text only.
- **Lattice**: the brief's press-kit interface footage isn't available (the build machine can't
  reach Anduril's site), so a US Air Force photo of Lattice on a screen stands in, with three
  product photos for "sensors, drones and weapons".
- **The critics beat has no product photo**: a picture of one product beside "drone crashes and
  test failures" would point at that product, and the brief doesn't say which ones failed. The
  Anduril logo sits faint behind both sides instead.
- **The founder beat** shows the Meta logo for Facebook, as the notes on cut 2 asked: the company
  has been Meta since October 2021. The line under it still says "Sold to Facebook in 2014", as
  the brief does.
- **Photos are toned** in the house colours (cool for the technology, warm for Hobbiton), keeping
  a little of their own colour, so gold stays for the numbers. The style guide otherwise asks for
  natural colour. The Oculus headset is toned too, navy and slate with gold in its highlights, as
  the notes on cut 2 asked. The Eye of Sauron GIF keeps its own colours (navy and fire). The flags are the one other place
  where other colours appear.
- **The hook's cut comes at 2.4 s**, on "headset", so the voice and picture match. That puts the
  question just after the style guide's first 2 seconds; the tag and the headset carry them.
- **Product rows** follow the voice's order (underwater, fighter, cruise missiles), not the
  brief's list order.
- **Valuation dates** (Aug 2024, Jun 2025, May 2026) come from the brief's sources table, not its
  on-screen text.
- **Erebor's meaning** is set as "Luckey's new bank · the Lonely Mountain in The Hobbit", both
  phrases from the brief's small text, so it sits under its name like the other two.
- **Highlights.** Numbers are in gold type rather than under the gold marker band, keeping the
  brief's one accent colour.
- **Lines on screen.** The founder, hardware and money beats show more than two lines at once,
  because the brief's on-screen text needs them.
- **Tag.** "Explainer".

## Still needed

- **The Ghost Shark shot for the hook.** No freely licensed photo or clip exists on Wikimedia
  Commons, and the build machine can't reach Anduril's or the Royal Australian Navy's sites.
  Send a photo or clip (from the Anduril press kit or a Royal Australian Navy release) with its
  credit. Save it as `assets/footage/ghost-shark.jpg` and re-run the build, then fill in
  `PHOTO.ghost` (corner and end-card credit) in the build.
- **Music**: a low, steady instrumental with no lyrics. Save it as `assets/audio/music-bed.wav`
  and re-run the build, which adds it on its own; it still needs ducking under the voice. Or add
  music in Instagram when posting. The beats change at 5.4, 19.3, 27.1, 35.0, 45.8, 50.6, 57.3
  and 62.3 s.

## Photos and logos

| What | Source (Wikimedia Commons) | Author | Licence |
| --- | --- | --- | --- |
| Oculus Rift headset, hook | [`Oculus-Rift-CV1-Headset-Front with transparent background.png`](https://commons.wikimedia.org/wiki/File:Oculus-Rift-CV1-Headset-Front_with_transparent_background.png) (the 1280 px thumbnail; the original is rate-limited), toned with gold highlights | Evan-Amos | Public domain |
| Palmer Luckey, founder beat only | [`CES 2026 - Palmer Luckey 01 (cropped).jpg`](https://commons.wikimedia.org/wiki/File:CES_2026_-_Palmer_Luckey_01_(cropped).jpg), CES, 7 January 2026 | Xuthoria | CC BY-SA 4.0 |
| Lattice on a screen, Lattice beat | [`Lattice at Advanced Battle Management System Onramp 2 (cropped).jpg`](https://commons.wikimedia.org/wiki/File:Lattice_at_Advanced_Battle_Management_System_Onramp_2_(cropped).jpg), 1 September 2020 | Daniel Hernandez, US Air Force | Public domain |
| Sentry tower, Lattice beat ("sensors") | [`Anduril Sentry Tower - BFSP 1.jpg`](https://commons.wikimedia.org/wiki/File:Anduril_Sentry_Tower_-_BFSP_1.jpg) | Toyonbro | CC0 |
| Ghost-X drone, Lattice beat ("drones") | [`Anduril Ghost-X UAS in flight near Mihail Kogălniceanu Air Base, Romania.jpg`](https://commons.wikimedia.org/wiki/File:Anduril_Ghost-X_UAS_in_flight_near_Mihail_Kog%C4%83lniceanu_Air_Base,_Romania.jpg), 24 November 2024 | Pfc. Nathan Arellano Tlaczani, US Army | Public domain |
| Roadrunner, Lattice beat ("weapons") | [`Anduril Roadrunner at IDEX 2025.jpg`](https://commons.wikimedia.org/wiki/File:Anduril_Roadrunner_at_IDEX_2025.jpg), 19 February 2025 | Mztourist | CC BY 4.0 |
| YFQ-44A Fury, hardware beat | [`YFQ-44A - Collaborative Combat Aircraft (CCA) program (cropped).jpg`](https://commons.wikimedia.org/wiki/File:YFQ-44A_-_Collaborative_Combat_Aircraft_(CCA)_program_(cropped).jpg), 23 February 2026 | Secretary of the Air Force Public Affairs | Public domain |
| The Pentagon, money beat | [`The Pentagon January 2008.jpg`](https://commons.wikimedia.org/wiki/File:The_Pentagon_January_2008.jpg) | David B. Gleason | CC BY-SA 2.0 |
| Hobbiton, names beat | [`Colina de Hobbiton.jpg`](https://commons.wikimedia.org/wiki/File:Colina_de_Hobbiton.jpg), 22 November 2007 | tara hunt | CC BY-SA 2.0 |
| Anduril logo | [`Anduril Industries Logo.svg`](https://commons.wikimedia.org/wiki/File:Anduril_Industries_Logo.svg), in cream | Anduril Industries | Public domain (text logo), trademarked |
| Palantir logo | [`Palantir Technologies logo.svg`](https://commons.wikimedia.org/wiki/File:Palantir_Technologies_logo.svg), in cream | Palantir Technologies | Public domain (text logo), trademarked |
| Oculus logo, hook (faint) and founder beat | [`Logo Oculus horizontal.svg`](https://commons.wikimedia.org/wiki/File:Logo_Oculus_horizontal.svg), in cream | Oculus VR / Facebook Technologies | Public domain (text logo), trademarked |
| Meta logo, founder beat | [`Meta Platforms Inc. logo.svg`](https://commons.wikimedia.org/wiki/File:Meta_Platforms_Inc._logo.svg), in cream | Meta Platforms | Public domain (text logo), trademarked |
| Eye of Sauron, names beat | The GIF sent with the notes on cut 2 (15 frames, 2.55 s, looped), from GIPHY: footage from The Lord of the Rings films | New Line Cinema | Not licensed for reuse; credited "via GIPHY" |
| Rheinmetall emblem | The cream emblem made for the defence-stocks reel (`2026-12-02-defence-stocks/`) | Rheinmetall | Trademarked |
| Globe | Natural Earth 1:50m, via world-atlas; drawn with d3-geo | | Public domain; d3-geo ISC |
| Flags (Australia, United States) | Drawn in the build from their official constructions | | |
| Ghost Shark, hook | To come | | |

The three CC BY-SA photos (Luckey, the Pentagon, Hobbiton) are adapted (cut out or cropped, and
toned), so the adapted pictures are under the same licence; the credit line on screen and on
the end card names the author and the licence. Every photo is credited in the corner of its beat
(the three Lattice tiles share one line with the Lattice photo) and again on the end card.

## The brief's checklist

- [ ] On posting day, check whether the reported ~$100bn round has closed or an IPO filing has
  been made. If either has, update the hook, the money beat and the caption. "Not investment
  advice" stays on the money card.
- [ ] Confirm on Anduril's own site that the company is named after Aragorn's sword.
- [ ] 60 seconds: this cut is 65.3 s (see above). Every number stays on screen for at least 3 s.
- [x] Times New Roman only (Tinos). Real photos only, credited; no AI-generated visuals. One face
  (Luckey, founder beat only). Still to come: the Ghost Shark shot.
- [x] The critics' line and the CEO's reply are both on screen, in the same layout.
- [x] No opinion on autonomous weapons and no praise of the company. Luckey's exit is shown in
  both versions, attributed, with no comment on his politics.
- [x] None of the house's banned words, including in the captions. "AI" is never spelled out.
- [ ] AI label on Instagram: the voice is ElevenLabs.
- [x] Sources line and "Information as of 10 December 2026" on the end card. They are also in the
  brief's caption.
- [ ] Music (see "Still needed").
