# Clip list: "Egypt and Europe are bidding for the same US gas"

Reel with voiceover, 43.8 s, 1080 × 1920. Only the two placeholder shots still need your
media; the map, the chart and the calendar are drawn in the project.

## Voiceover

Karim's recording, transcribed with Whisper (medium.en) and cut into the eight script lines
by `tools/process-vo.py`: denoised, lightly EQ'd and compressed, long pauses shortened
(about 1.8 s removed), levelled to -14 LUFS in the stereo mix (Instagram's reference) with peaks at -1.5 dBTP. No "umm"s were found.
The picture is timed to the voice from `assets/audio/vo.json`.

The voice files (`assets/audio/*.wav`) are kept out of git because this repository is
public. To rebuild them in a new session, re-upload the recording and run:

```bash
HF_HUB_DISABLE_XET=1 python3 -I tools/transcribe-vo.py recording.m4a assets/audio/words.json medium.en
```

```bash
python3 -I tools/process-vo.py recording.m4a assets/audio/words.json assets/audio
```

## Footage needed

| Shot | Time | What I need | Notes |
| --- | --- | --- | --- |
| 1 · Hook | 0–2.8 s | **LNG tanker at sea**, aerial or bow level | The strongest shot of the reel. A clip of 3 s or more, or a still. The ship roughly centred: the headline sits over the bottom third. |
| 7 · Egypt | 29.4–34.4 s | **Egyptian import terminal (FSRU)**, or power lines and a gas-fired power station | A clip of 4–5 s, or a still. |

Optional extras (the reel works without them):

- US liquefaction plant on the Gulf Coast at dusk, for a short cutaway in shot 4.
- European import terminal or storage tanks, or a gas flame or radiator, for the bars in shot 5.
- Company logos from official press kits, small and in a corner: QatarEnergy (shot 3);
  Cheniere, Venture Global, Golden Pass LNG (shot 4, only after the Reuters check in the
  brief); Hartree Partners, EGPC, EXIM (shot 7).

Not allowed: portraits of political leaders, national flags, war or strike footage.

## Shots made in the project

| Shot | Time | What it is | Source |
| --- | --- | --- | --- |
| 2–3 | 2.8–10.8 s | "Here's why." on the dark map, fly-in to the Gulf, Strait of Hormuz hatched as the voice says "Hormuz" | Map: Natural Earth (public domain) |
| 4 | 10.8–19.3 s | Gold routes from the US Gulf Coast to Egypt and to northwest Europe | Map: Natural Earth |
| 5 | 19.3–23.1 s | Two bars to scale: Europe 6.89 Mt, Egypt 0.68 Mt | Data: Reuters/LSEG [6] |
| 6 | 23.1–29.4 s | A tanker heading for Egypt turns north to Europe | Map: Natural Earth |
| 8 | 34.4–40.8 s | Calendar turns from 31 December 2026 to 1 January 2027 | — |
| 9 | 40.8–43.8 s | End card: the Seal, sign-off, sources | — |

## Credits to fill in before posting

| Item | Source | Licence | On-screen credit |
| --- | --- | --- | --- |
| Shot 1 clip | | | `Footage: …` |
| Shot 7 clip | | | `Footage: …` |
| Voiceover | Karim (own recording) | Ceteris | — |
| Music | | | |
| Base map | Natural Earth | Public domain | `Map: Natural Earth` |
| Fonts | Anton, Tinos | SIL Open Font Licence | — |
