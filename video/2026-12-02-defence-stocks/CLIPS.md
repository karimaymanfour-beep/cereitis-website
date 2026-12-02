# Clip list: "Are defence stocks a cheat code for investors?"

Test cut 5, 44.2 s, 1080 × 1920, 30 fps. Every beat is drawn from the brief's figures and the
price data: the bars, both price charts, the flag-and-logo diagram, the flow, the
demand-versus-price ending and the end card. Four photos sit behind them as bands across the
top of their beats, fading into the navy, and a fifth opens the reel behind the question.

Look: one colour throughout. The logos are cream marks (no tiles), the flag is drawn in cream
on navy, the contract is a cream outline, and the key words and figures get the brand's gold
highlight band, swept in on the spoken word.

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

## Photos

Each is a band at the top of its beat (1080 × 780; the hook's 1080 × 1100), graded cooler, darker and less saturated
(a HyperFrames media treatment) and faded into the navy. There are no credits on the beats any
more, as asked: they move to the end card's "Photos:" line, which needs filling in.

| Beat | Time | Photo | Credit (end card) | Licence to confirm |
| --- | --- | --- | --- | --- |
| Hook (and cover) | 0–2.9 s | Rheinmetall's chief executive Armin Papperger (centre) with the German and French defence ministers, Boris Pistorius (left) and Sébastien Lecornu (right), in front of a tank (supplied). A 1080 × 1100 band framed on the three of them | Alternatives Économiques | **needed** |
| The case | 2.9–11.3 s | NATO council hall (supplied) | **needed** | **needed** |
| Rheinmetall | 11.3–18.8 s | Rheinmetall hall with the company banner and a vehicle on display (supplied) | **needed** | **needed** |
| Lockheed Martin | 18.8–25.5 s | Lockheed Martin Aeronautics sign (supplied) | **needed** | **needed** |
| Booz Allen | 25.5–32.2 s | Booz Allen Hamilton building with its lettering (supplied) | **needed** | **needed** |

Against the brief:

- The hook, which is also the cover frame, shows two defence ministers and a tank. Political
  leaders are on the brief's list of things never to use, and the hook's footage notes say
  to avoid weapons.
- The NATO hall shows NATO emblems, a row of flags and the leaders at the table. All three are
  on the brief's list of things never to use. It is kept as supplied; the lower half, where
  the table is, fades into the navy.
- The hall photo shows a vehicle standing on display, not in use. The brief asks for no weapons
  and no vehicles "in combat or on exercises".
- That is five pictures, above the two or three a reel the house rule allows. Four of them
  only sit behind drawn beats; the hook is the one that carries its beat.

All photos are git-ignored (licensed, public repository). To rebuild them in a new session,
re-upload and run `tools/prepare-photos.sh` (arguments in the script).

## Logos and the flag

| Beat | What |
| --- | --- |
| Rheinmetall | Rheinmetall mark in cream beside the name (the official file, recoloured; the dark-blue half at 72%) |
| Lockheed Martin | Lockheed Martin star in cream beside the name (the official file, recoloured, without the blue disc) |
| Booz Allen | Booz Allen wordmark in cream inside a cream outline box: the contractor in the diagram |
| Booz Allen | The US flag, drawn in cream on navy (13 stripes, 50 stars): the customer in the diagram, in place of the "US Treasury" label, as asked. **The brief's list of things never to use includes flags.** The on-screen line still names the US Treasury |

Each logo appears on its own beat only. NATO, Reuters, MSCI and the exchanges stay as text.
`tools/make-logos.py` makes the cream versions from the official files (git-ignored too).

## Made in the project

| Beat | Time | What | Source on screen |
| --- | --- | --- | --- |
| The case | 2.9–11.3 s | Over the NATO hall: "NATO allies: 5% of GDP by 2035" (5% of GDP highlighted); two bars to scale, European defence stocks +450% vs MSCI Europe +40% | `Feb 2022 – Apr 2026, Reuters` |
| Rheinmetall | 11.3–18.8 s | Under the hall photo: the cream mark and name, then 2026 closes with a price axis and gridlines; markers on 11 Mar (2026 guidance), 6 Aug (1st outlook cut) and 5 Nov (2nd outlook cut); the latest close tagged €766; on "down about sixty percent" a dashed line runs from the €1,920 January peak to the axis | `Xetra daily closes to 1 Dec, via Yahoo Finance` |
| Lockheed Martin | 18.8–25.5 s | Under the sign photo: the cream star and name, then 2026 closes with a price axis; markers on 2 Mar (intraday high $692) and 4 Nov (after the midterms); latest close tagged $599 | `NYSE daily closes to 1 Dec, via Yahoo Finance` |
| Booz Allen | 25.5–32.2 s | Under the building: the flag and the Booz Allen box joined by gold links and an outline contract; on "cancelled" a gold line strikes the contract out and the links break and turn grey; on "shares fell sharply" the Booz Allen box drops and dims and an outline arrow falls | — |
| Flow | 32.2–38.3 s | Budget → Contract → Delivery → Revenue, each box lighting on the spoken word; the elections line after | — |
| Ending | 38.3–41.2 s | Drawn, no footage. "Demand": Rheinmetall's order backlog, €56.7bn (Sep 2025) and €78bn (Sep 2026), from the brief's source [3]. "Share price": Rheinmetall's 2026 closes as a cream line, €1,920 to €766. A ≠ between them, then "Strong demand ≠ a rising share price." | `Sources: Rheinmetall; Xetra closes to 1 Dec via Yahoo Finance` |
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

- Credits for four photos (the hook's, Alternatives Économiques, is on the end card) and
  licences for all five.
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
