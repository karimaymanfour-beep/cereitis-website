# Clip list: "Nvidia after Jensen Huang"

Test cut 1: 40.0 s, 1080 × 1920, 30 fps, no voiceover and **no music yet** (see "Sound"). Ten
cards of text and charts, as the brief asks. The one photo is Jensen Huang's, on the hook only.

The Nvidia price line runs along the bottom of cards 1 to 8 and moves forward with each card's
date. Each event becomes a gold dot with the brief's label, and the points already passed stay as
small grey dots. Card 5 draws the revenue bars above the line. Card 9 replaces the line with the
four "below 2026 high" bars. Card 10 is the end card.

The whole of `compositions/` is written by `tools/build-reel.mjs`. Make copy and timing changes
there and re-run it; don't edit the HTML by hand. The build refuses:

- any on-screen line that isn't in the brief, apart from four listed chart labels built from it;
- any of the house's banned words;
- any price or percentage on screen that the closes don't confirm.

How to rebuild:

```bash
python3 -I tools/fetch-prices.py
```

```bash
python3 -I tools/prepare-assets.py <huang.jpg> <modnet.onnx> <nvidia-logo-white.svg>
```

```bash
node tools/build-reel.mjs
```

The arguments of `prepare-assets.py` are listed in its docstring. The prices, the photo, the
wordmark and the renders are git-ignored: Yahoo's data, a licensed photo and a trademark in a
public repository.

## Price data

The line is Nvidia's real Nasdaq daily close for every trading day from 6 October to 4 December
2026: 42 closes, from Yahoo Finance (`NVDA`, Nasdaq Global Select). The chart says so on screen:
"Nasdaq daily closes, via Yahoo Finance". It stops at the brief's "Data as of 4 December 2026"
even when newer closes are in the file.

Every figure the brief puts on screen matches the closes:

| Brief | Data | Result |
| --- | --- | --- |
| Record close $239.24, 6 Oct | $239.24 | Confirmed |
| 6 Nov close $186.64 | $186.64 | Confirmed |
| 20 Nov low $125.53 | $125.53, the lowest close since 6 Oct | Confirmed |
| 23 Nov: about 165, +31.5% in a day | $165.05, +31.48% | Confirmed |
| 1, 2, 3 Dec: $156.67, $151.72, $150.57 | Same | Confirmed |
| 4 Dec close $138.81, −7.8% | $138.81, −7.81% | Confirmed |
| −26% (4 Dec against 6 Nov) | −25.63% | Confirmed |
| Nvidia −47.5% below its 2026 high at 20 Nov | −47.53% | Confirmed |
| Chip index −42.5% | PHLX Semiconductor (`^SOX`): high 14,634.72 on 22 Jun, 8,408.59 on 20 Nov, −42.54% | Confirmed |
| Nasdaq-100 −19.8% | `^NDX`: −19.84% | Confirmed |
| S&P 500 (SPDR ETF) −11.4% | `SPY`: −11.46%, which rounds to −11.5% | **Check.** The brief's figure is truncated. It stays −11.4% on screen (facts are fixed); change it to −11.5% if you prefer rounding |

The closes the brief left "from Nasdaq" are drawn from the data and are not labelled with
prices: 29 Oct $213.66, 9 Nov $178.67, 12 Nov $166.19, 17 Nov $155.46.

## Cards

| Card | Time | On screen | Visual |
| --- | --- | --- | --- |
| 1 · Hook (and cover) | 0–3 s | "Nvidia stock since Huang admitted the affair", "−26%", then "About $1.1 trillion of market value" and "6 Nov close $186.64 → 4 Dec close $138.81" | Huang's photo left, looking into the frame. The line is drawn to 6 Nov (marked "6 Nov $186.64"), then draws on to 4 Dec while −26% counts down from 0, and rewinds to 29 Oct. The cover frame is at 2.1 s, once −26% has landed |
| 2 | 3–7.5 s | 29 Oct · "New York Times:" "US officials link a woman close to Huang to China's Ministry of State Security". Small: Megaspeed, and its denial | The head sits on 29 Oct: "NYT report" |
| 3 | 7.5–11.5 s | 8 Nov · the board's investigation · "Huang admits an affair". Small: the board's "no reason to believe" | The line moves to 9 Nov, the first trading day after the statement: "Board investigation" |
| 4 | 11.5–15 s | 12 Nov · "Huang resigns after 33 years" · "CFO Colette Kress becomes interim CEO" | To 12 Nov: "Huang resigns" |
| 5 | 15–19 s | 17 Nov · "The business didn't slow: revenue $115.8bn, +103% in a year". Small: "Quarter ended 25 October" | Chart 2: two bars, Q3 fiscal 2026 $57.0bn (grey) and Q3 fiscal 2027 $115.8bn (gold), "Source: Nvidia results, 17 Nov". The line moves to 17 Nov: "Results" |
| 6 | 19–23 s | 20 Nov low $125.53 · 23 Nov board reinstates Huang · +31.5% in one day. Small: the board's "input from senior levels" | The line falls to the low ("Low $125.53"), then makes one steep jump to 23 Nov ("Reinstated +31.5%"). The low stays labelled, dimmed |
| 7 | 23–28 s | 1–3 Dec · "Closed-door House interview" · "Senate, under oath:" and the quote in italics behind a brass rule, attributed "Jensen Huang". Small: "Senate Banking Committee, 3 December" | To 1 Dec ("House interview $156.67"), then edging down to 3 Dec ("Senate hearing $150.57") as "Senate, under oath" comes in |
| 8 | 28–32 s | 4 Dec · −7.8% in a day, about $281bn · "Quarterly report delayed: 'material weaknesses' in internal controls". Small: the late-filing notice | To 4 Dec ("Filing delayed $138.81"). A dashed line at the record close draws across, the gap below it shades in grey, labelled "42% below the record close" |
| 9 | 32–36 s | "Not only Huang" · "Chip stocks fell too, on doubts over AI spending". Small: "Distance from 2026 high close, 20 November" | The line goes; chart 3 takes its place: Nvidia −47.5% (gold), chip index −42.5%, Nasdaq-100 −19.8%, S&P 500 −11.4% (grey). "Source: Nasdaq data · Nvidia: our calculation" |
| 10 · End card | 36–40 s | "What's next" · "Quarterly report due by 9 Dec" · "Senate hearing with Commerce Secretary Lutnick, 17 Dec" | Cream ground floods in from the bottom. Logo, slogan, "Follow us for more · DM us to write for us". Sources, "Data as of 4 December 2026", the photo and data credits |

