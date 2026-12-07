"""Pull the 2026 daily closes the charts are drawn from, via Yahoo Finance.

    python3 -I tools/fetch-prices.py            (from this reel's folder)

Writes data/<name>.csv as Date,Close (ISO dates), one file per series:
  nvda.csv   Nvidia (NVDA), Nasdaq Global Select closes      chart 1 (the price line), chart 3
  sox.csv    PHLX Semiconductor index (^SOX), the chip index chart 3 (check only)
  ndx.csv    Nasdaq-100 (^NDX)                               chart 3 (check only)
  spy.csv    SPDR S&P 500 ETF (SPY), the brief's S&P 500     chart 3 (check only)

The reel's data stop at the brief's "Data as of 4 December 2026": the build ignores any later
close. A session that is still trading is left out here, as in the defence reel.
The CSVs are git-ignored (Yahoo's data isn't ours to republish); this script rebuilds them.
The environment must allow query1.finance.yahoo.com.
"""
import datetime
import json
import os
import ssl
import sys
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
SERIES = [("NVDA", "nvda.csv"), ("^SOX", "sox.csv"), ("^NDX", "ndx.csv"), ("SPY", "spy.csv")]
START = datetime.datetime(2026, 1, 1, tzinfo=datetime.UTC)
SETTLE = 20 * 60  # Yahoo marks a session's close as settled a little after the bell


def fetch(sym):
    p1, p2 = int(START.timestamp()), int(datetime.datetime.now(datetime.UTC).timestamp()) + 86400
    q = urllib.request.quote(sym)
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{q}?period1={p1}&period2={p2}&interval=1d&events=history"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))
    with urllib.request.urlopen(req, context=ctx, timeout=30) as r:
        return json.load(r)["chart"]["result"][0]


def main():
    os.makedirs(OUT, exist_ok=True)
    now = datetime.datetime.now(datetime.UTC).timestamp()
    for sym, name in SERIES:
        r = fetch(sym)
        meta, q = r["meta"], r["indicators"]["quote"][0]
        off = meta["gmtoffset"]
        # the current (or next) regular session: its date, and when its close settles
        period = meta["currentTradingPeriod"]["regular"]
        session_day = datetime.datetime.fromtimestamp(period["start"] + off, datetime.UTC).date()
        rows = []
        for i, t in enumerate(r["timestamp"]):
            if q["close"][i] is None:
                continue
            d = datetime.datetime.fromtimestamp(t + off, datetime.UTC).date()
            if d == session_day and now < period["end"] + SETTLE:
                print(f"{sym}: {d} is still trading; left out", file=sys.stderr)
                continue
            rows.append(f"{d.isoformat()},{q['close'][i]:.2f}")
        with open(os.path.join(OUT, name), "w") as f:
            f.write("Date,Close\n" + "\n".join(rows) + "\n")
        print(f"{sym:5} ({meta.get('fullExchangeName')}, {meta.get('currency')}): {len(rows)} closes, {rows[0][:10]} to {rows[-1][:10]}")


if __name__ == "__main__":
    main()
