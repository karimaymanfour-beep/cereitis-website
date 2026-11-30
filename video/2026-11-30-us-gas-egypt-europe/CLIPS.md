# Clip list: "Egypt and Europe are bidding for the same US gas"

Reel, 43.8 s, 1080 × 1920, 30 fps, H.264 + AAC. Voice, photos and music are in.

## Every clip, photo and sound

| Shot | Time | What it is | Source | On-screen credit | Licence to confirm |
| --- | --- | --- | --- | --- | --- |
| 1 · Hook | 0–2.8 s | LNG tanker at sea, crop on "L N G", slow push and pan | Reuters | `Photo: Reuters` | Reuters licence |
| 2–3 | 2.8–10.8 s | "Here's why." on the dark map, fly-in to the Gulf, Strait of Hormuz hatched on "Hormuz" | Natural Earth | `Map: Natural Earth` | Public domain |
| 4 | 10.8–19.3 s | Gold routes from the US Gulf Coast to Egypt and to northwest Europe | Natural Earth | `Map: Natural Earth` | Public domain |
| 5 | 19.3–23.1 s | Two bars to scale: Europe 6.89 Mt, Egypt 0.68 Mt | Reuters/LSEG [6] | `Data: Reuters/LSEG` | — |
| 6 | 23.1–29.4 s | A tanker heading for Egypt turns north to Europe on "rerouted" | Natural Earth | `Map: Natural Earth` | Public domain |
| 7 · Egypt | 29.4–34.4 s | LNG import terminal, aerial | Energy Intelligence | `Photo: Energy Intelligence` | Energy Intelligence licence |
| 8 | 34.4–40.8 s | Calendar turns from 31 December 2026 to 1 January 2027 on "January" | Drawn | — | — |
| 9 | 40.8–43.8 s | End card: the Seal, sign-off, sources, credits | Drawn | — | — |
| Voice | 0–40.4 s | Karim's voiceover, eight lines | Own recording | — | Ceteris |
| Music | 0–43.8 s | "Everything In Its Right Place" (instrumental), ducked under the voice | Radiohead | `Music: Radiohead` (end card) | **Commercial track: see below** |
| Fonts | | Anton, Tinos | Google Fonts | — | SIL Open Font Licence |

Not used: portraits of political leaders, national flags, war or strike footage, company logos
(the brief's Reuters check on Cheniere, Venture Global and Golden Pass is still open).

## Before posting

- **Music rights.** "Everything In Its Right Place" is a commercial Radiohead recording.
  Instagram may mute a reel with it burned in, or block it in some regions, and business
  accounts can't use most commercial music. Either post with the track added from
  Instagram's own music library, or swap in a royalty-free bed: re-run
  `tools/make-music-bed.py` with the new file.
- **Photo licences.** Confirm the Reuters and Energy Intelligence photos are licensed for
  Ceteris's use (the brief's last check).
- **The Egypt photo.** Worth confirming it shows an Egyptian terminal: on screen it sits
  under "Egypt has lined up…", so viewers will read it as Egypt.

## Rebuilding the media in a new session

The voice, photos and music are git-ignored, because this repository is public and they are
personal or licensed. Re-upload them, then run:

```bash
HF_HUB_DISABLE_XET=1 python3 -I tools/transcribe-vo.py recording.m4a assets/audio/words.json medium.en
```

```bash
python3 -I tools/process-vo.py recording.m4a assets/audio/words.json assets/audio
```

```bash
tools/prepare-photos.sh reuters-lng-tanker.jpg energyintel-terminal.jpg
```

```bash
python3 -I tools/make-music-bed.py track.mp3 0.095 assets/audio/voice-timeline.json assets/audio/music-bed.wav
```

Then rebuild the compositions with `tools/build-reel.mjs` (its header has the command).

## How the sound is set

- **Voice:** transcribed with Whisper (medium.en). Denoised, lightly EQ'd and compressed,
  with about 1.8 s of long pauses shortened. No "umm"s were found. Levelled to -14 LUFS in the
  stereo mix (Instagram's reference), peaks at -1.5 dBTP. The picture is timed to the
  spoken words (`assets/audio/vo.json`).
- **Music:** starts 0.095 s into the track, so the opening riff is on the hook and a beat
  (122 BPM) lands on the cut to "Here's why.". It sits about 15 dB under the voice and rises
  gently in the pauses at 14–19 s and 22–24 s and under the end card, then fades out.
