// build-reel.mjs: writes every composition of "Nvidia after Jensen Huang" (40 s, no voiceover).
//
// Ten cards, text and charts only, set to music (none supplied yet). Every on-screen line is
// checked against the brief (BRIEF below: fromBrief() refuses any line that isn't in it) and
// against the house's banned words. The price line is drawn from Nasdaq daily closes
// (data/nvda.csv, from tools/fetch-prices.py), and the build checks every price and percentage
// the brief puts on screen against them before it writes anything.
//
// Colour code (the brief's): one accent, gold, for the Nvidia line, the current event and the
// key figures; everything else in neutral greys on the house navy. Huang's photo, on the hook
// only, is toned in the neutral ramp (tools/prepare-assets.py).
//
// Run from this reel's folder: node tools/build-reel.mjs
// Re-running overwrites the compositions: make copy and timing changes HERE.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
// The timed script's "Main text", "Small text" and "Visual" columns, and the chart data's labels,
// as the brief writes them.
const BRIEF = `Nvidia stock since Huang admitted the affair · −26%
About $1.1 trillion of market value · 6 Nov close $186.64 → 4 Dec close $138.81
29 Oct · New York Times: US officials link a woman close to Huang to China's Ministry of State Security
She was an executive at Megaspeed, a Singapore buyer of Nvidia chips. Megaspeed denies wrongdoing
8 Nov · Nvidia's board opens an independent investigation · Huang admits an affair
Board: "no reason to believe" Nvidia secrets were compromised
12 Nov · Huang resigns after 33 years · CFO Colette Kress becomes interim CEO
17 Nov · The business didn't slow: revenue $115.8bn, +103% in a year
Quarter ended 25 October
two bars, $57.0bn and $115.8bn
20 Nov low: $125.53 · 23 Nov board reinstates Huang · +31.5% in one day
Board cites "input from senior levels" of the US government
1–3 Dec · Closed-door House interview · Senate, under oath: "computers are being smuggled with our chips in it"
Senate Banking Committee, 3 December
attributed "Jensen Huang"
4 Dec · −7.8% in a day, about $281bn · Quarterly report delayed: "material weaknesses" in internal controls
From Nvidia's late-filing notice to the SEC
Not only Huang · Chip stocks fell too, on doubts over AI spending
Distance from 2026 high close, 20 November
Nvidia −47.5%, chip index −42.5%, Nasdaq-100 −19.8%, S&P 500 −11.4%
What's next · Quarterly report due by 9 Dec · Senate hearing with Commerce Secretary Lutnick, 17 Dec
Sources: Nvidia, SEC filings, NYT, AP, NPR, Nasdaq · Data as of 4 December 2026
Record close · NYT report · Board investigation · Huang resigns · Results · Low · Reinstated · House interview · Senate hearing · Filing delayed
Q3 fiscal 2026 · Q3 fiscal 2027`;
const flat = (s) => s.replace(/\*\*/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const CORPUS = flat(BRIEF);
function fromBrief(...parts) {
  for (const p of parts) if (!CORPUS.includes(flat(p))) throw new Error(`Not in the brief's on-screen text: ${p}`);
}
// Lines that aren't the brief's words but are built from it: chart furniture (axes, source
// labels) and one figure from the brief's chart data. Each says where it comes from.
const DERIVED = {
  "42% below the record close": "chart data: 'Against the 6 Oct record (239.24) the fall is 42%'",
  "Nasdaq daily closes, via Yahoo Finance": "chart 1's source label (the brief: 'from Nasdaq's daily closes')",
  "Source: Nvidia results, 17 Nov": "chart 2's source label (the brief's sources table)",
  "Source: Nasdaq data · Nvidia: our calculation": "chart 3's source label (the brief's note under chart 3)",
};
// The house's banned words (the brief: say "China's Ministry of State Security" and
// "national-security concerns" instead).
const BANNED = /\b(intelligence|spy|spies|spying|espionage|honey ?trap)\b/i;

// ───────────────────────────── the data: Nasdaq daily closes ─────────────────────────────
const DATA_END = "2026-12-04"; // the brief's "Data as of 4 December 2026"
function loadCloses(name) {
  const p = join(ROOT, "data", name);
  if (!existsSync(p)) throw new Error(`data/${name} is missing: run python3 -I tools/fetch-prices.py`);
  return readFileSync(p, "utf8").trim().split("\n").slice(1).map((l) => { const [d, c] = l.split(","); return { d, c: +c }; }).filter((r) => r.d <= DATA_END);
}
const NVDA = loadCloses("nvda.csv");
const close = (d) => { const r = NVDA.find((x) => x.d === d); if (!r) throw new Error(`no close on ${d}`); return r.c; };
const LINE = NVDA.filter((r) => r.d >= "2026-10-06");
if (LINE.at(-1).d !== DATA_END) throw new Error(`the data end on ${LINE.at(-1).d}, not ${DATA_END}: run tools/fetch-prices.py`);
// Every figure the brief puts on screen, against the data. A mismatch stops the build: the figure
// on screen is the brief's and is never changed here, so it has to be confirmed first.
const pct = (a, b) => (a / b - 1) * 100;
const CHECKS = [
  ["record close 6 Oct $239.24", close("2026-10-06"), 239.24],
  ["6 Nov close $186.64", close("2026-11-06"), 186.64],
  ["20 Nov low $125.53", close("2026-11-20"), 125.53],
  ["1 Dec close $156.67", close("2026-12-01"), 156.67],
  ["2 Dec close $151.72", close("2026-12-02"), 151.72],
  ["3 Dec close $150.57", close("2026-12-03"), 150.57],
  ["4 Dec close $138.81", close("2026-12-04"), 138.81],
  ["−26% (4 Dec vs 6 Nov)", Math.round(pct(138.81, close("2026-11-06"))), -26],
  ["+31.5% on 23 Nov", +pct(close("2026-11-23"), close("2026-11-20")).toFixed(1), 31.5],
  ["−7.8% on 4 Dec", +pct(close("2026-12-04"), close("2026-12-03")).toFixed(1), -7.8],
  ["Nvidia −47.5% from its 2026 high at 20 Nov", +pct(125.53, Math.max(...NVDA.filter((r) => r.d <= "2026-11-20").map((r) => r.c))).toFixed(1), -47.5],
  ["the 2026 low close is 20 Nov's", Math.min(...LINE.map((r) => r.c)), 125.53],
];
for (const [what, got, want] of CHECKS) if (Math.abs(got - want) > 1e-6) throw new Error(`TO CONFIRM: ${what}: the data give ${got}`);
// Chart 3's index figures are the brief's (Nasdaq data via FourWeekMBA); the build only reports
// what the closes give, for the checklist ("check them on Nasdaq before export").
const idxNote = (name, file) => {
  const s = loadCloses(file).filter((r) => r.d <= "2026-11-20");
  const hi = s.reduce((p, q) => (q.c > p.c ? q : p));
  return `${name}: ${pct(s.at(-1).c, hi.c).toFixed(2)}% (high ${hi.c} on ${hi.d})`;
};
console.log("chart 3 from the closes: " + [idxNote("chip index", "sox.csv"), idxNote("Nasdaq-100", "ndx.csv"), idxNote("S&P 500 ETF", "spy.csv")].join(" · "));

// ───────────────────────────── timing: ten cards, 40 s ─────────────────────────────
// The brief's times, with half a second moved from card 4 (12 words) to card 2 (the longest),
// so each line is up for its reading time.
const CARDS = [
  { id: "c01", start: 0.0, dur: 3.0 },
  { id: "c02", start: 3.0, dur: 4.5 },
  { id: "c03", start: 7.5, dur: 4.0 },
  { id: "c04", start: 11.5, dur: 3.5 },
  { id: "c05", start: 15.0, dur: 4.0 },
  { id: "c06", start: 19.0, dur: 4.0 },
  { id: "c07", start: 23.0, dur: 5.0 },
  { id: "c08", start: 28.0, dur: 4.0 },
  { id: "c09", start: 32.0, dur: 4.0 },
  { id: "c10", start: 36.0, dur: 4.0 },
];
const C = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const TOTAL = 40.0;
const LINE_END = C.c09.start; // the price line runs under cards 1 to 8
const CHROME_END = C.c10.start + 0.45; // the tag and the Seal leave as the end card floods in

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98";
const r2 = (v) => +(+v).toFixed(2);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const curly = (x) => x.replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
// Tinos and Anton have no →: draw it, in the text's own colour.
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/→/g, ARROW);
const seen = [];
// Every on-screen string goes through say(): the brief (or DERIVED) and the banned words.
function say(s, { derived = false } = {}) {
  if (BANNED.test(s)) throw new Error(`Banned word on screen: ${s}`);
  if (derived) { if (!(s in DERIVED)) throw new Error(`Not a listed derived line: ${s}`); }
  else fromBrief(s);
  seen.push(s);
  return s;
}
// Kinetic text: one span per word; **words** in gold.
function words(markup) {
  const out = [];
  const re = /\*\*(.+?)\*\*|(\S+)/g;
  let m;
  while ((m = re.exec(curly(markup)))) {
    if (m[1]) out.push(...m[1].split(" ").map((x) => `<span class="w g">${glyph(esc(x))}</span>`));
    else out.push(`<span class="w">${glyph(esc(m[2]))}</span>`);
  }
  return out.join(" ");
}
// Words appear in reading order, one line at a time: blur and fade, no slide to speak of.
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .w", { opacity: 0, y: 8, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.4, ease: "power2.out", stagger: 0.03 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.45) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${Math.max(d, 0.3)}, ease: "sine.out" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.35) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${d}, ease: "sine.in" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.45, ease: "power2.out" }, ${r2(t0)});`;
const growX = (sel, t0, d = 0.6) => `tl.fromTo(${JSON.stringify(sel)}, { scaleX: 0 }, { scaleX: 1, duration: ${d}, ease: "power2.inOut" }, ${r2(t0)});`;

