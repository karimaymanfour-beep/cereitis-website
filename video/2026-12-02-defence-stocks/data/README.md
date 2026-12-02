# Price data for the two line charts

Drop the exchange's daily closes here as CSV (header `Date,Close`, ISO dates), then re-run
`node tools/build-reel.mjs`:

| File | Source | Currency |
| --- | --- | --- |
| `rheinmetall-xetra-2026.csv` | Deutsche Börse, Xetra daily closes, 2 Jan 2026 to the latest close | EUR |
| `lockheed-nyse-2026.csv` | NYSE daily closes, 2 Jan 2026 to the latest close | USD |

The build checks the brief's figures against the data: Rheinmetall's latest close against its
January peak ("about −60%"), and Lockheed's 2026 peak ("$692 (2 March)"). A figure that matches
loses its TO CONFIRM chip; one that doesn't keeps it, and the build prints the numbers.
