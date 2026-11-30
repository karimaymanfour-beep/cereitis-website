/**
 * Symbols for the TradingView widgets on /markets and the home page ticker.
 *
 * Format: 'EXCHANGE:SYMBOL' as used on tradingview.com. Every symbol below was
 * checked in TradingView's free widgets (30 November 2026). Symbols marked
 * "CFD" are broker price feeds that track the index closely, used where the
 * index itself isn't available in free widgets. See the README ("Markets")
 * for the symbols that were tested and dropped.
 */

export interface MarketSymbol {
  /** TradingView symbol, e.g. 'EGX:EGX30'. */
  s: string;
  /** Display name. */
  d: string;
}

/** Ticker tape: top of /markets and the home page snapshot. */
export const TICKER: MarketSymbol[] = [
  { s: 'FOREXCOM:SPXUSD', d: 'S&P 500' }, // CFD
  { s: 'FOREXCOM:NSXUSD', d: 'Nasdaq 100' }, // CFD
  { s: 'FOREXCOM:DJI', d: 'Dow Jones' }, // CFD
  { s: 'STOXX:SX5E', d: 'Euro Stoxx 50' },
  { s: 'EURONEXT:PX1', d: 'CAC 40' },
  { s: 'XETR:DAX', d: 'DAX' },
  { s: 'FOREXCOM:UKXGBP', d: 'FTSE 100' }, // CFD (TVC:UKX and LSE:UKX are not available)
  { s: 'INDEX:NKY', d: 'Nikkei 225' },
  { s: 'HSI:HSI', d: 'Hang Seng' },
  { s: 'SSE:000001', d: 'Shanghai Composite' },
  { s: 'EGX:EGX30', d: 'EGX 30 (Egypt)' },
  // TASI itself is not available in free widgets; this US-listed ETF tracks MSCI Saudi Arabia (in USD).
  { s: 'AMEX:KSA', d: 'Saudi Arabia (MSCI ETF)' },
  { s: 'FX:EURUSD', d: 'EUR/USD' },
  { s: 'FX_IDC:USDEGP', d: 'USD/EGP' },
  { s: 'TVC:UKOIL', d: 'Brent crude' },
  { s: 'TVC:GOLD', d: 'Gold' },
];

/** One market overview per region on /markets (or all as tabs). */
export const REGION_TABS: { title: string; symbols: MarketSymbol[] }[] = [
  {
    title: 'Americas',
    symbols: [
      { s: 'FOREXCOM:SPXUSD', d: 'S&P 500' },
      { s: 'FOREXCOM:NSXUSD', d: 'Nasdaq 100' },
      { s: 'FOREXCOM:DJI', d: 'Dow Jones' },
      { s: 'TSX:TSX', d: 'S&P/TSX Composite' },
      { s: 'BMFBOVESPA:IBOV', d: 'Bovespa' },
      { s: 'INDEX:ME', d: 'S&P/BMV IPC (Mexico)' },
    ],
  },
  {
    title: 'Europe',
    symbols: [
      { s: 'STOXX:SX5E', d: 'Euro Stoxx 50' },
      { s: 'XETR:DAX', d: 'DAX' },
      { s: 'EURONEXT:PX1', d: 'CAC 40' },
      { s: 'FOREXCOM:UKXGBP', d: 'FTSE 100' }, // CFD
      { s: 'BME:IBC', d: 'IBEX 35' },
      { s: 'INDEX:FTSEMIB', d: 'FTSE MIB' },
    ],
  },
  {
    title: 'Asia-Pacific',
    symbols: [
      { s: 'INDEX:NKY', d: 'Nikkei 225' },
      { s: 'HSI:HSI', d: 'Hang Seng' },
      { s: 'SSE:000001', d: 'Shanghai Composite' },
      { s: 'BSE:SENSEX', d: 'BSE Sensex (India)' }, // Nifty 50 is not available
      { s: 'FOREXCOM:AUS200', d: 'ASX 200' }, // CFD
    ],
  },
  {
    title: 'Middle East & Africa',
    symbols: [
      { s: 'EGX:EGX30', d: 'EGX 30 (Egypt)' },
      { s: 'EGX:EGX70EWI', d: 'EGX 70 EWI (Egypt)' },
      { s: 'EGX:EGX100EWI', d: 'EGX 100 EWI (Egypt)' },
      { s: 'CSEMA:MASI', d: 'MASI (Morocco)' },
      // Gulf, Turkish and South African indices are not available in free widgets.
      // These US-listed iShares MSCI country ETFs (priced in USD) stand in for them.
      { s: 'AMEX:KSA', d: 'Saudi Arabia (MSCI ETF, USD)' },
      { s: 'NASDAQ:UAE', d: 'UAE (MSCI ETF, USD)' },
      { s: 'NASDAQ:QAT', d: 'Qatar (MSCI ETF, USD)' },
      { s: 'AMEX:KWT', d: 'Kuwait (MSCI ETF, USD)' },
      { s: 'NASDAQ:TUR', d: 'Türkiye (MSCI ETF, USD)' },
      { s: 'AMEX:EZA', d: 'South Africa (MSCI ETF, USD)' },
    ],
  },
];

/** Commodities most relevant to Egypt's economy, plus key currencies. */
export const COMMODITIES: { name: string; symbols: { name: string; displayName: string }[] }[] = [
  {
    name: 'Energy',
    symbols: [
      { name: 'TVC:UKOIL', displayName: 'Brent crude' },
      { name: 'TVC:USOIL', displayName: 'WTI crude' },
      { name: 'OANDA:NATGASUSD', displayName: 'Natural gas (Henry Hub)' }, // CFD
    ],
  },
  {
    name: 'Metals & agriculture',
    symbols: [
      { name: 'TVC:GOLD', displayName: 'Gold' },
      { name: 'TVC:SILVER', displayName: 'Silver' },
      { name: 'OANDA:WHEATUSD', displayName: 'Wheat (USD/bushel)' }, // CFD
      { name: 'OANDA:CORNUSD', displayName: 'Corn (USD/bushel)' }, // CFD
    ],
  },
  {
    name: 'Currencies',
    symbols: [
      { name: 'FX_IDC:USDEGP', displayName: 'USD/EGP' },
      { name: 'FX_IDC:EUREGP', displayName: 'EUR/EGP' },
      { name: 'FX:EURUSD', displayName: 'EUR/USD' },
      { name: 'FX_IDC:USDSAR', displayName: 'USD/SAR' },
      { name: 'FX_IDC:USDAED', displayName: 'USD/AED' },
      { name: 'FX_IDC:USDTRY', displayName: 'USD/TRY' },
      { name: 'FX_IDC:USDMAD', displayName: 'USD/MAD' },
    ],
  },
];

/** Currencies in the forex cross-rates table. */
export const CROSS_RATE_CURRENCIES = ['EUR', 'USD', 'GBP', 'JPY', 'CHF', 'CNY', 'TRY', 'ZAR'];

/** Countries in the economic calendar (ISO codes, lowercase). */
export const CALENDAR_COUNTRIES = ['eg', 'sa', 'ae', 'tr', 'za', 'eu', 'de', 'fr', 'gb', 'us', 'cn', 'jp'];
