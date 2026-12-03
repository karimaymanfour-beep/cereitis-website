# Clip list: "The ships are coming back to Suez"

Test cut 1, 65.0 s, 1080 × 1920, 30 fps. One animated map carries the story from late 2023
to July 2026. The 2024 bars sit over it. Counters, a gauge, a logo wall and a ship grid tell
November. A split screen and the canal at sunset come after, then the end card. The timeline
strip runs along the bottom from the first map beat to the end.

Footage is three shots, all placeholders for now: the hook, the left half of the split
screen and the Egypt beat. Every other beat is drawn from the brief's own figures and places.

## Beats

| Beat | Time | What's on screen | Source on screen |
| --- | --- | --- | --- |
| Hook (and cover) | 0–4.7 s | **Footage 1** under the hook in Anton: "The ships are coming back to Suez." with a gold "$780m in November" chip; "Here's why." comes in on "why" | — |
| Late 2023 | 4.7–10.1 s | The map on the Red Sea: ships sail north to Suez; Bab el-Mandeb rings on "Houthis". On "shipping" the camera pulls out to Africa: the Suez route goes grey and dashed, and a gold line draws the long way round the Cape with ships on it | AFP |
| 2024 | 10.1–14.1 s | The map dims; bars to scale, 2023 $10.25bn (cream) and 2024 $3.99bn (gold, shrinking from the 2023 height); "Ships: −50%" | Suez Canal Authority, via AP |
| Oct 2025 | 14.1–17.9 s | Back on the Red Sea; a few ships return to the Suez lane | FreightWaves |
| 2026 | 17.9–25.2 s | The camera moves out to the Gulf. The Hormuz lane goes from gold to grey on "Hormuz". An arrow carries Saudi oil from the Gulf coast to Yanbu, tagged "Saudi oil shifts to the Red Sea". On "tankers", three tankers sail north to Suez | TT News, Lloyd's List |
| July 2026 | 25.2–30.6 s | Close on the Saudi coast: Yanbu, Jeddah and Jazan ringed in a neutral cream outline, with a tag reading "Houthi blockade declared on Saudi ports" and, under it, "The threat targets ships calling at Saudi ports". On "Yet", container ships keep sailing | Reuters |
| November | 30.6–44.8 s | Logo wall: Evergreen (8 Nov) and ONE (15 Nov) large and gold-dated; Maersk, MSC, CMA CGM, Hapag-Lloyd and COSCO in a second row. "100+" with a grid of 100 ships, then counters $780m (+105%) and 1,550 ships (+33.6%). A gauge fills to 72% with a "Pre-crisis" tick and "~28% below" | Suez Canal Authority; Lloyd's List (grid and gauge) |
| What could happen | 44.8–55.0 s | Split screen: **footage 2** on the left. On the right, the Red Sea map with ships on the lane; on "risk", the Saudi coast is outlined in gold | — (attributed to analysts in the line itself) |
| For Egypt | 55.0–62.0 s | **Footage 3**, then "The comeback has started." in Anton | — |
| End card | 62.0–65.0 s | Seal, sign-off, "Sources: Suez Canal Authority, Lloyd's List, Reuters, AP, FreightWaves", "Data as of 3 December 2026", "Footage: [credits] · Map: Natural Earth" | — |

The on-screen lines are the brief's on-screen text, word for word, and serve as the burned-in
captions, one line at a time, highlighted on the spoken word. Two of them sit on the map as
labels, where they describe what's drawn: "Saudi oil shifts to the Red Sea" on the oil arrow
and "The threat targets ships calling at Saudi ports" on the ports' tag. The map labels
only places and chokepoints. It has no territory shading, no strikes and no trajectories.

## Footage