Text comes in word by word in reading order, one line at a time, and each card's words leave
together in its last 0.3 s, so the cuts land between cards. Gold marks the line, the current
event, the dates and the key figures; everything else is cream or grey.

## Where the screen departs from the brief or the style guide

Every on-screen line is the brief's own. These are layout and timing choices:

- **Timing.** Card 2 runs 4.5 s, taking half a second from card 4, which has no small text. Card 2
  is the longest card, at 17 words plus two lines of small text. Cards 3 and 4 start half a
  second later than the brief's table; everything from card 5 on is on the brief's times.
- **Word count.** Card 2's main text is 17 words and card 7's is 16, against the brief's 15. Both
  are the brief's own wording, kept as written.
- **Lines on screen.** Most cards show more than the style guide's two lines at once, since the
  brief's card text needs them.
- **The hook names Huang.** The style guide says no names in the hook; the brief's hook names him
  and shows him.
- **The photo is toned**, as on the France reel's headshots, in the neutral navy-to-cream ramp.
  The brief allows one accent colour, so gold stays for the line and the figures. The style
  guide otherwise asks for natural colour.
- **Chart labels.** Labels carry prices only where the brief gives them; 23 Nov shows "+31.5%"
  (the brief: "about 165 (+31.5% on the day)"). 6 Nov is marked on the hook, as the brief asks.
- **"42% below the record close"** on card 8 is from the brief's chart data note ("Against the 6
  Oct record (239.24) the fall is 42%").
- **Highlights.** Key figures are set in gold rather than under the gold marker band, to keep the
  brief's one accent colour.
- **Tag.** "Explainer". Change it to "Breaking news" in the build's chrome if you prefer.
- **The Nvidia wordmark** is the letters of Nvidia's logo only (no eye mark, no ®), in cream,
  beside the price line. The brief allows "a small Nvidia wordmark".

## Sound

There is no music in this cut, so the file is silent; the brief asks for music only. Either:

- send a track (low, steady instrumental, light tension, no lyrics). Save it as
  `assets/audio/music-bed.wav` and re-run the build, which adds it on its own. I can also move
  the card cuts onto its beat;
- or add music in Instagram when posting, from its licensed library. The cards are cut at 3, 7.5,
  11.5, 15, 19, 23, 28, 32 and 36 s.

## Photo, wordmark and data

| What | Source | Author | Licence |
| --- | --- | --- | --- |
| Jensen Huang, hook only | [`Jensen Huang Stanford 2026-04-30 010 (cropped).jpg`](https://commons.wikimedia.org/wiki/File:Jensen_Huang_Stanford_2026-04-30_010_(cropped).jpg), Stanford University, 30 April 2026 | Anders Eidesvik | CC BY-SA 4.0 |
| Nvidia wordmark | [`NVIDIA logo white.svg`](https://commons.wikimedia.org/wiki/File:NVIDIA_logo_white.svg), letters only | Nvidia | Apache 2.0, trademarked |
| Daily closes: NVDA, ^SOX, ^NDX, SPY | Yahoo Finance (Nasdaq closes for NVDA) | | Not republished: git-ignored |

The photo is cut out of its background (MODNet), faded where the picture ends, and toned. It is
credited on the end card, with the price data.

## The brief's checklist

- [x] 40 seconds, 10 cards. Main text: 15 words or fewer, except cards 2 (17) and 7 (16), as the
  brief writes them.
- [x] Chart 1 drawn from Nasdaq daily closes; the labelled points match the chart data table.
- [ ] Chart 3 checked on Nasdaq: chip index and Nasdaq-100 match the closes; the S&P 500 ETF is
  −11.46% (see above).
- [ ] On posting day, check for new events: the quarterly report (due by 9 December), any new
  congressional hearing, the 17 December Senate hearing. If anything changes, update card 10,
  the caption and "Data as of".
- [x] The New York Times claim on card 2 is attributed, with Megaspeed's denial on the same card.
- [x] No names on screen apart from Huang, Kress and Lutnick. One licensed photo, of Huang.
- [x] None of the house's banned words. The build refuses them.
- [x] No buy or sell language and no price predictions.
- [x] Sources line and "Data as of 4 December 2026" on the end card. Still to do: put them in the
  caption too (the brief's caption already has them).
- [x] No AI voice and no AI-generated visuals, so no AI label is needed.
- [ ] Music (see "Sound").
