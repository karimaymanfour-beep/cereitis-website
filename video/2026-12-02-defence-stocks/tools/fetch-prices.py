"""Pull the 2026 daily prices for the two price lines from Yahoo Finance.

    python3 -I tools/fetch-prices.py            (from this reel's folder)

Writes data/rheinmetall-xetra-2026.csv (RHM.DE, Xetra, EUR) and data/lockheed-nyse-2026.csv
(LMT, NYSE, USD) as Date,Close,High. A session that is still trading (or hasn't settled its
close yet) is left out: the charts are labelled "daily closes", so they end on the latest
complete close. Re-run after the markets close to bring the lines up to date, then re-run
tools/build-reel.mjs.

The CSVs are git-ignored (Yahoo's data isn't ours to republish); this script rebuilds them.
"""
import datetime
import json
import os
import ssl
import sys
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
SERIES = [("RHM.DE", "rheinmetall-xetra-2026.csv"), ("LMT", "lockheed-nyse-2026.csv")]
START = datetime.datetime(2026, 1, 1, tzinfo=datetime.UTC)
# Yahoo marks a session's close as settled a little after the bell.
SETTLE = 20 * 60


def fetch(sym):
    p1, p2 = int(START.timestamp()), int(datetime.datetime.now(datetime.UTC).timestamp()) + 86400
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?period1={p1}&period2={p2}&interval=1d&events=history"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))
    with urllib.request.urlopen(req, context=ctx, timeout=30) as r:
        return json.load(r)["chart"]["result"][0]


def main():
    now = datetime.datetime.now(datetime.UTC).timestamp()
    for sym, name in SERIES:
        r = fetch(sym)
        meta, q = r["meta"], r["indicators"]["quote"][0]
        off = meta["gmtoffset"]
        session_end = meta["currentTradingPeriod"]["regular"]["end"]
        today = datetime.datetime.fromtimestamp(meta["regularMarketTime"] + off, datetime.UTC).date()
        rows = []
        for i, t in enumerate(r["timestamp"]):
            if q["close"][i] is None:
                continue
            d = datetime.datetime.fromtimestamp(t + off, datetime.UTC).date()
            if d == today and now < session_end + SETTLE:
                print(f"{sym}: {d} is still trading (last {q['close'][i]:.2f}); left out", file=sys.stderr)
                continue
            rows.append(f"{d.isoformat()},{q['close'][i]:.2f},{q['high'][i]:.2f}")
        with open(os.path.join(OUT, name), "w") as f:
            f.write("Date,Close,High\n" + "\n".join(rows) + "\n")
        print(f"{sym} ({meta.get('fullExchangeName')}, {meta.get('currency')}): {len(rows)} closes, {rows[0][:10]} to {rows[-1][:10]}, last close {rows[-1].split(',')[1]}")


if __name__ == "__main__":
    main()