| # | Beat | Slot (file in `assets/footage/`) | What to find | Avoid | Source and licence |
| --- | --- | --- | --- | --- | --- |
| 1 | Hook, cover | `hook-canal-aerial.jpg`, 1080 × 1920 (a vertical clip works too) | Aerial: a container ship entering the canal | Naval escorts, warships | **needed** |
| 2 | What could happen | `what-terminal.jpg`, 536 × 1240 (centre crop of a vertical or 16:9 shot) | A European container terminal: Rotterdam, Antwerp or Hamburg | Anything that reads as a forecast | **needed** |
| 3 | For Egypt | `egypt-canal-sunset.jpg`, 1080 × 1920 | The canal at sunset | Officials, flags | **needed** |

Each slot now holds a marked placeholder ("YOUR FOOTAGE HERE", from
`tools/make-placeholders.py`). Drop the licensed shot in under the same name, or change the
name in `tools/build-reel.mjs`, then rebuild. Footage is git-ignored (licensed, public
repository). The end card's "Footage:" line takes the credits.

## Logos

Evergreen, ONE, Maersk, MSC, CMA CGM, Hapag-Lloyd and COSCO, on the November beat only. Until
the files arrive, each tile shows the line's name in type. Put the official files in
`assets/logos/` as cream-on-transparent PNGs named `evergreen-mono.png`, `one-mono.png`,
`maersk-mono.png`, `msc-mono.png`, `cma-cgm-mono.png`, `hapag-lloyd-mono.png` and
`cosco-mono.png`, then rebuild. The tiles pick them up on their own. Logos are
git-ignored. The Suez Canal Authority, Lloyd's List and the news agencies stay as text.

## Voiceover

ElevenLabs take (Travis, v4), edited by `tools/process-vo.py`. Pauses are shortened, with the
script's [pause] beats kept at 0.3–0.42 s, and the take is sped up **1.26×** with the pitch
unchanged, to land in the brief's 60–65 s. That's about 195 words a minute, quicker than the
brief's "steady pace". Levelled to -14 LUFS in the stereo mix. Nothing was cut.

The take departs from the fixed script in two places:

| Line | Script | Take |
| --- | --- | --- |
| 1 | "follow the **wars** around it" | "follow the **reasons** around it" |
| 9 | "every ship means **dollars**" | "every ship means **profit**" |

Line 9 matters: the canal's figures are revenue, not profit. The screen keeps the brief's line
("every ship means foreign currency"). Regenerate lines 1 and 9 as written, then re-run
`tools/transcribe-vo.py` and `tools/process-vo.py` (arguments in each script).

To slow the read, the brief's fallback is to cut the October 2025 line (3.7 s; the timeline
strip still shows it). The take could then play at about 1.18×.

The voice files are git-ignored. Rebuild them with `tools/transcribe-vo.py` and
`tools/process-vo.py … 1.26`.

**AI voice:** turn on Instagram's "Label as made with AI" when posting, and keep the 🎙️ line
in the caption.

## Still to add

- Three licensed shots, each with its source and licence (table above), and their credits on the end card.
- The seven shipping lines' logo files.
- Music: licensed, instrumental, tense but sober, nothing that sounds like a war film. Save
  it as `assets/audio/music-bed.wav` and rebuild; it's mixed in on its own.

## The brief's checks before posting

- [x] "Lloyd's List" only, never its longer brand name (the build refuses it).
- [x] Freight-rate outlook attributed to analysts; nothing in our own voice.
- [x] Maps, timelines and numbers only: no combat footage, militants, leaders, flags or officials' portraits.
- [x] Egypt: no presidency statements, nothing on the currency or debt risk.
- [ ] Houthi–Saudi situation on the morning of posting. A new attack on merchant shipping or a ceasefire means updating the July 2026 and What could happen beats.
- [ ] Lloyd's List's early-December Red Sea Brief: a full-November tonnage figure to replace the weekly ~28%.
- [ ] Source [18] (100+ ships of 16,000 TEU and above since September): its date is marked "confirm" in the brief.
- [ ] VO lines 1 and 9 regenerated as written.
- [ ] Clip list with licences; date line matches the day the figures were last checked.
- [ ] AI label on, 🎙️ caption line kept.
