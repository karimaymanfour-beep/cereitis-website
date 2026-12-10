# Clip list: "What is Anduril?"

Test cut 1: 63.1 s, 1080 × 1920, 30 fps. The voice is the brief's ElevenLabs script, read by
Travis (eleven v4). Captions are burned in, word by word, in the lower third. **There is no music
yet, and the hook's Ghost Shark shot is a placeholder** (see "Still needed").

Eight beats and the end card, in the brief's order. The model beat is cut (see "Voice").
Everything on screen is in Times New Roman (Tinos, the open font with the same letter widths,
which the house already ships). Text is cream on navy, and gold marks the numbers. Behind the
drawn beats sits the world map, faint, which lights up and takes the pins in the hardware beat.

The whole of `compositions/` is written by `tools/build-reel.mjs`. Make copy and timing changes
there and re-run it; don't edit the HTML by hand. The build refuses:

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
python3 -I tools/prepare-assets.py <luckey.jpg> <modnet.onnx> <oculus.png> <anduril.svg> <palantir.svg>
```

```bash
NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs
```

The arguments of `prepare-assets.py` are listed in its docstring; the map needs three packages
in a scratch folder (see the top of `build-reel.mjs`). The voice files, photos, logos and renders
are git-ignored: licensed media and trademarks in a public repository.

## Voice

The take is 72.7 s. To bring the reel near the brief's 60 s, in the brief's own order:

1. Pauses shortened: 0.28 s after a sentence, 0.18 s after a comma, a little more where the
   script asks for a pause. No silence is added.
2. "yes" and "in Ohio and near Baltimore" cut, as the brief says to do first. The hardware line
   now ends "built in its own factories"; the map still shows both factories.
3. Played 10% faster, pitch unchanged (the France reel used the same).
4. The model beat cut ("It builds with its own money first, then sells."), the brief's cut "to
   get back to 60 seconds". It is still in `vo-03.wav`. Add `model: 3` to `LINE` in the build
   to put it back (+2.96 s); it then needs its card.

That leaves 55.8 s of voice. The reel runs 63.1 s because of the end card (3 s) and short holds,
so every number and line stays on screen long enough to read: the hardware map (1.2 s), the
money card (0.2 s), and the names card (1.0 s) with the open question (0.6 s), which stand in
for the brief's "[long pause]".

Whisper hears "Andoril" and "Lucky". That suggests AN-dor-il and LUCK-ee, but **please listen
to the take** for "Anduril" and "Palantir" (the brief's pronunciation check).

## Beats

| Beat | Time | On screen | Visual |
| --- | --- | --- | --- |
| Hook | 0–5.5 s | "Why is the Oculus founder building AI underwater drones?", then "Ghost Shark, Australia's US$1.1bn order" and "Anduril, valued at $61bn" | The Oculus headset on navy, labelled "The Oculus VR headset", with a slow push-in. A hard cut on "headset" (2.4 s) goes to the Ghost Shark shot (**placeholder**), and the question comes in on the cut |
| The founder | 5.5–18.7 s | "Palmer Luckey created Oculus". Timeline: 2014, "Sold to Facebook, about $2bn" → March 2017, "Out" → 2017, "Anduril co-founded the same year, valued at $61bn". Side by side, in the same style: "Luckey: Facebook 'fired me'" and "Facebook (2018): his departure 'was not due to his political views'" | Luckey's photo, cut out and toned like the France and Nvidia portraits; the reel's only face. Each timeline dot lands on its year in the voice; the two quotes come in on "He says" and "Facebook said" |
| Lattice | 18.7–26.2 s | "Lattice" · "AI software linking sensors, drones and weapons" · "US Army agreement: up to $20bn (March 2026)" | Drawn: three nodes (sensors, drones, weapons), each linked to a Lattice box as the voice names it. Flat lines, no glow. "$20bn" large, in gold |
| The hardware | 26.2–32.3 s | Ghost Shark, underwater drones (Australia, US$1.1bn) · Fury, fighter drone (US Air Force) · Barracuda, cruise missiles · Factories: Ohio (about $1bn), near Baltimore ($3.7bn) · Europe: partnership with Germany's Rheinmetall (June 2025) | One row per product, on the voice's words. The world map lights up: a pin at Sydney, Germany highlighted with a dashed line from the US, then pins for both factories |
| The money | 32.3–43.3 s | Revenue: about $1bn (2024), $2.2bn (2025) · Valuation: $14bn, $30.5bn, $61bn · "If it lists, watch:" the brief's three points · No IPO filing yet; Luckey: IPO "in the next few years" · Talks at about $100bn reported by Reuters, not confirmed · Not investment advice | Two flat bar charts, then the "watch" card, ticked off on "profits", "dependence" and "price". The valuation bars are dated from the brief's sources: Aug 2024, Jun 2025, May 2026 |
| Critics | 43.3–48.5 s | "Critics say" · "Drone crashes and test failures, reported in late 2025" · "Anduril's CEO says" · "Traditional rivals are 'fighting dirty'" | A plain text card. The grey label strip is the same for both sides |
| The names | 48.5–55.1 s | "Partners since December 2024" · Anduril: Aragorn's sword, "Flame of the West" · Palantir: Tolkien's seeing stones, AI software for the Pentagon · Erebor: Luckey's new bank · the Lonely Mountain in The Hobbit | The two logos side by side, in cream, then the three names with their meanings. Text only, no film stills |
| Open question | 55.1–60.1 s | "Is AI defence the next tech boom?" · "And why does it keep borrowing from Tolkien?" · "Tell us in the comments" | A black screen; the two questions come in one after the other |
| End card | 60.1–63.1 s | Logo, slogan, "Follow us for more · DM us to write for us", "Sources: TechCrunch, Reuters, WSJ, Semafor, Rheinmetall", "Information as of 10 December 2026", the credits | The cream ground wipes up from the bottom |

Captions run from the founder beat to the names beat. The hook's question and the open question
are on screen in full, so they have no captions. Numbers in the captions are gold.

## Where the screen departs from the brief or the style guide

- **Length: 63.1 s**, not 60 (see "Voice"). The quickest way to 60 s is a faster voice (1.15×)
  or a new, shorter read. Cutting more of the script would lose content.
- **Footage.** The house rules allow two or three shots per reel, so the reel has three: the
  Oculus headset, the Ghost Shark and Luckey. The brief's "three quick product clips" in the
  hardware beat are product rows on the map instead. The press-kit Lattice interface footage
  is drawn as a diagram: it isn't available, and the build machine can't reach Anduril's site.
- **The hook's cut comes at 2.4 s**, on "headset", so the voice and picture match. That puts the
  question just after the style guide's first 2 seconds; the tag and the headset carry them.
- **Product rows** follow the voice's order (underwater, fighter, cruise missiles), not the
  brief's list order.
- **Valuation dates** (Aug 2024, Jun 2025, May 2026) come from the brief's sources table, not its
  on-screen text.
- **Erebor's meaning** is set as "Luckey's new bank · the Lonely Mountain in The Hobbit", both
  phrases from the brief's small text, so it sits under its name like the other two.
- **The photo of Luckey is toned**, like the France and Nvidia portraits, so gold stays for the
  numbers. The style guide otherwise asks for natural colour. The Oculus headset keeps its own
  colours.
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
  `CREDIT.ghost` and the end-card credit.
- **Music**: a low, steady instrumental with no lyrics. Save it as `assets/audio/music-bed.wav`
  and re-run the build, which adds it on its own; it still needs ducking under the voice. Or add
  music in Instagram when posting. The beats change at 5.5, 18.7, 26.2, 32.3, 43.3, 48.5, 55.1
  and 60.1 s.

## Photos and logos

| What | Source | Author | Licence |
| --- | --- | --- | --- |
| Oculus Rift headset, hook | [`Oculus-Rift-CV1-Headset-Front with transparent background.png`](https://commons.wikimedia.org/wiki/File:Oculus-Rift-CV1-Headset-Front_with_transparent_background.png) (the 1280 px Commons thumbnail; the original file is rate-limited) | Evan-Amos | Public domain |
| Palmer Luckey, founder beat only | [`CES 2026 - Palmer Luckey 01 (cropped).jpg`](https://commons.wikimedia.org/wiki/File:CES_2026_-_Palmer_Luckey_01_(cropped).jpg), CES, 7 January 2026 | Xuthoria | CC BY-SA 4.0 |
| Anduril logo | [`Anduril Industries Logo.svg`](https://commons.wikimedia.org/wiki/File:Anduril_Industries_Logo.svg), in cream | Anduril Industries | Public domain (text logo), trademarked |
| Palantir logo | [`Palantir Technologies logo.svg`](https://commons.wikimedia.org/wiki/File:Palantir_Technologies_logo.svg), in cream | Palantir Technologies | Public domain (text logo), trademarked |
| World map | Natural Earth, via world-atlas | | Public domain |
| Ghost Shark, hook | To come | | |

The Luckey photo is cut out of its background (MODNet), faded where the picture ends, and toned.
Each photo is credited in its corner and again on the end card.

## The brief's checklist

- [ ] On posting day, check whether the reported ~$100bn round has closed or an IPO filing has
  been made. If either has, update the hook, the money beat and the caption. "Not investment
  advice" stays on the money card.
- [ ] Confirm on Anduril's own site that the company is named after Aragorn's sword.
- [ ] 60 seconds: this cut is 63.1 s (see above). Every number stays on screen for at least 3 s.
- [x] Times New Roman only (Tinos). Real photos only, credited; no AI-generated visuals.
  Still to come: the Ghost Shark shot.
- [x] The critics' line and the CEO's reply are both on screen, in the same layout.
- [x] No opinion on autonomous weapons and no praise of the company. Luckey's exit is shown in
  both versions, attributed, with no comment on his politics.
- [x] None of the house's banned words, including in the captions. "AI" is never spelled out.
- [ ] AI label on Instagram: the voice is ElevenLabs.
- [x] Sources line and "Information as of 10 December 2026" on the end card. They are also in the
  brief's caption.
- [ ] Music (see "Still needed").
