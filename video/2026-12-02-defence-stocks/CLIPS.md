# Clip list: "Are defence stocks a cheat code for investors?"

Test cut, 44.2 s, 1080 × 1920, 30 fps. Three footage shots in all (two hook cuts and the
ending); everything else is drawn: the bars, both price charts, the Booz Allen diagram, the
flow and the end card. Placeholders remain for the three shots, the logos and the price data.

## Price data needed (before export)

The two price lines are **placeholder sketches** through the brief's event dates. They are
dashed, grey and labelled "Placeholder sketch · awaiting Xetra/NYSE data", with no price axis.
They are not prices. "about −60%" and "$692" carry a TO CONFIRM chip, as the brief asks.

Stooq, the free source tried first, blocks automated downloads with a browser check, so the
closes have to come from you: Rheinmetall from boerse-frankfurt.de (venue Xetra, Price history,
CSV); Lockheed Martin from finance.yahoo.com (Historical data, Download), or NYSE data if
you have it. Put the exchange's daily closes in `data/` and re-run `node tools/build-reel.mjs` (format in
`data/README.md`):

- `rheinmetall-xetra-2026.csv`: Deutsche Börse Xetra closes, EUR
- `lockheed-nyse-2026.csv`: NYSE closes, USD

The build then draws the real lines with a price axis, checks "about −60%" (latest close against
the January peak) and "$692 (2 March)" (the 2026 peak), and drops each chip only if its figure
matches.

## Footage needed (licensed stock or company media, licence checked)

| Beat | Time | What | Avoid |
| --- | --- | --- | --- |
| Hook | 0–2.9 s | Two fast cuts, about 1.5 s each: an exchange ticker board, then a factory hall | Weapons, explosions, soldiers |
| Ending | 38.3–41.2 s | A trading screen, calm | Anything that reads as a forecast |

Never: combat or war footage, weapons being fired, soldiers in action, political leaders, flags,
NATO emblems.

## Logos (optional, official files only)

Rheinmetall (9–17 s), Lockheed Martin (17–24 s), Booz Allen Hamilton (24–30 s), each on its
own beat only. Each beat has a marked slot beside its company name. NATO, Reuters, MSCI
and the exchanges stay as text.

## Made in the project

| Beat | Time | What | Source on screen |
| --- | --- | --- | --- |
| The case | 2.9–11.3 s | "NATO allies: 5% of GDP by 2035"; two bars to scale, European defence stocks +450% vs MSCI Europe +40% | `Feb 2022 – Apr 2026, Reuters` |
| Rheinmetall | 11.3–18.8 s | 2026 price line with markers on 11 Mar (2026 guidance), 6 Aug (1st outlook cut) and 5 Nov (2nd cut · −13%); backlog, outlook cuts and −60% lines on the spoken words | `Source: Deutsche Börse (Xetra), daily closes` |
| Lockheed Martin | 18.8–25.5 s | 2026 price line with markers on 2 Mar (2026 peak) and 4 Nov (after the midterms); peak, Q1 and midterms lines | `Source: NYSE, daily closes` |
| Booz Allen | 25.5–32.2 s | "US Treasury" and "Booz Allen" as two nodes joined by a contract; on "cancelled" the contract is struck and the link snaps red; on "shares fall sharply" the Booz Allen node dims and a red arrow drops. No footage | — |
| Flow | 32.2–38.3 s | Budget → Contract → Delivery → Revenue, each box lighting on the spoken word; the elections line after | — |
| Ending | 38.3–41.2 s | "Strong demand ≠ a rising share price." | — |
| End card | 41.2–44.2 s | Seal, sign-off, "Not investment advice", sources, "Data as of 2 December 2026" | — |

## Voiceover

ElevenLabs take (Kimo, v4), edited by `tools/process-vo.py`: pauses shortened (the script's
[pause] beats keep 0.3–0.45 s) and the take sped up 1.12× with the pitch unchanged. That's
about 167 words a minute, the pace the brief's timing assumes. It's levelled to -14 LUFS in the
stereo mix. Nothing was cut from the script. The voice files are git-ignored; rebuild them with
`tools/transcribe-vo.py` and `tools/process-vo.py … 1.12`.

**AI voice:** turn on Instagram's "Label as made with AI" when posting, and keep the 🎙️ line
in the caption.

## Still to add

- Music: licensed, instrumental, tense but sober (nothing that sounds like a war film).
- The footage and (optionally) the logos above, with source and licence.

## The brief's checks before posting

- [ ] Rheinmetall 2026 closes from Deutsche Börse: confirm the January peak and the "−60%" tag.
- [ ] Lockheed's 2 March peak ($692) and latest close from NYSE data.
- [ ] Newer figure than "+450% to April 2026"? If not, the date label stays.
- [ ] "After the US midterms" only: no parties, winners or seat counts (already so on screen).
- [ ] "Not investment advice" on the end card (done) and in the caption.
- [ ] No "buy", "sell", "should" or forecasts in our own voice (none on screen).
- [ ] Clip list with licences; date line matches the day prices were last checked.