const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .w { display: inline-block; }
    .g { color: var(--color-gold, #d9a955); }
    .tinos .g { font-weight: 700; }
    .anton { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; }
    .tinos { font-family: "Tinos", "Times New Roman", serif; }
    .c-date { position: absolute; left: 72px; top: 318px; font-size: 92px; line-height: 1; color: var(--color-gold, #d9a955); }
    .c-body { position: absolute; left: 72px; right: 72px; top: 446px; font-size: 54px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    .c-body > * + * { margin-top: 20px; }
    .c-lead { font-weight: 700; }
    .c-small { position: absolute; left: 72px; right: 72px; bottom: 958px; font-size: 30px; line-height: 1.3; color: rgba(244, 241, 234, 0.68); }
    .c-small > * + * { margin-top: 4px; }`;
// A card: its words, on the navy ground that runs under the whole reel (the price line, a separate
// composition, sits below them on cards 1 to 8). Everything on a card leaves together in its last
// 0.3 s, and the next card's words come in, so the cuts land between cards.
function card({ id, style = "", body, js, out = true, outAt = null }) {
  const dur = C[id].dur;
  const tOut = outAt ?? dur - 0.32;
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #${id}-all { position: absolute; inset: 0; }
${BASE_CSS}
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    <div id="${id}-all">
${body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${js}
    ${out ? fadeOut(`#${id}-all`, tOut, r2(Math.min(0.3, dur - tOut - 0.02))) : ""}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}
const files = {};

// ───────────────────────────── THE PRICE LINE (cards 1 to 8) ─────────────────────────────
// Nasdaq daily closes, 6 Oct to 4 Dec, at the bottom of the screen. It moves forward with each
// card's date; the current point is a gold dot with its label (the brief's chart labels; prices
// only where the brief gives them). Points already passed stay as small grey dots.
const P0 = { x0: 72, x1: 860, y0: 1084, y1: 1540 };
const V0 = 110, V1 = 250;
const day = (iso) => Date.parse(iso + "T00:00:00Z") / 864e5;
const DX0 = day("2026-10-06"), DX1 = day(DATA_END);
const xOf = (iso) => r2(P0.x0 + ((day(iso) - DX0) / (DX1 - DX0)) * (P0.x1 - P0.x0));
const yOf = (v) => r2(P0.y1 - ((v - V0) / (V1 - V0)) * (P0.y1 - P0.y0));
const PTS = LINE.map((r) => [xOf(r.d), yOf(r.c)]);
const ptOf = (iso) => [xOf(iso), yOf(close(iso))];
// Labels sit to the right of the head where there's room (the line ahead isn't drawn yet), and
// above or below it, right-aligned, near the end of the chart; none crosses the drawn line.
const EVENTS = [
  { k: "nyt", d: "2026-10-29", lines: ["NYT report"], at: "right" },
  { k: "board", d: "2026-11-09", lines: ["Board investigation"], at: "right" },
  { k: "resign", d: "2026-11-12", lines: ["Huang resigns"], at: "right" },
  { k: "results", d: "2026-11-17", lines: ["Results"], at: "right" },
  { k: "low", d: "2026-11-20", lines: ["Low", "$125.53"], at: "right" },
  { k: "back", d: "2026-11-23", lines: ["Reinstated", "+31.5%"], at: "right" },
  { k: "house", d: "2026-12-01", lines: ["House interview", "$156.67"], at: "above-right" },
  { k: "senate", d: "2026-12-03", lines: ["Senate hearing", "$150.57"], at: "above-right" },
  { k: "filing", d: "2026-12-04", lines: ["Filing delayed", "$138.81"], at: "below-right" },
];
for (const e of EVENTS) fromBrief(e.lines[0]);
function label(id, [x, y], lines, at) {
  const [a, b] = lines;
  let anchor = "middle", lx = x, ly1, ly2;
  if (at === "above") { ly1 = b ? y - 54 : y - 24; ly2 = y - 22; }
  else if (at === "right") { anchor = "start"; lx = r2(x + 24); ly1 = b ? y - 6 : y + 10; ly2 = y + 26; }
  else if (at === "above-start") { anchor = "start"; lx = r2(x + 14); ly1 = y - 50; ly2 = y - 20; }
  else if (at === "above-right") { anchor = "end"; lx = 1008; ly1 = y - 76; ly2 = y - 44; }
  else if (at === "below-right") { anchor = "end"; lx = 1008; ly1 = y + 44; ly2 = y + 76; }
  else if (at === "below-one") { ly1 = y + 40; }
  if (anchor === "middle") lx = r2(Math.min(Math.max(x, 72 + 130), 1008 - 130));
  const t2 = b ? (at === "below-one" ? `<tspan class="lb-v" dx="12">${esc(b)}</tspan>` : "") : "";
  const second = b && at !== "below-one" ? `<text class="lb-v" x="${lx}" y="${ly2}" text-anchor="${anchor}">${esc(b)}</text>` : "";
  return `<g id="${id}" class="lb"><text class="lb-k" x="${lx}" y="${ly1}" text-anchor="${anchor}">${esc(a)}${t2}</text>${second}</g>`;
}
{
  say("Nasdaq daily closes, via Yahoo Finance", { derived: true });
  say("42% below the record close", { derived: true });
  const ticks = [150, 200, 250];
  const months = [["6 Oct", "2026-10-06", "start"], ["1 Nov", "2026-11-01", "middle"], ["1 Dec", "2026-12-01", "middle"]];
  const linePath = "M" + PTS.map(([x, y]) => `${x},${y}`).join("L");
  const [rx, ry] = ptOf("2026-10-06");
  const gapPath = `M${P0.x0},${ry}L${xOf(DATA_END)},${ry}L` + [...PTS].reverse().map(([x, y]) => `${x},${y}`).join("L") + "Z";
  const nov6 = ptOf("2026-11-06"), dec4 = ptOf(DATA_END);
  // when each move happens (global time = this composition's time); "pause" is where the head waits
  const T = {
    draw: [0.4, 1.9], rewind: [2.35, 2.95],
    board: [C.c03.start + 0.05, 0.9], resign: [C.c04.start + 0.05, 0.55], results: [C.c05.start + 0.05, 0.6],
    low: [C.c06.start + 0.05, 0.55], back: [C.c06.start + 0.9, 0.35],
    house: [C.c07.start + 0.05, 0.75], senate: [C.c07.start + 1.2, 0.45],
    filing: [C.c08.start + 0.05, 0.45], gap: C.c08.start + 1.0,
  };
  const order = ["nyt", "board", "resign", "results", "low", "back", "house", "senate", "filing"];
  const arrive = { nyt: T.rewind[1], board: T.board[0] + T.board[1], resign: T.resign[0] + T.resign[1], results: T.results[0] + T.results[1], low: T.low[0] + T.low[1], back: T.back[0] + T.back[1], house: T.house[0] + T.house[1], senate: T.senate[0] + T.senate[1], filing: T.filing[0] + T.filing[1] };
  const leave = { nyt: T.board[0], board: T.resign[0], resign: T.results[0], results: T.low[0], low: C.c07.start, back: T.house[0], house: T.senate[0], senate: T.filing[0] };
  const evs = Object.fromEntries(EVENTS.map((e) => [e.k, e]));
  const mv = (t0, dur, a, b, ease = "sine.inOut") => `tl.fromTo(P, { x: ${xOf(a)} }, { x: ${xOf(b)}, duration: ${dur}, ease: "${ease}", immediateRender: false, onUpdate: render, onReverseComplete: render }, ${r2(t0)});`;
  const js = [
    fadeIn(["#ln-back", "#ln-head-g"], 0.0, 0.45),
    fadeIn(["#ln-rec-lb", "#ln-nov6"], 0.15, 0.4),
    mv(T.draw[0], r2(T.draw[1] - T.draw[0]), "2026-11-06", DATA_END, "none"),
    fadeIn("#ln-dec4", T.draw[1] - 0.05, 0.35),
    fadeOut(["#ln-dec4", "#ln-nov6"], T.rewind[0] - 0.1, 0.3),
    mv(T.rewind[0], r2(T.rewind[1] - T.rewind[0]), DATA_END, "2026-10-29", "power2.inOut"),
    ...["board", "resign", "results", "low", "back", "house", "senate", "filing"].map((k) => mv(T[k][0], T[k][1], evs[order[order.indexOf(k) - 1]].d, evs[k].d, k === "back" ? "power3.in" : "sine.inOut")),
    // the current point's label in as the head lands; the last one out as it leaves, leaving a grey dot
    ...order.map((k) => fadeIn(`#ln-lb-${k}`, arrive[k] - 0.05, 0.3)),
    ...order.filter((k) => leave[k]).map((k) => (k === "low" ? fadeOut(`#ln-lb-${k}`, leave[k], 0.3) : fadeOut(`#ln-lb-${k}`, leave[k], 0.25))),
    ...order.filter((k) => leave[k]).map((k) => fadeIn(`#ln-dot-${k}`, leave[k] + 0.1, 0.3)),
    // the low stays labelled through the jump, dimmed once the head has left it
    `tl.to("#ln-lb-low", { opacity: 0.6, duration: 0.3, ease: "sine.inOut" }, ${r2(T.back[0])});`,
    // card 8: the gap to the record close shades in
    `tl.fromTo("#ln-rec", { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power2.inOut" }, ${r2(T.gap)});`,
    fadeIn("#ln-gap", T.gap + 0.25, 0.5),
    fadeIn("#ln-gap-lb", T.gap + 0.5, 0.4),
    fadeOut("#ln-all", LINE_END - 0.42, 0.4),
  ].join("\n    ");
  files.line = `<template>
  <!-- Generated by tools/build-reel.mjs. Nvidia (NVDA), Nasdaq daily closes, 6 Oct to 4 Dec 2026. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #ln-all { position: absolute; inset: 0; }
    .ln-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #ln-wrap { position: absolute; inset: 0; }
    #ln-head-row { position: absolute; left: 72px; top: 1000px; display: flex; align-items: center; gap: 18px; }
    #ln-mark { height: 30px; width: auto; }
    #ln-src { font-family: "Tinos", "Times New Roman", serif; font-size: 28px; color: rgba(244, 241, 234, 0.7); }
    .ln-grid { stroke: rgba(244, 241, 234, 0.13); stroke-width: 2; }
    .ln-axis { stroke: rgba(244, 241, 234, 0.4); stroke-width: 2; }
    .ln-t { fill: rgba(244, 241, 234, 0.7); font-family: "Tinos", "Times New Roman", serif; font-size: 28px; }
    #ln-line { fill: none; stroke: ${GOLD}; stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
    #ln-head { fill: ${GOLD}; stroke: ${NAVY}; stroke-width: 4; }
    .ln-dot { fill: ${GREY}; stroke: ${NAVY}; stroke-width: 3; }
    .ln-ref { fill: ${CREAM}; stroke: ${NAVY}; stroke-width: 3; }
    .lb-k { fill: ${GOLD}; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.08em; text-transform: uppercase; }
    .lb-v { fill: ${CREAM}; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; letter-spacing: 0; text-transform: none; }
    .lb-n .lb-k { fill: rgba(244, 241, 234, 0.75); }
    #ln-rec { stroke: rgba(244, 241, 234, 0.6); stroke-width: 2; stroke-dasharray: 8 8; transform-box: fill-box; transform-origin: 0% 50%; }
    #ln-gap { fill: rgba(244, 241, 234, 0.1); }
    #ln-gap-lb { fill: rgba(244, 241, 234, 0.82); font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 30px; }
  </style>
  <div id="root" data-composition-id="line" data-width="1080" data-height="1920">
    <div id="ln-all">
      <div id="ln-back">
        <div id="ln-head-row"><img id="ln-mark" src="assets/logos/nvidia-wordmark.svg" alt="Nvidia" /><span id="ln-src">Nasdaq daily closes, via Yahoo Finance</span></div>
        <svg class="ln-svg" viewBox="0 0 1080 1920">
          ${ticks.map((v) => `<line class="ln-grid" x1="${P0.x0}" y1="${yOf(v)}" x2="${P0.x1}" y2="${yOf(v)}" /><text class="ln-t" x="${P0.x1 + 20}" y="${yOf(v) + 10}">$${v}</text>`).join("\n          ")}
          <line class="ln-axis" x1="${P0.x0}" y1="${P0.y1}" x2="${P0.x1}" y2="${P0.y1}" />
          ${months.map(([t, d, a]) => `<text class="ln-t" x="${xOf(d)}" y="${P0.y1 + 40}" text-anchor="${a}">${t}</text>`).join("\n          ")}
        </svg>
      </div>
      <svg class="ln-svg" viewBox="0 0 1080 1920">
        <path id="ln-gap" d="${gapPath}" />
        <line id="ln-rec" x1="${P0.x0}" y1="${ry}" x2="${xOf(DATA_END)}" y2="${ry}" />
        <text id="ln-gap-lb" x="${xOf("2026-11-21")}" y="${yOf(219)}" text-anchor="middle">42% below the record close</text>
      </svg>
      <div id="ln-wrap"><svg class="ln-svg" viewBox="0 0 1080 1920"><path id="ln-line" d="${linePath}" /></svg></div>
      <svg class="ln-svg" viewBox="0 0 1080 1920">
        <g id="ln-rec-lb" class="lb lb-n"><circle class="ln-ref" cx="${rx}" cy="${ry}" r="8" /><text class="lb-k" x="${rx + 20}" y="${ry - 12}">Record close<tspan class="lb-v" dx="12">$239.24</tspan></text></g>
        <g id="ln-nov6" class="lb lb-n"><circle class="ln-ref" cx="${nov6[0]}" cy="${nov6[1]}" r="8" />${label("ln-nov6-t", nov6, ["6 Nov", "$186.64"], "above-start").replace('class="lb"', 'class="lb lb-n"')}</g>
        ${label("ln-dec4", dec4, ["4 Dec", "$138.81"], "below-right")}
        ${order.filter((k) => leave[k]).map((k) => `<circle id="ln-dot-${k}" class="ln-dot" cx="${ptOf(evs[k].d)[0]}" cy="${ptOf(evs[k].d)[1]}" r="7" />`).join("\n        ")}
        ${EVENTS.map((e) => label(`ln-lb-${e.k}`, ptOf(e.d), e.lines, e.at)).join("\n        ")}
        <g id="ln-head-g"><circle id="ln-head" cx="${nov6[0]}" cy="${nov6[1]}" r="11" /></g>
      </svg>
    </div>
  </div>
  <script>
    // The head runs along the closes: one value, P.x, drives the line's reveal and the dot.
    const PTS = ${JSON.stringify(PTS)};
    const wrap = document.getElementById("ln-wrap"), head = document.getElementById("ln-head");
    function yAt(x) {
      if (x <= PTS[0][0]) return PTS[0][1];
      for (let i = 1; i < PTS.length; i++) if (x <= PTS[i][0]) { const [a, b] = PTS[i - 1], [c, d] = PTS[i]; return b + ((d - b) * (x - a)) / (c - a); }
      return PTS[PTS.length - 1][1];
    }
    const P = { x: ${nov6[0]} };
    function render() {
      wrap.style.clipPath = "inset(0px " + (1080 - P.x - 2).toFixed(2) + "px 0px 0px)";
      head.setAttribute("cx", P.x.toFixed(2));
      head.setAttribute("cy", yAt(P.x).toFixed(2));
    }
    render();
    const tl = gsap.timeline({ paused: true });
    ${js}
    window.__timelines["line"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── 1 · HOOK (0–3 s) ─────────────────────────────
// Huang's photo left, looking into the frame; the headline and the −26% beside him. The price
// line under them draws from the 6 Nov close to the 4 Dec close while −26% counts down from 0,
// then rewinds to 29 October.
{
  const head = say("Nvidia stock since Huang admitted the affair");
  say("−26%");
  const s1 = say("About $1.1 trillion of market value"), s2 = say("6 Nov close $186.64 → 4 Dec close $138.81");
  files.c01 = card({
    id: "c01",
    style: `    #hk-photo { position: absolute; left: -64px; top: 252px; width: 690px; height: 740px; overflow: hidden; -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 74%, transparent 100%); mask-image: linear-gradient(to bottom, #000 0%, #000 74%, transparent 100%); }
    #hk-img { position: absolute; left: 0; top: 0; width: 690px; height: auto; transform-origin: 40% 35%; }
    #hk-col { position: absolute; left: 566px; right: 72px; top: 330px; }
    #hk-head { font-size: 74px; line-height: 0.98; color: var(--color-cream, #f4f1ea); }
    #hk-num { margin-top: 34px; font-size: 176px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    #hk-small { margin-top: 30px; font-size: 30px; line-height: 1.3; color: rgba(244, 241, 234, 0.72); }
    #hk-small p + p { margin-top: 6px; }`,
    body: `      <div id="hk-photo" data-layout-allow-overflow><img id="hk-img" src="assets/footage/huang-cut.png" alt="Jensen Huang" /></div>
      <div id="hk-col">
        <h1 id="hk-head" class="anton">${words(head)}</h1>
        <div id="hk-num" class="anton">0%</div>
        <div id="hk-small" class="tinos"><p id="hk-s1">${esc(s1)}</p><p id="hk-s2">${glyph(esc(s2))}</p></div>
      </div>`,
    js: `${fadeIn("#hk-photo", 0.0, 0.5)}
    tl.fromTo("#hk-img", { scale: 1 }, { scale: 1.04, duration: 3.0, ease: "sine.inOut" }, 0);
    ${wordsIn("#hk-head", 0.05)}
    ${fadeIn("#hk-num", 0.3, 0.3)}
    const N = { v: 0 }, num = document.getElementById("hk-num");
    const show = () => { const n = Math.round(N.v); num.textContent = (n < 0 ? "\\u2212" + -n : n) + "%"; };
    tl.fromTo(N, { v: 0 }, { v: -26, duration: 1.5, ease: "none", immediateRender: false, onUpdate: show, onReverseComplete: show }, 0.4);
    ${fadeIn("#hk-s1", 0.35, 0.35)}
    ${fadeIn("#hk-s2", 0.5, 0.35)}`,
    outAt: 2.76,
  });
}

// ───────────────────────────── 2–4, 7: text cards ─────────────────────────────
// Date in gold Anton at the top, the lines under it in reading order, the small text in grey at
// the bottom of the card, just above the price line.
function textCard(id, { date, lead, lines = [], small = [], extra = "", extraJs = "", gaps = [] }) {
  say(date);
  if (lead) say(lead);
  lines.forEach((l) => say(l));
  small.forEach((s) => say(s));
  let t = 0.15;
  const js = [blurIn(`#${id}-date`, 0.02)];
  const body = [];
  if (lead) { body.push(`<p id="${id}-lead" class="c-lead">${words(lead)}</p>`); js.push(wordsIn(`#${id}-lead`, t)); t += 0.22; }
  lines.forEach((l, i) => {
    body.push(`<p id="${id}-l${i}">${words(l)}</p>`);
    js.push(wordsIn(`#${id}-l${i}`, gaps[i] ?? t));
    t = (gaps[i] ?? t) + 0.12 + 0.03 * l.split(" ").length + 0.15;
  });
  small.forEach((s, i) => { js.push(fadeIn(`#${id}-s${i}`, t, 0.4)); t += 0.4; });
  return card({
    id,
    body: `      <div id="${id}-date" class="c-date anton">${esc(date)}</div>
      <div id="${id}-body" class="c-body tinos">
        ${body.join("\n        ")}
      </div>
${extra}
      ${small.length ? `<div id="${id}-small" class="c-small tinos">${small.map((s, i) => `<p id="${id}-s${i}">${esc(curly(s))}</p>`).join("")}</div>` : ""}`,
    js: js.join("\n    ") + (extraJs ? "\n    " + extraJs : ""),
  });
}
files.c02 = textCard("c02", {
  date: "29 Oct", lead: "New York Times:",
  lines: ["US officials link a woman close to Huang to China's Ministry of State Security"],
  small: ["She was an executive at Megaspeed, a Singapore buyer of Nvidia chips.", "Megaspeed denies wrongdoing"],
});
files.c03 = textCard("c03", {
  date: "8 Nov",
  lines: ["Nvidia's board opens an independent investigation", "Huang admits an affair"],
  small: ['Board: "no reason to believe" Nvidia secrets were compromised'],
});
files.c04 = textCard("c04", {
  date: "12 Nov",
  lines: ["Huang resigns after 33 years", "CFO Colette Kress becomes interim CEO"],
});

// ───────────────────────────── 5 · RESULTS: chart 2 ─────────────────────────────
const BAR_CSS = `    .bars { position: absolute; left: 72px; right: 72px; }
    .bar-row { position: relative; height: 112px; }
    .bar-name { font-family: "Tinos", "Times New Roman", serif; font-size: 30px; color: rgba(244, 241, 234, 0.82); }
    .bar-track { position: absolute; left: 0; top: 46px; height: 50px; display: flex; align-items: center; }
    .bar { height: 50px; background: ${GREY}; transform-origin: 0% 50%; }
    .bar.is-gold { background: var(--color-gold, #d9a955); }
    .bar-val { margin-left: 20px; font-family: "Anton", sans-serif; font-size: 54px; line-height: 1; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .bar-val.is-gold { color: var(--color-gold, #d9a955); }
    .bar-src { font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.7); }`;
function bars(id, rows, maxW, top) {
  const vmax = Math.max(...rows.map((r) => Math.abs(r.v)));
  return `      <div id="${id}" class="bars" style="top:${top}px">
${rows.map((r, i) => `        <div class="bar-row"><div id="${id}-n${i}" class="bar-name">${esc(r.name)}</div><div class="bar-track"><div id="${id}-b${i}" class="bar${r.gold ? " is-gold" : ""}" style="width:${r2((Math.abs(r.v) / vmax) * maxW)}px"></div><div id="${id}-v${i}" class="bar-val${r.gold ? " is-gold" : ""}">${esc(r.label)}</div></div></div>`).join("\n")}
      </div>`;
}
const barsJs = (id, n, t0, step = 0.18) => Array.from({ length: n }, (_, i) => [fadeIn(`#${id}-n${i}`, t0 + i * step, 0.3), growX(`#${id}-b${i}`, t0 + i * step + 0.05, 0.6), fadeIn(`#${id}-v${i}`, t0 + i * step + 0.5, 0.3)].join("\n    ")).join("\n    ");
{
  say("$57.0bn"); say("$115.8bn"); say("Q3 fiscal 2026"); say("Q3 fiscal 2027");
  say("Source: Nvidia results, 17 Nov", { derived: true });
  const c = textCard("c05", {
    date: "17 Nov",
    lines: ["The business didn't slow: revenue **$115.8bn**, **+103%** in a year"],
    small: ["Quarter ended 25 October"],
    extra: `${bars("c05-bars", [{ name: "Q3 fiscal 2026", v: 57.0, label: "$57.0bn" }, { name: "Q3 fiscal 2027", v: 115.8, label: "$115.8bn", gold: true }], 620, 620)}
      <div id="c05-src" class="bar-src" style="position:absolute; left:72px; top:858px">Source: Nvidia results, 17 Nov</div>`,
    extraJs: `${barsJs("c05-bars", 2, 0.75, 0.3)}
    ${fadeIn("#c05-src", 1.3, 0.4)}`,
  });
  files.c05 = c.replace(BASE_CSS, BASE_CSS + "\n" + BAR_CSS);
}

// ───────────────────────────── 6 · THE LOW AND THE JUMP ─────────────────────────────
{
  say("20 Nov low: $125.53 · 23 Nov board reinstates Huang · +31.5% in one day");
  const small = say('Board cites "input from senior levels" of the US government');
  files.c06 = card({
    id: "c06",
    style: `    .c06-row { position: absolute; left: 72px; right: 72px; display: flex; align-items: baseline; gap: 22px; color: var(--color-cream, #f4f1ea); }
    .c06-row .anton { font-size: 92px; line-height: 1; color: var(--color-gold, #d9a955); }
    .c06-row .tinos { font-size: 54px; line-height: 1.1; }
    #c06-big { position: absolute; left: 72px; right: 72px; top: 560px; display: flex; align-items: baseline; gap: 26px; }
    #c06-num { font-size: 190px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    #c06-num-l { font-size: 54px; color: var(--color-cream, #f4f1ea); }`,
    body: `      <div id="c06-a" class="c06-row" style="top:318px"><span class="anton">20 Nov</span><span id="c06-a-t" class="tinos">${words("low: **$125.53**")}</span></div>
      <div id="c06-b" class="c06-row" style="top:438px"><span class="anton">23 Nov</span><span id="c06-b-t" class="tinos">${words("board reinstates Huang")}</span></div>
      <div id="c06-big"><span id="c06-num" class="anton">+31.5%</span><span id="c06-num-l" class="tinos">${words("in one day")}</span></div>
      <div id="c06-small" class="c-small tinos"><p>${esc(curly(small))}</p></div>`,
    // the low lands at 0.6 s on the line; the jump runs 0.9–1.25 s
    js: [blurIn("#c06-a .anton", 0.02), wordsIn("#c06-a-t", 0.15), blurIn("#c06-b .anton", 0.85), wordsIn("#c06-b-t", 0.95),
      `tl.fromTo("#c06-num", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "power2.out" }, 1.15);`,
      wordsIn("#c06-num-l", 1.3), fadeIn("#c06-small", 0.95, 0.35)].join("\n    "),
  });
}

// ───────────────────────────── 7 · CONGRESS ─────────────────────────────
{
  say("Jensen Huang");
  const q = '"computers are being smuggled with our chips in it"';
  say(q);
  const c = textCard("c07", {
    date: "1–3 Dec",
    lines: ["Closed-door House interview", "Senate, under oath:"],
    gaps: [0.15, 1.1],
    small: [],
    extra: `      <div id="c07-q"><div id="c07-rule"></div><p id="c07-qt" class="tinos">${words(q)}</p><p id="c07-by" class="tinos">Jensen Huang</p></div>
      <div id="c07-small" class="c-small tinos"><p>Senate Banking Committee, 3 December</p></div>`,
    extraJs: `${wordsIn("#c07-qt", 1.35)}
    tl.fromTo("#c07-rule", { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "power2.out" }, 1.3);
    ${fadeIn("#c07-by", 2.0, 0.4)}
    ${fadeIn("#c07-small", 2.1, 0.4)}`,
  });
  say("Senate Banking Committee, 3 December");
  files.c07 = c.replace(BASE_CSS, BASE_CSS + `
    #c07-q { position: absolute; left: 72px; right: 72px; top: 622px; padding-left: 34px; }
    #c07-rule { position: absolute; left: 0; top: 6px; bottom: 4px; width: 5px; background: var(--color-brass, #b8873b); transform-origin: 50% 0%; }
    #c07-qt { font-style: italic; font-size: 54px; line-height: 1.18; color: var(--color-cream, #f4f1ea); }
    #c07-by { margin-top: 12px; font-size: 32px; color: rgba(244, 241, 234, 0.75); }`);
}

// ───────────────────────────── 8 · THE DELAYED FILING ─────────────────────────────
{
  say("4 Dec"); say("−7.8%"); say("in a day, about $281bn");
  const l = say('Quarterly report delayed: "material weaknesses" in internal controls');
  const small = say("From Nvidia's late-filing notice to the SEC");
  files.c08 = card({
    id: "c08",
    style: `    #c08-big { position: absolute; left: 72px; right: 72px; top: 440px; display: flex; align-items: flex-end; gap: 28px; }
    #c08-num { flex: none; font-size: 170px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    #c08-num-l { padding-bottom: 2px; font-size: 52px; line-height: 1.12; color: var(--color-cream, #f4f1ea); }`,
    body: `      <div id="c08-date" class="c-date anton">4 Dec</div>
      <div id="c08-big"><span id="c08-num" class="anton">−7.8%</span><span id="c08-num-l" class="tinos">${words("in a day,")}<br />${words("about **$281bn**")}</span></div>
      <div id="c08-body" class="c-body tinos" style="top:652px"><p id="c08-l0">${words(l)}</p></div>
      <div id="c08-small" class="c-small tinos"><p>${esc(curly(small))}</p></div>`,
    js: [blurIn("#c08-date", 0.02),
      `tl.fromTo("#c08-num", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "power2.out" }, 0.35);`,
      wordsIn("#c08-num-l", 0.45), wordsIn("#c08-l0", 0.8), fadeIn("#c08-small", 1.2, 0.4)].join("\n    "),
  });
}

// ───────────────────────────── 9 · NOT ONLY HUANG: chart 3 ─────────────────────────────
// The price line has gone; the four bars take its place at the bottom.
{
  say("Nvidia −47.5%, chip index −42.5%, Nasdaq-100 −19.8%, S&P 500 −11.4%");
  say("Source: Nasdaq data · Nvidia: our calculation", { derived: true });
  const c = textCard("c09", {
    date: "Not only Huang",
    lines: ["Chip stocks fell too, on doubts over AI spending"],
    small: ["Distance from 2026 high close, 20 November"],
    extra: `      <div id="c09-src" class="bar-src" style="position:absolute; left:72px; top:1000px">Source: Nasdaq data · Nvidia: our calculation</div>
${bars("c09-bars", [{ name: "Nvidia", v: -47.5, label: "−47.5%", gold: true }, { name: "Chip index", v: -42.5, label: "−42.5%" }, { name: "Nasdaq-100", v: -19.8, label: "−19.8%" }, { name: "S&P 500", v: -11.4, label: "−11.4%" }], 600, 1066)}`,
    extraJs: `${fadeIn("#c09-src", 0.3, 0.4)}
    ${barsJs("c09-bars", 4, 0.45, 0.2)}`,
  });
  files.c09 = c.replace(BASE_CSS, BASE_CSS + "\n" + BAR_CSS);
}

// ───────────────────────────── 10 · WHAT'S NEXT, END CARD ─────────────────────────────
const CREDITS = ["Photo: Anders Eidesvik, CC BY-SA 4.0 (Wikimedia Commons; cut out and toned)", "Prices: Nasdaq daily closes via Yahoo Finance · Nvidia wordmark: Nvidia"];
{
  say("What's next"); say("Quarterly report due by 9 Dec"); say("Senate hearing with Commerce Secretary Lutnick, 17 Dec");
  const SOURCES = say("Sources: Nvidia, SEC filings, NYT, AP, NPR, Nasdaq"), DATE = say("Data as of 4 December 2026");
  files.c10 = card({
    id: "c10",
    out: false,
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-next { position: absolute; left: 72px; right: 72px; top: 318px; color: var(--color-navy, #13213a); }
    #ec-next h2 { font-size: 88px; line-height: 1; }
    #ec-next p { margin-top: 18px; font-size: 46px; line-height: 1.2; }
    #ec-next .g { color: var(--color-gold-dark, #9a6e2e); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 820px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #ec-logo { width: 470px; height: auto; }
    #ec-slogan { margin-top: 34px; font-style: italic; font-size: 44px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 38px 0 34px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 40px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 72px; right: 72px; bottom: 262px; text-align: center; color: #5a5446; font-size: 28px; line-height: 1.34; }
    #ec-small p + p { margin-top: 8px; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `      <div id="ec-ground"></div>
      <div id="ec-next">
        <h2 id="ec-h" class="anton">What's next</h2>
        <p id="ec-n1" class="tinos">${words("Quarterly report due by **9 Dec**")}</p>
        <p id="ec-n2" class="tinos">${words("Senate hearing with Commerce Secretary Lutnick, **17 Dec**")}</p>
      </div>
      <div id="ec-stack" class="tinos">
        <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
        <p id="ec-slogan">Ceteris · All else is never equal</p>
        <div id="ec-rule"></div>
        <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
      </div>
      <!-- Sources and credits are reference text, read by pausing (the house end card), so the
           reading-time check is waived here (data-layout-ignore). -->
      <div id="ec-small" class="tinos" data-layout-ignore>
        <p id="ec-sources">${esc(SOURCES)}</p>
        <p id="ec-date">${esc(DATE)}</p>
${CREDITS.map((c, i) => `        <p id="ec-credits${i}">${esc(c)}</p>`).join("\n")}
      </div>`,
    js: [`tl.fromTo("#ec-ground", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power2.inOut" }, 0);`,
      blurIn("#ec-h", 0.3), wordsIn("#ec-n1", 0.45), wordsIn("#ec-n2", 0.7),
      blurIn("#ec-logo", 0.9), fadeIn(["#ec-slogan", "#ec-cta"], 1.0, 0.5),
      `tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "sine.inOut" }, 1.05);`,
      fadeIn("#ec-small", 1.1, 0.5)].join("\n    "),
  });
}

// ───────────────────────────── CHROME: tag and the Seal ─────────────────────────────
files.chrome = `<template>
  <!-- Generated by tools/build-reel.mjs. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #chrome-tag { position: absolute; left: 72px; top: 212px; padding: 12px 20px 10px; background: var(--color-gold, #d9a955); color: var(--color-navy, #13213a); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; }
    #chrome-logo { position: absolute; right: 72px; top: 200px; width: 226px; height: auto; }
  </style>
  <div id="root" data-composition-id="chrome" data-width="1080" data-height="1920">
    <div id="chrome-tag">Explainer</div>
    <img id="chrome-logo" src="assets/brand/ceteris-logo-compact-reversed.svg" alt="Ceteris" />
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.to(["#chrome-tag", "#chrome-logo"], { opacity: 0, duration: 0.35, ease: "sine.in" }, ${r2(C.c10.start - 0.1)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(start)}" data-duration="${r2(dur)}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "Nvidia after Jensen Huang" -->
<html lang="en" data-resolution="portrait"
  data-composition-variables='[
    {"id":"color-navy","type":"color","label":"Navy","default":"#13213A"},
    {"id":"color-cream","type":"color","label":"Cream","default":"#F4F1EA"},
    {"id":"color-gold","type":"color","label":"Gold","default":"#D9A955"},
    {"id":"color-gold-dark","type":"color","label":"Dark gold","default":"#9A6E2E"},
    {"id":"color-brass","type":"color","label":"Brass","default":"#B8873B"},
    {"id":"color-grey","type":"color","label":"Grey","default":"#6F6F6F"},
    {"id":"color-sand","type":"color","label":"Pale sand","default":"#E8DAC0"}
  ]'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <title>Nvidia after Jensen Huang</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
      #line { z-index: 3; }
      #chrome { z-index: 10; }
    </style>
  </head>
  <body>
    <!--
${CARDS.map((s) => `      ${s.id} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${CARDS.map((s) => host(s.id, s.start, s.dur, 1)).join("\n")}
${host("line", 0, LINE_END, 2)}
${host("chrome", 0, CHROME_END, 3)}
${MUSIC ? `      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="1"></audio>` : "      <!-- no music yet: save it as assets/audio/music-bed.wav and re-run the build -->"}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;

mkdirSync(join(ROOT, "compositions"), { recursive: true });
for (const [name, html] of Object.entries(files)) writeFileSync(join(ROOT, "compositions", `${name}.html`), html);
writeFileSync(join(ROOT, "index.html"), index);
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s · ${seen.length} on-screen lines checked · music: ${MUSIC ? "yes" : "none yet"}`);
