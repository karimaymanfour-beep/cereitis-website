# Clip list: "Are defence stocks a cheat code for investors?"

Test cut 3, 44.2 s, 1080 × 1920, 30 fps. Three pictures in all: the hook shot (still a
placeholder), the Rheinmetall hall and the Booz Allen building. Everything else is drawn from
the brief's figures and the price data: the bars, both price charts, the flag-and-logo
diagram, the flow, the demand-versus-price ending and the end card.

## Price data

Both lines are real daily closes from Yahoo Finance (Rheinmetall `RHM.DE` on Xetra, Lockheed
`LMT` on the NYSE), from 2 January to the latest complete close, 1 December 2026. Each chart
says so on screen ("Xetra daily closes to 1 Dec, via Yahoo Finance"). 2 December was still
trading when the data was pulled, so it is left out. Re-run `tools/fetch-prices.py` after the
close to bring it in. How to rebuild: `data/README.md`.

What the data says about the brief's figures (both TO CONFIRM chips are gone):

| Brief | Data | Result |
| --- | --- | --- |
| Rheinmetall "about −60% from January peak" | Peak close €1,920 (19 Jan); latest close €766.20 (1 Dec): −60.1%. From the intraday high, €1,966 (19 Jan): −61.0% | Confirmed |
| Lockheed "$692 (2 March)" | $692.00 is the intraday high on 2 March, the year's highest. The highest close is $676.70, the same day | Confirmed as the intraday peak; the chart's marker says "intraday high $692" |
| Lockheed "4 Nov: −6.5%" (morning trading, Reuters) | −6.9% close to close | Consistent: the brief's figure is intraday |
| Rheinmetall 5 Nov "closed 13% lower" (editor's note, Reuters) | −16.1% close to close (€1,003.40 → €841.50) | **Doesn't match.** Not on screen: the marker says only "2nd outlook cut". Worth checking with Reuters before quoting it in the caption |
| Rheinmetall 11 Mar "fell over 7%" | −8.0% close to close | Consistent |

## Pictures (two or three a reel)

| Beat | Time | Picture | Treatment | On-screen credit | Licence to confirm |
| --- | --- | --- | --- | --- | --- |
| Hook | 0–2.9 s | Exchange ticker board: **placeholder, still needed** | Full frame, slow push | `Footage: [credit]` | Stock licence |
| Rheinmetall | 11.3–18.8 s | Rheinmetall hall with the company banner and a vehicle on display (supplied) | Full frame for the name, then dimmed behind the chart | `Photo: [credit]` | **Credit and licence needed** |
| Booz Allen | 25.5–32.2 s | Booz Allen Hamilton building with its lettering (supplied) | Band across the top, fading into navy | `Photo: [credit]` | **Credit and licence needed** |

The brief asks for no weapons in the footage and no vehicles "in combat or on exercises". The
hall photo shows a vehicle standing on display, not in use. Worth a look before posting.

Both photos are git-ignored (licensed, public repository). To rebuild them in a new session,
re-upload and run `tools/prepare-photos.sh` (arguments in the script).

## Logos and the flag

| Beat | What | Where |
| --- | --- | --- |
| Rheinmetall | Rheinmetall logo (official file, supplied) | White tile beside the name |
| Lockheed Martin | Lockheed Martin logo (official file, supplied) | Round badge beside the name |
| Booz Allen | Booz Allen logo (official file, supplied) | Cream card: the contractor in the diagram |
| Booz Allen | US flag | The customer in the diagram, in place of the "US Treasury" label, as asked. **The brief's list of things never to use includes flags.** The on-screen line still names the US Treasury |

Each logo appears on its own beat only. NATO, Reuters, MSCI and the exchanges stay as text.
The files are git-ignored too.

## Made in the project

| Beat | Time | What | Source on screen |
| --- | --- | --- | --- |
| The case | 2.9–11.3 s | "NATO allies: 5% of GDP by 2035"; two bars to scale, European defence stocks +450% vs MSCI Europe +40% | `Feb 2022 – Apr 2026, Reuters` |
| Rheinmetall | 11.3–18.8 s | 2026 closes with a price axis and gridlines; markers on 11 Mar (2026 guidance), 6 Aug (1st outlook cut) and 5 Nov (2nd outlook cut); the latest close tagged €766; on "down about sixty percent" a dashed line runs from the €1,920 January peak to the axis | `Xetra daily closes to 1 Dec, via Yahoo Finance` |
| Lockheed Martin | 18.8–25.5 s | 2026 closes with a price axis; markers on 2 Mar (intraday high $692) and 4 Nov (after the midterms); latest close tagged $599 | `NYSE daily closes to 1 Dec, via Yahoo Finance` |
| Booz Allen | 25.5–32.2 s | The flag and the Booz Allen card joined by a contract; on "cancelled" the contract is struck and the link snaps red; on "shares fell sharply" the Booz Allen card drops and dims, and a red arrow falls | — |
| Flow | 32.2–38.3 s | Budget → Contract → Delivery → Revenue, each box lighting on the spoken word; the elections line after | — |
| Ending | 38.3–41.2 s | Drawn, no footage. "Demand": Rheinmetall's order backlog, €56.7bn (Sep 2025) and €78bn (Sep 2026), from the brief's source [3]. "Share price": Rheinmetall's 2026 closes, €1,920 to €766. A ≠ between them, then "Strong demand ≠ a rising share price." | `Sources: Rheinmetall; Xetra closes to 1 Dec via Yahoo Finance` |
| End card | 41.2–44.2 s | Seal, sign-off, "Not investment advice", sources, "Data as of 2 December 2026" | — |

## Voiceover

ElevenLabs take (Kimo, v4), edited by `tools/process-vo.py`. Pauses are shortened, with the
script's [pause] beats kept at 0.3–0.45 s, and the take is sped up 1.12× with the pitch
unchanged. That's about 167 words a minute, the pace the brief's timing assumes. It's
levelled to -14 LUFS in the stereo mix. Nothing was cut from the script. The voice files are
git-ignored; rebuild them with `tools/transcribe-vo.py` and `tools/process-vo.py … 1.12`.

**AI voice:** turn on Instagram's "Label as made with AI" when posting, and keep the 🎙️ line
in the caption.

## Still to add

- The hook shot: an exchange ticker board (licensed stock).
- Credits and licences for the two photos.
- Music: licensed, instrumental, tense but sober (nothing that sounds like a war film).

## The brief's checks before posting

- [x] Rheinmetall 2026 closes: January peak and "−60%" (confirmed, −60.1% to 1 Dec).
- [x] Lockheed's 2 March peak ($692, intraday) and latest close.
- [ ] Rheinmetall 5 Nov: −13% (Reuters) vs −16.1% close to close. Settle it before the caption quotes a figure.
- [ ] Newer figure than "+450% to April 2026"? If not, the date label stays.
- [ ] "After the US midterms" only: no parties, winners or seat counts (already so on screen).
- [ ] "Not investment advice" on the end card (done) and in the caption.
- [ ] No "buy", "sell", "should" or forecasts in our own voice (none on screen).
- [ ] The flag on the Booz Allen beat, against the brief's "no flags" rule: keep or drop.
- [ ] Clip list with licences; date line matches the day prices were last checked.
