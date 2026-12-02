# Clip list: "The region's tourists fell away. Egypt's still grew."

Cut with voice and photos, 44.6 s, 1080 × 1920, 30 fps. The maps, the chart, the counters and
the end card are drawn in the project; music is still to come.

## Photos

| Beat | Time | Photo | Source | On-screen credit | Licence to confirm |
| --- | --- | --- | --- | --- | --- |
| Revenue | 26.9–33.0 s | The Central Bank of Egypt, framed on the left wing and the "CENTRAL BANK OF EGYPT" lettering, short of the national emblem (the brief: sources as text, not emblems) | Reuters | `Photo: Reuters` | Reuters licence |
| What to watch | 37.2–41.6 s | Ramses II in the Grand Egyptian Museum | Al Ahram | `Photo: Al Ahram` | Al Ahram licence |

Both are git-ignored (licensed, public repository). To rebuild them in a new session, re-upload
and run `tools/prepare-photos.sh <central-bank.jpg> <gem-ramses.webp>`.

## Made in the project

| Beat | Time | What | Source on screen |
| --- | --- | --- | --- |
| Hook | 0–4.3 s | Map of UN Tourism's Middle East region: neutral on frame 0, turns red east to west on "fewer tourists" with "MIDDLE EAST −22%", then Egypt turns gold with "EGYPT +3%" on "got more" | `Data: UN Tourism · Map: Natural Earth` |
| Map | 4.3–13.7 s | Picks up from the hook's last frame: the camera moves in on the Gulf as the red fades back to neutral. UAE, Bahrain, Kuwait, Jordan fade to grey with their figures as the voice names them; Egypt stays gold and pulses once. Label "Air passenger arrivals, Q2 2026 vs Q2 2025" on screen for the whole beat | `Data: World Bank (OAG) · Map: Natural Earth` |
| Chart | 13.7–20.0 s | Egypt's quarters: Q1 +16%, Q2 −7% (below the zero line), H1 +3% (outlined), each on the spoken word | `Source: UN Tourism` |
| Arrivals | 20.0–26.9 s | A globe centred on Egypt: 14 flight arcs (Europe, Russia, the Gulf, Asia, Africa, and over the horizon from the Americas and East Asia) land in Cairo, Hurghada and Sharm El Sheikh as the counter stops on 12.7m. The origins are illustrative: the brief gives no breakdown by market | `Map: Natural Earth · Routes illustrative` |
| Revenue | 26.9–33.0 s | Over the Nile footage: an odometer rolls to $18.4bn on "billion"; a gold bar fills as it counts, then its last slice (this year's growth, $1.7bn of $18.4bn, from +10.3% on $16.7bn) lights up as "+10.3%" is highlighted. No cash or banknotes | — |
| Hotels | 33.0–37.2 s | A map of Egypt where tower cranes go up, coast first, as the counter climbs to 185. The sites are illustrative tourism hubs: the brief does not say where the hotels are | `Map: Natural Earth · Locations illustrative` |
| End card | 41.6–44.6 s | Seal, sign-off, "Sources: UN Tourism, World Bank, CBE, IDSC", "Data as of 2 December 2026" | — |

Country shapes come from Natural Earth's de facto boundaries (Egypt's includes the Halaib
triangle); no border lines are drawn between countries.

The red in the hook is exactly the area the −22% covers: UN Tourism's Middle East region
(Bahrain, Egypt, Iraq, Jordan, Kuwait, Lebanon, Libya, Oman, Palestine, Qatar, Saudi Arabia,
Syria, UAE, Yemen). Morocco, Algeria, Tunisia and Sudan are in UN Tourism's Africa region,
and Iran, Turkey and Israel in other regions, so they stay neutral. Palestine is in the group
but Israel is not; both stay neutral so the map draws no line between them. The red is a
muted brick (#B5483B): the brand palette has no red, so it is kept to this one map.

## Voiceover

The ElevenLabs take (Andrew, 54 s) is edited by `tools/process-vo.py`:

- "One of Egypt's biggest sources of foreign currency." is cut, as the brief says to do first.
- Pauses shortened to 0.2–0.3 s; the script's [pause] beats keep 0.4–0.45 s.
- Sped up 1.2× with the pitch unchanged (about 169 words a minute, the pace the brief's
  timing assumes), levelled to -14 LUFS in the stereo mix.
- The take ends on "Does the gap hold?": it has no "Ceteris. All else is never equal.", so
  the end card runs without voice.

The voice files are git-ignored (licensed synthetic voice, public repository). To rebuild:

```bash
HF_HUB_DISABLE_XET=1 python3 -I tools/transcribe-vo.py elevenlabs.mp3 assets/audio/words.json medium.en
```

```bash
python3 -I tools/process-vo.py elevenlabs.mp3 assets/audio/words.json assets/audio 1.2
```

## Still to add

- Music: licensed, instrumental, sober. Send a track and it goes under the voice with the
  gas reel's ducking (`../2026-11-30-us-gas-egypt-europe/tools/make-music-bed.py`).
- Licences for the Reuters and Al Ahram photos.

## The brief's checks before posting

- [ ] Confirm "185 hotels" on the IDSC page (source 4).
- [ ] Check for newer UN Tourism or IDSC data; update beats 1, 3, 4 and the date line if so.
- [ ] Clip list with licences for every shot (this table, filled in).
