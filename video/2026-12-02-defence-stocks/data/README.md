# Price data for the two line charts

The charts are drawn from daily prices in this folder, as CSV with the header
`Date,Close,High` and ISO dates:

| File | Series | Currency |
| --- | --- | --- |
| `rheinmetall-xetra-2026.csv` | Rheinmetall on Xetra (Yahoo symbol `RHM.DE`), 2 Jan 2026 to the latest close | EUR |
| `lockheed-nyse-2026.csv` | Lockheed Martin on the NYSE (Yahoo symbol `LMT`), 2 Jan 2026 to the latest close | USD |

The files are git-ignored: Yahoo Finance's data isn't ours to republish. To rebuild them, run
these from the reel's folder (the environment allows `query1.finance.yahoo.com`):

```bash
python3 -I tools/fetch-prices.py
```

```bash
node tools/build-reel.mjs
```

`fetch-prices.py` leaves out a session that is still trading, so the lines always end on a
complete close: the charts are labelled "daily closes to [date]". Run it after Xetra
(17:30 CET) and the NYSE (16:00 New York) have closed to bring both lines up to the day.

The build checks the brief's figures against the data and prints what it found:

- "about −60% from January peak": the latest close against the January peak close.
- "$692 (2 March)": the High column. $692 is Lockheed's intraday high on 2 March and the
  year's highest; its highest close is $676.70, the same day.

A figure that doesn't match gets a TO CONFIRM chip on screen.
