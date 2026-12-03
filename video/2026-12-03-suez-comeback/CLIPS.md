# Clip list: "The ships are coming back to Suez"

Test cut 2, 65.0 s, 1080 × 1920, 30 fps. One animated map carries the story from late 2023
to July 2026. The 2024 bars sit over it. The shipping lines' logos, counters, a gauge and a
ship grid tell November. A drawn route map shows what could happen, and an Egypt map under
the canal photo closes the story before the end card. The timeline strip runs along the
bottom from the first map beat to the end.

Footage is three photos, the ones supplied: the hook, November and Egypt. Each is a band at
the top of its beat that bleeds into the navy, with a slow push-in. Every other beat is drawn
from the brief's own figures and places.

## Colour code

- **Gold:** routes, ships, figures and the places the line names.
- **Red (#C04A3C):** conflict only. Bab el-Mandeb under attack, the Iran war at Hormuz, the
  blockaded Saudi ports, the Houthi–Saudi risk zone, and the words "attacking ships", "Iran
  war", "blockade" and "Houthi–Saudi conflict" in the captions.
- **Dark gold fill, cream bold label:** a country lights up on the word that names it (Yemen,
  Africa, Iran, Saudi Arabia, Egypt).
- **Grey:** what stopped or was avoided (the Suez lane in 2024, the Hormuz lane in 2026, the
  ships that stayed away).

## Beats

| Beat | Time | What's on screen | Source on screen |
| --- | --- | --- | --- |
| Hook (and cover) | 0–4.7 s | **Photo 1** (a container ship in the canal, from the air) above the hook in Anton: "The ships are coming back to Suez." with a gold "$780m in November" chip; "Here's why." comes in on "why" | — |
| Late 2023 | 4.7–10.1 s | The map on the Red Sea: ships sail north to Suez. Yemen lights up on "Yemen's"; on "attacking", Bab el-Mandeb turns red (dot, rings, a red glow). On "shipping" the camera pulls out: Africa lights up, the Suez route goes grey and dashed, and a gold line draws the long way round the Cape with ships on it. Bab el-Mandeb stays marked in red | AFP |
| 2024 | 10.1–14.1 s | The map dims. Bars to scale: 2023 $10.25bn (cream) and 2024 $3.99bn (gold, shrinking from the 2023 height while its figure counts down). A row of ten ships: on "Ships: −50%" the right five go dark | Suez Canal Authority, via AP |
| Oct 2025 | 14.1–17.9 s | Back on the Red Sea; Bab el-Mandeb's red cools to grey on "paused" and a few ships return to the Suez lane | FreightWaves |
| 2026 | 17.9–25.2 s | The camera moves out to the Gulf. Iran lights up on "Iran"; Hormuz pulses red on "disrupted" and its lane goes from gold to grey. Saudi Arabia lights up; an arrow carries its oil from the Gulf coast to Yanbu, tagged "Saudi oil shifts to the Red Sea". On "tankers", three tankers sail north to Suez | TT News, Lloyd's List |
| July 2026 | 25.2–30.6 s | Close on the Saudi coast: Yanbu, Jeddah and Jazan ringed and pulsing in red on "blockade", with a red-edged tag reading "Houthi blockade declared on Saudi ports" and, under it, "The threat targets ships calling at Saudi ports". On "Yet", container ships keep sailing | Reuters |
| November | 30.6–44.8 s | **Photo 2** (Maersk containers) as the band. The lines' logos in cream: Evergreen (8 Nov) and ONE (15 Nov) large and dated; Maersk, MSC, CMA CGM, Hapag-Lloyd and COSCO below. "100+" with a grid of 100 ships, then counters $780m (+105%) and 1,550 ships (+33.6%). A gauge fills to 72% with a "Pre-crisis" tick and "~28% below" | Suez Canal Authority; Lloyd's List (grid and gauge) |
| What could happen | 44.8–55.0 s | A drawn map from Asia to Europe: the route via Suez in gold, the Cape route in grey. Two ships leave Asia together at the same speed; the Suez ship reaches Europe first. On "Analysts", a stream of ships takes the short route. The camera moves into the Red Sea: Saudi Arabia lights up, and on "conflict" a red zone covers the southern Red Sea; on "same" the sea lane turns red with ships still on it | — (attributed to analysts in the line itself) |
| For Egypt | 55.0–62.0 s | **Photo 3** (a convoy in the canal, from the air) as the band; below it, Egypt lights up on a map and ships sail north through the canal; "The comeback has started." in Anton | — |
| End card | 62.0–65.0 s | Seal, sign-off, "Sources: Suez Canal Authority, Lloyd's List, Reuters, AP, FreightWaves", "Data as of 3 December 2026", "Photos: [credits] · Map: Natural Earth" | — |

The on-screen lines are the brief's on-screen text, word for word, and serve as the burned-in
captions, one line at a time, highlighted on the spoken word. Two of them sit on the map as
labels, where they describe what's drawn: "Saudi oil shifts to the Red Sea" on the oil arrow
and "The threat targets ships calling at Saudi ports" on the ports' tag. The map labels
places and chokepoints and marks conflict in red. It has no territory shading, no strikes and
no trajectories.

**No flags.** Flags were offered as an option, but the brief rules them out ("Never use: … flags"), so
countries are lit on the map instead.

## Photos

| # | Beat | File in `assets/footage/` | Supplied as | Source and licence |
| --- | --- | --- | --- | --- |
| 1 | Hook, cover | `hook-canal.jpg`, 1080 × 900 (ship centred) | Aerial: a container ship in the canal | **needed** |
| 2 | November | `nov-containers.jpg`, 1080 × 760 | Maersk containers stacked at a port | **needed** |
| 3 | For Egypt | `egypt-convoy.jpg`, 1080 × 720 | Aerial: a convoy in the canal | **needed** |

Photo 3's source is only 700 px wide, so it's upscaled and a little soft; a larger copy of the
same photo would be sharper. The photos are graded on render (`data-color-grading`: slightly
darker, cooler and less saturated, to sit in the navy), not in the files.

Rebuild the files from the originals with:

```
tools/prepare-photos.sh <aerial-ship> <maersk-containers> <canal-convoy> <logo-svg-dir>
```

Photos are git-ignored (licensed, public repository). The end card's "Photos:" line takes the
credits.

## Logos

The seven lines' official logos, from Wikimedia Commons, where each file is marked public
domain (too simple for copyright; they remain trademarks):

| Line | Commons file |
| --- | --- |
| Evergreen | `Evergreen_Logo.svg` |
| ONE | `Ocean_Network_Express_logo.svg` |
| Maersk | `Maersk_Group_Logo.svg` |
| MSC | `Mediterranean_Shipping_Company_logo.svg` |
| CMA CGM | `CMA_CGM_logo.svg` |
| Hapag-Lloyd | `Hapag-Lloyd.svg` |
| COSCO | `COSCOCS-ver1.svg` |

`tools/make-logos.cjs` turns each into a one-colour cream mark (the shapes unchanged; white
inside a logo becomes a gap) as `assets/logos/<slug>-mono.png`. Logos are git-ignored. The Suez
Canal Authority, Lloyd's List and the news agencies stay as text.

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

- Source and licence for each of the three photos, and their credits on the end card.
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
