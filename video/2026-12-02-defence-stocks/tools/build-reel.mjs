// build-reel.mjs: writes every composition of "Are defence stocks a cheat code for investors?"
//
// Every on-screen line is checked against the brief (BRIEF below); every beat is timed to the
// ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py).
//
// Price lines: put the exchange data in data/ and re-run.
//   data/rheinmetall-xetra-2026.csv   Date,Close  (Deutsche Börse Xetra daily closes, EUR)
//   data/lockheed-nyse-2026.csv       Date,Close  (NYSE daily closes, USD)
// Without them the charts are drawn as a marked placeholder sketch (no price axis), and the
// "about −60%" and "$692" lines carry a TO CONFIRM chip. With them the real lines are drawn,
// and both figures are checked against the data (a mismatch keeps the chip and prints why).
//
//   node tools/build-reel.mjs      (from this reel's folder; no extra packages needed)

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
const BRIEF = {
  hook: "Are defence stocks a cheat code for investors?",
  nato: "NATO allies: 5% of GDP by 2035",
  bars: "European defence stocks +450% vs MSCI Europe +40%",
  barsLabel: "Feb 2022 – Apr 2026, Reuters",
  rhm1: "Backlog: €78bn (record)",
  rhm2: "2026 sales outlook cut twice",
  rhm3: "Shares about −60% from January peak",
  lmt1: "Peak: $692 (2 March)",
  lmt2: "Q1 results below forecasts",
  lmt3: "4 Nov: −6.5% after the US midterms",
  booz1: "One customer.",
  booz2: "26 Jan 2026: US Treasury cancels all Booz Allen contracts → shares fall sharply",
  flow: "Budget → Contract → Delivery → Revenue",
  flowSmall: "Prices also move on elections, peace talks and expectations",
  ending: "Strong demand ≠ a rising share price.",
  advice: "Not investment advice",
  sources: "Sources: NATO, Rheinmetall, Reuters, Axios, exchange data",
  dateLine: "Data as of 2 December 2026",
};
const plain = (m) => m.replace(/\[\[|\]\]|\{\{|\}\}|\*\*/g, "");
function same(key, ...parts) {
  const got = parts.map(plain).join(" ").replace(/\s+/g, " ").trim();
  if (got !== BRIEF[key]) throw new Error(`Text drift in ${key}:\n  brief: ${BRIEF[key]}\n  reel:  ${got}`);
}

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO = JSON.parse(readFileSync(join(ROOT, "assets/audio/vo.json"), "utf8"));
const vo = (n) => VO.lines[n - 1];
const at = (n, word, k = 1) => {
  let c = 0;
  for (const w of vo(n).words) if (w.text.replace(/[.,?!:;]/g, "").toLowerCase() === word.toLowerCase() && ++c === k) return w.start;
  throw new Error(`word "${word}" not found in voice line ${n}`);
};
const r2 = (v) => +v.toFixed(2);
const LEAD = 0.08, TAIL = 0.14;
const V = { hook: 0.05, cas: LEAD, rhm: LEAD, lmt: LEAD, booz: LEAD, flow: LEAD, end: LEAD };
const T = {
  hook2: r2(V.hook + at(1, "A") - 0.04),
  nato: r2(V.cas + at(2, "NATO") - 0.05),
  bars: r2(V.cas + at(2, "European") - 0.05),
  bars450: r2(V.cas + at(2, "450")),
  rhmBacklog: r2(V.rhm + at(3, "record") - 0.1),
  rhmCuts: r2(V.rhm + at(3, "two") - 0.05),
  rhmDrop: r2(V.rhm + at(3, "shares") - 0.05),
  lmtPeak: r2(V.lmt + at(4, "peaked") - 0.05),
  lmtQ1: r2(V.lmt + at(4, "results") - 0.1),
  lmtNov: r2(V.lmt + at(4, "fell") - 0.05),
  boozOne: r2(V.booz + at(5, "one") - 0.05),
  boozWhen: r2(V.booz + at(5, "When") - 0.05),
  boozStrike: r2(V.booz + at(5, "canceled")),
  boozFall: r2(V.booz + at(5, "shares") - 0.05),
  fBudget: r2(V.flow + at(6, "Budgets")),
  fContract: r2(V.flow + at(6, "contracts")),
  fDelivery: r2(V.flow + at(6, "deliveries")),
  fSmall: r2(V.flow + at(6, "prices") - 0.08),
};
T.fRevenue = r2(T.fDelivery + 0.5);
const SCENES = [
  { id: "hook", dur: r2(V.hook + vo(1).dur + TAIL) },
  { id: "case", dur: r2(V.cas + vo(2).dur + TAIL) },
  { id: "rheinmetall", dur: r2(V.rhm + vo(3).dur + TAIL) },
  { id: "lockheed", dur: r2(Math.max(V.lmt + vo(4).dur + TAIL, T.lmtNov + 1.9)) },
  { id: "booz", dur: r2(Math.max(V.booz + vo(5).dur + TAIL, T.boozFall + 1.3)) },
  { id: "flow", dur: r2(Math.max(V.flow + vo(6).dur + TAIL, T.fSmall + 2.6)) },
  { id: "ending", dur: r2(Math.max(V.end + vo(7).dur + TAIL, 2.9)) },
  { id: "endcard", dur: 3.0 },
];
let t = 0;
for (const s of SCENES) { s.start = r2(t); t += s.dur; }
const TOTAL = r2(t);
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const CHROME_END = S.endcard.start;

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", BRICK = "#B5483B";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Anton has neither ≠ nor →: draw them, in the text's own colour.
const NE = `<svg class="glyph glyph-ne" viewBox="0 0 60 100" aria-label="≠"><rect x="4" y="33" width="52" height="11" /><rect x="4" y="56" width="52" height="11" /><path d="M39 14 L49 19 L21 86 L11 81 Z" /></svg>`;
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/≠/g, NE).replace(/→/g, ARROW);
// Words arrive one by one; **bold** runs are gold.
function words(markup) {
  const out = [];
  const re = /\*\*(.+?)\*\*|(\S+)/g;
  let m;
  while ((m = re.exec(markup))) {
    if (m[1]) out.push(...m[1].split(" ").map((w) => `<span class="cx-w cx-gold">${glyph(esc(w))}</span>`));
    else out.push(`<span class="cx-w">${glyph(esc(m[2]))}</span>`);
  }
  return out.join(" ");
}
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.05 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.3) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, ${r2(t0)});`;
const credit = (id, text) => `<div id="${id}-credit" class="cx-credit">${esc(text)}</div>`;
const chip = (id) => `<span id="${id}" class="confirm-chip">To confirm</span>`;
const GLYPH_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-ne { width: 0.5em; height: 0.82em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .confirm-chip { display: inline-block; margin-left: 14px; padding: 4px 10px 3px; border: 2px dashed ${BRICK}; color: #e4826f; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.1em; text-transform: uppercase; vertical-align: 0.15em; }`;
function scene({ id, style = "", body, js }) {
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <link rel="stylesheet" href="assets/reel.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: var(--color-navy, #13213a); }
${GLYPH_CSS}
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${js}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}
const shot = (id, file, alt, start, dur) => `<img id="${id}" class="clip" data-start="${start}" data-duration="${dur}" src="assets/footage/${file}" alt="${esc(alt)}" />`;
const topShade = (id) => `<div id="${id}-topshade" style="position:absolute; left:0; right:0; top:0; height:560px; background:linear-gradient(to bottom, rgba(19,33,58,0.85) 0%, rgba(19,33,58,0.74) 32%, rgba(19,33,58,0.6) 52%, rgba(19,33,58,0.28) 74%, rgba(19,33,58,0) 100%)"></div>`;
const files = {};

// ───────────────────────────── price charts ─────────────────────────────
function loadCloses(name) {
  const p = join(ROOT, "data", name);
  if (!existsSync(p)) return null;
  const rows = readFileSync(p, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
  return rows.map(([d, c]) => ({ d: new Date(d + "T00:00:00Z"), c: +c })).filter((r) => !isNaN(r.c)).sort((a, b) => a.d - b.d);
}
const X0 = 96, X1 = 984, Y0 = 640, Y1 = 1060; // chart box
const D0 = Date.UTC(2026, 0, 1), D1 = Date.UTC(2026, 11, 2);
const xOf = (d) => r2(X0 + ((d - D0) / (D1 - D0)) * (X1 - X0));
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
function priceChart({ id, data, schematic, markers, cur, source, exchange }) {
  let line, yAt, axis = "";
  if (data) {
    const lo = Math.min(...data.map((r) => r.c)), hi = Math.max(...data.map((r) => r.c));
    const pad = (hi - lo) * 0.08, a = lo - pad, b = hi + pad;
    const yOf = (c) => r2(Y1 - ((c - a) / (b - a)) * (Y1 - Y0));
    line = "M" + data.map((r) => `${xOf(+r.d)},${yOf(r.c)}`).join("L");
    yAt = (d) => { const r = data.reduce((p, q) => (Math.abs(+q.d - d) < Math.abs(+p.d - d) ? q : p)); return yOf(r.c); };
    axis = [lo, (lo + hi) / 2, hi].map((v) => `<text class="chart-y" x="${X1 + 6}" y="${yOf(v) + 9}">${cur}${Math.round(v).toLocaleString("en-GB")}</text>`).join("");
  } else {
    // A sketch through the brief's event dates only: not prices, and marked as such.
    const yOf = (v) => r2(Y1 - v * (Y1 - Y0));
    line = "M" + schematic.map(([d, v]) => `${xOf(day(d))},${yOf(v)}`).join("L");
    yAt = (d) => { for (let i = 1; i < schematic.length; i++) { const [da, va] = schematic[i - 1], [db, vb] = schematic[i]; const ta = day(da), tb = day(db); if (d <= tb) return yOf(va + ((d - ta) / (tb - ta)) * (vb - va)); } return yOf(schematic.at(-1)[1]); };
  }
  const months = ["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m, i) => `<text class="chart-m" x="${xOf(Date.UTC(2026, i * 2, 1))}" y="${Y1 + 40}">${m}</text>`).join("");
  const mk = markers.map((m, i) => {
    const x = xOf(day(m.date)), y = yAt(day(m.date));
    return `<g id="${id}-mk${i}" class="chart-mk"><line x1="${x}" y1="${Y0 - 30}" x2="${x}" y2="${Y1}" /><circle cx="${x}" cy="${y}" r="9" /><text x="${x}" y="${Y0 - 74}" text-anchor="middle">${esc(m.label)}</text><text class="mk-note" x="${x}" y="${Y0 - 42}" text-anchor="middle">${esc(m.note || "")}</text></g>`;
  }).join("\n        ");
  const html = `<div id="${id}-chart" class="chart">
      <div id="${id}-linewrap" class="chart-linewrap"><svg viewBox="0 0 1080 1920" class="chart-svg"><path class="chart-line${data ? "" : " is-sketch"}" d="${line}" /></svg></div>
      <svg viewBox="0 0 1080 1920" class="chart-svg">
        <line class="chart-axis" x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}" />
        ${months}
        ${axis}
        ${mk}
      </svg>
      ${data ? "" : `<div id="${id}-placeholder" class="chart-placeholder">Placeholder sketch · awaiting ${esc(exchange)} data</div>`}
      <div id="${id}-source" class="chart-source">Source: ${esc(source)}</div>
    </div>`;
  const js = (tDraw, dur) => `tl.fromTo("#${id}-linewrap", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: ${dur}, ease: "power1.inOut" }, ${tDraw});
    ${fadeIn([`#${id}-source`].concat(data ? [] : [`#${id}-placeholder`]), tDraw, 0.3)}`;
  return { html, js, markerIds: markers.map((_, i) => `#${id}-mk${i}`) };
}
const CHART_CSS = `    .chart { position: absolute; inset: 0; }
    .chart-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .chart-linewrap { position: absolute; inset: 0; }
    .chart-line { fill: none; stroke: ${GOLD}; stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
    .chart-line.is-sketch { stroke: #8a8f98; stroke-dasharray: 14 12; }
    .chart-axis { stroke: rgba(244, 241, 234, 0.45); stroke-width: 2; }
    .chart-m { fill: rgba(244, 241, 234, 0.7); font-family: "Tinos", "Times New Roman", serif; font-size: 28px; text-anchor: middle; }
    .chart-y { fill: rgba(244, 241, 234, 0.7); font-family: "Tinos", "Times New Roman", serif; font-size: 26px; }
    .chart-mk line { stroke: rgba(244, 241, 234, 0.55); stroke-width: 2; stroke-dasharray: 4 6; }
    .chart-mk circle { fill: ${GOLD}; stroke: #13213a; stroke-width: 3; }
    .chart-mk text.mk-note { font-weight: 400; font-style: italic; letter-spacing: 0; fill: rgba(244, 241, 234, 0.85); }
    .chart-mk text { fill: var(--color-cream, #f4f1ea); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.06em; }
    .chart-placeholder { position: absolute; left: 80px; right: 80px; top: ${(Y0 + Y1) / 2 - 34}px; padding: 14px 10px 12px; text-align: center; border: 3px dashed ${BRICK}; background: rgba(19, 33, 58, 0.8); color: #e4826f; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.03em; text-transform: uppercase; }
    .chart-source { position: absolute; left: 72px; top: ${Y1 + 66}px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.75); }
    .co-name { position: absolute; left: 72px; top: 372px; font-family: "Anton", sans-serif; font-size: 84px; line-height: 1; color: var(--color-cream, #f4f1ea); text-transform: uppercase; }
    .co-sub { position: absolute; left: 72px; top: 470px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 34px; color: rgba(244, 241, 234, 0.8); }
    .facts { position: absolute; left: 72px; right: 72px; bottom: 340px; }
    .fact { font-family: "Tinos", "Times New Roman", serif; font-size: 48px; line-height: 1.2; color: var(--color-cream, #f4f1ea); margin-top: 14px; }
    .fact .cx-gold { font-weight: 700; }`;

// ───────────────────────────── 1 · HOOK ─────────────────────────────
{
  same("hook", "Are defence stocks", "a cheat code", "for investors?");
  // Two cuts: footage is kept to two or three shots per reel.
  const cuts = [["hook-ticker", "placeholder-ticker.jpg", "Exchange ticker board"], ["hook-factory", "placeholder-factory.jpg", "A factory hall"]];
  const seg = S.hook.dur / 2;
  files.hook = scene({
    id: "hook",
    style: `    #hook-a, #hook-c { display: block; font-size: 66px; line-height: 1.02; }
    #hook-b { display: block; font-size: 150px; line-height: 0.95; color: var(--color-gold, #d9a955); }`,
    body: `    <!-- HOOK · fast cuts (ticker board, exchange floor, factory hall), then the question. -->
    <div class="cx-push" id="hook-push">
      ${cuts.map(([id, f, alt], i) => shot(id, f, alt, r2(i * seg), r2(i === 1 ? S.hook.dur - r2(seg) : seg))).join("\n      ")}
    </div>
    <div class="cx-fade-bottom is-tall"></div>
    ${credit("hook", "Footage: [credit]")}
    <div class="cx-block">
      <h1 class="cx-anton"><span id="hook-a">Are defence stocks</span><span id="hook-b">a cheat code</span><span id="hook-c">for investors?</span></h1>
    </div>`,
    js: `tl.fromTo("#hook-push", { scale: 1.0 }, { scale: 1.08, duration: ${S.hook.dur}, ease: "power1.out" }, 0);
    ${blurIn("#hook-a", 0.05)}
    ${blurIn("#hook-b", T.hook2)}
    ${blurIn("#hook-c", T.hook2 + 0.12)}`,
  });
}

// ───────────────────────────── 2 · THE CASE: bars ─────────────────────────────
{
  same("nato", "NATO allies: **5% of GDP** by 2035");
  same("bars", "European defence stocks +450% vs MSCI Europe +40%");
  same("barsLabel", BRIEF.barsLabel);
  const BASE = 1270, MAXH = 600, W = 300;
  const hDef = MAXH, hMsci = Math.round((40 / 450) * MAXH);
  files.case = scene({
    id: "case",
    style: `    #case-nato { position: absolute; left: 72px; right: 72px; top: 370px; font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 66px; line-height: 1.04; color: var(--color-cream, #f4f1ea); }
    .bar { position: absolute; width: ${W}px; bottom: ${1920 - BASE}px; }
    #case-bar-def { left: 150px; height: ${hDef}px; background: var(--color-gold, #d9a955); }
    #case-bar-msci { left: 630px; height: ${hMsci}px; background: var(--color-cream, #f4f1ea); }
    .bar-val { position: absolute; width: ${W}px; text-align: center; font-family: "Anton", sans-serif; font-size: 96px; line-height: 1; }
    #case-val-def { left: 150px; bottom: ${1920 - BASE + hDef + 18}px; color: var(--color-gold, #d9a955); }
    #case-val-msci { left: 630px; bottom: ${1920 - BASE + hMsci + 18}px; color: var(--color-cream, #f4f1ea); }
    .bar-name { position: absolute; top: ${BASE + 22}px; width: ${W + 40}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; line-height: 1.15; letter-spacing: 0.06em; color: var(--color-cream, #f4f1ea); }
    #case-name-def { left: 130px; }
    #case-name-msci { left: 610px; }
    #case-base { position: absolute; left: 72px; right: 72px; top: ${BASE}px; height: 3px; background: rgba(244, 241, 234, 0.45); }
    #case-label { position: absolute; left: 72px; right: 72px; top: ${BASE + 120}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 30px; color: rgba(244, 241, 234, 0.8); }`,
    body: `    <div id="case-nato">NATO allies: <span class="cx-gold">5% of GDP</span> by 2035</div>
    <div id="case-bar-def" class="bar"></div>
    <div id="case-bar-msci" class="bar"></div>
    <div id="case-base"></div>
    <div id="case-val-def" class="bar-val">+450%</div>
    <div id="case-val-msci" class="bar-val">+40%</div>
    <div id="case-name-def" class="bar-name">European defence stocks</div>
    <div id="case-name-msci" class="bar-name">MSCI Europe</div>
    <div id="case-label">${esc(BRIEF.barsLabel)}</div>`,
    js: `${blurIn("#case-nato", T.nato)}
    ${fadeIn(["#case-base", "#case-name-def", "#case-name-msci", "#case-label"], T.bars - 0.2)}
    tl.fromTo("#case-bar-def", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: ${r2(T.bars450 - T.bars)}, ease: "power2.inOut" }, ${T.bars});
    tl.fromTo("#case-bar-msci", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, ${r2(T.bars + 0.3)});
    ${blurIn("#case-val-msci", T.bars + 0.85)}
    ${blurIn("#case-val-def", T.bars450)}`,
  });
}

// ───────────────────────────── 3 · RHEINMETALL ─────────────────────────────
const CHECKS = [];
{
  same("rhm1", "Backlog: **€78bn** (record)");
  same("rhm2", "2026 sales outlook **cut twice**");
  same("rhm3", "Shares **about −60%** from January peak");
  const data = loadCloses("rheinmetall-xetra-2026.csv");
  let confirmed = false;
  if (data) {
    const jan = data.filter((r) => r.d.getUTCMonth() === 0);
    const peak = Math.max(...jan.map((r) => r.c)), last = data.at(-1).c, drop = (last / peak - 1) * 100;
    confirmed = Math.abs(drop - -60) <= 2.5;
    CHECKS.push(`Rheinmetall: January peak ${peak}, latest close ${last} (${data.at(-1).d.toISOString().slice(0, 10)}): ${drop.toFixed(1)}% ${confirmed ? "matches" : "does NOT match"} "about −60%"`);
  }
  const chart = priceChart({
    id: "rhm", data, cur: "€", source: "Deutsche Börse (Xetra), daily closes", exchange: "Xetra",
    schematic: [["2026-01-02", 0.72], ["2026-01-20", 1.0], ["2026-03-10", 0.86], ["2026-03-11", 0.78], ["2026-08-05", 0.56], ["2026-08-06", 0.48], ["2026-11-04", 0.36], ["2026-11-05", 0.2], ["2026-12-01", 0.18]],
    // Notes from the brief's editor notes and sources [4] [5] [7].
    markers: [{ date: "2026-03-11", label: "11 Mar", note: "2026 guidance" }, { date: "2026-08-06", label: "6 Aug", note: "1st outlook cut" }, { date: "2026-11-05", label: "5 Nov", note: "2nd cut · −13%" }],
  });
  files.rheinmetall = scene({
    id: "rheinmetall",
    style: CHART_CSS,
    body: `    <!-- Rheinmetall's logo goes here if an official file is supplied (its own beat only). -->
    <div id="rhm-name" class="co-name">Rheinmetall</div>
    <div id="rhm-sub" class="co-sub">Share price, 2026</div>
    ${chart.html}
    <div class="facts">
      <p id="rhm-f1" class="fact">${words("Backlog: **€78bn** (record)")}</p>
      <p id="rhm-f2" class="fact">${words("2026 sales outlook **cut twice**")}</p>
      <p id="rhm-f3" class="fact">${words("Shares **about −60%** from January peak")}${confirmed ? "" : chip("rhm-chip")}</p>
    </div>`,
    js: `${blurIn("#rhm-name", 0.05)}
    ${fadeIn("#rhm-sub", 0.2)}
    ${chart.js(0.25, 1.5)}
    ${fadeIn(chart.markerIds[0], 0.9)}
    ${wordsIn("#rhm-f1", T.rhmBacklog)}
    ${wordsIn("#rhm-f2", T.rhmCuts)}
    ${fadeIn(chart.markerIds.slice(1), T.rhmCuts + 0.15)}
    ${wordsIn("#rhm-f3", T.rhmDrop)}
    ${confirmed ? "" : fadeIn("#rhm-chip", T.rhmDrop + 0.5)}`,
  });
}

// ───────────────────────────── 4 · LOCKHEED MARTIN ─────────────────────────────
{
  same("lmt1", "Peak: **$692** (2 March)");
  same("lmt2", "Q1 results below forecasts");
  same("lmt3", "**4 Nov: −6.5%** after the US midterms");
  const data = loadCloses("lockheed-nyse-2026.csv");
  let confirmed = false;
  if (data) {
    const peak = data.reduce((p, q) => (q.c > p.c ? q : p));
    const pd = peak.d.toISOString().slice(0, 10);
    confirmed = pd === "2026-03-02" && Math.abs(peak.c - 692) < 1;
    CHECKS.push(`Lockheed: 2026 peak ${peak.c} on ${pd}: ${confirmed ? "matches" : "does NOT match"} "$692 (2 March)"`);
  }
  const chart = priceChart({
    id: "lmt", data, cur: "$", source: "NYSE, daily closes", exchange: "NYSE",
    schematic: [["2026-01-02", 0.55], ["2026-03-02", 1.0], ["2026-04-20", 0.84], ["2026-04-22", 0.66], ["2026-11-03", 0.58], ["2026-11-04", 0.44], ["2026-12-01", 0.42]],
    // Notes from the brief's sources [9] [11].
    markers: [{ date: "2026-03-02", label: "2 Mar", note: "2026 peak" }, { date: "2026-11-04", label: "4 Nov", note: "after the midterms" }],
  });
  files.lockheed = scene({
    id: "lockheed",
    style: CHART_CSS,
    body: `    <!-- Lockheed Martin's logo goes here if an official file is supplied (its own beat only). -->
    <div id="lmt-name" class="co-name">Lockheed Martin</div>
    <div id="lmt-sub" class="co-sub">Share price, 2026</div>
    ${chart.html}
    <div class="facts">
      <p id="lmt-f1" class="fact">${words("Peak: **$692** (2 March)")}${confirmed ? "" : chip("lmt-chip")}</p>
      <p id="lmt-f2" class="fact">${words("Q1 results below forecasts")}</p>
      <p id="lmt-f3" class="fact">${words("**4 Nov: −6.5%** after the US midterms")}</p>
    </div>`,
    js: `${blurIn("#lmt-name", 0.05)}
    ${fadeIn("#lmt-sub", 0.2)}
    ${chart.js(0.25, 1.4)}
    ${fadeIn(chart.markerIds[0], T.lmtPeak)}
    ${wordsIn("#lmt-f1", T.lmtPeak + 0.05)}
    ${confirmed ? "" : fadeIn("#lmt-chip", T.lmtPeak + 0.4)}
    ${wordsIn("#lmt-f2", T.lmtQ1)}
    ${fadeIn(chart.markerIds[1], T.lmtNov)}
    ${wordsIn("#lmt-f3", T.lmtNov + 0.05)}`,
  });
}

// ───────────────────────────── 5 · BOOZ ALLEN HAMILTON ─────────────────────────────
{
  same("booz1", BRIEF.booz1);
  const before = "26 Jan 2026: US Treasury cancels all Booz Allen contracts", after = "→ **shares fall sharply**";
  same("booz2", before, after);
  // A graphic, no footage: one customer and one contractor, joined by a contract that snaps.
  const NY = 780, TX = 230, BX = 850, R = 130;
  files.booz = scene({
    id: "booz",
    style: `    #booz-name { position: absolute; left: 72px; top: 372px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(244, 241, 234, 0.9); }
    #booz-net { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .net-link { stroke: var(--color-gold, #d9a955); stroke-width: 8; stroke-linecap: round; }
    #booz-node-t { fill: #13213a; stroke: var(--color-cream, #f4f1ea); stroke-width: 4; }
    #booz-node-b { fill: var(--color-gold, #d9a955); }
    #booz-arrow { fill: ${BRICK}; }
    .net-label { position: absolute; transform: translate(-50%, -50%); text-align: center; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; line-height: 1.15; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-cream, #f4f1ea); }
    #booz-lab-b { color: #13213a; }
    #booz-doc { position: absolute; left: ${540 - 70}px; top: ${NY - 92}px; width: 140px; height: 184px; background: var(--color-cream, #f4f1ea); box-shadow: 0 14px 36px rgba(0, 0, 0, 0.4); }
    .doc-bar { position: absolute; left: 18px; height: 8px; background: #c9c3b4; }
    #booz-strike { position: absolute; left: ${540 - 110}px; top: ${NY - 8}px; width: 220px; height: 16px; background: ${BRICK}; }
    #booz-one { font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 120px; line-height: 0.95; color: var(--color-gold, #d9a955); }
    #booz-line { font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.2; color: var(--color-cream, #f4f1ea); margin-top: 16px; }`,
    body: `    <!-- Booz Allen Hamilton's logo goes here if an official file is supplied (its own beat only). -->
    <div id="booz-name">Booz Allen Hamilton</div>
    <svg id="booz-net" viewBox="0 0 1080 1920">
      <line id="booz-link-l" class="net-link" x1="${TX + R}" y1="${NY}" x2="540" y2="${NY}" />
      <line id="booz-link-r" class="net-link" x1="540" y1="${NY}" x2="${BX - R}" y2="${NY}" />
      <circle id="booz-node-t" cx="${TX}" cy="${NY}" r="${R}" />
      <circle id="booz-node-b" cx="${BX}" cy="${NY}" r="${R}" />
      <path id="booz-arrow" d="M${BX - 24} ${NY + R + 34} H${BX + 24} V${NY + R + 104} H${BX + 54} L${BX} ${NY + R + 170} L${BX - 54} ${NY + R + 104} H${BX - 24} Z" />
    </svg>
    <div id="booz-lab-t" class="net-label" style="left:${TX}px; top:${NY}px">US<br />Treasury</div>
    <div id="booz-lab-b" class="net-label" style="left:${BX}px; top:${NY}px">Booz<br />Allen</div>
    <div id="booz-doc">${[24, 52, 72, 92, 112, 132, 156].map((y, i) => `<div class="doc-bar" style="top:${y}px; width:${i === 0 ? 70 : i === 6 ? 50 : 104 - (i % 3) * 16}px${i === 0 ? "; height:12px; background:#13213a" : ""}"></div>`).join("")}</div>
    <div id="booz-strike" data-layout-allow-occlusion></div>
    <div class="cx-block">
      <div id="booz-one">${esc(BRIEF.booz1)}</div>
      <p id="booz-line"><span id="booz-l1">${words(before)}</span> <span id="booz-l2">${words(after)}</span></p>
    </div>`,
    js: `${fadeIn("#booz-name", 0.1)}
    tl.fromTo(["#booz-node-t", "#booz-node-b"], { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.45, ease: "back.out(1.4)", stagger: 0.12 }, 0.15);
    ${fadeIn(["#booz-lab-t", "#booz-lab-b"], 0.45, 0.25)}
    // "depend on one customer": the contract joins them.
    tl.fromTo("#booz-link-l", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.out" }, ${r2(T.boozOne - 0.4)});
    tl.fromTo("#booz-link-r", { scaleX: 0, transformOrigin: "100% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.out" }, ${r2(T.boozOne - 0.4)});
    tl.fromTo("#booz-doc", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${r2(T.boozOne - 0.1)});
    ${blurIn("#booz-one", T.boozOne)}
    ${wordsIn("#booz-l1", T.boozWhen)}
    // "cancelled": the contract is struck and the link snaps.
    tl.fromTo("#booz-strike", { scaleX: 0, rotation: -28, transformOrigin: "0% 50%" }, { scaleX: 1, rotation: -28, duration: 0.25, ease: "power3.out" }, ${T.boozStrike});
    tl.to("#booz-link-l", { rotation: 14, stroke: "${BRICK}", opacity: 0.7, duration: 0.4, ease: "power2.in" }, ${r2(T.boozStrike + 0.15)});
    tl.to("#booz-link-r", { rotation: -14, stroke: "${BRICK}", opacity: 0.7, duration: 0.4, ease: "power2.in" }, ${r2(T.boozStrike + 0.15)});
    tl.to("#booz-doc", { opacity: 0.55, duration: 0.4 }, ${r2(T.boozStrike + 0.2)});
    // "shares fall sharply"
    tl.fromTo("#booz-arrow", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${T.boozFall});
    tl.to("#booz-node-b", { fill: "#8C6E3C", duration: 0.4 }, ${T.boozFall});
    ${wordsIn("#booz-l2", T.boozFall)}`,
  });
}

// ───────────────────────────── 6 · FLOW ─────────────────────────────
{
  const steps = ["Budget", "Contract", "Delivery", "Revenue"];
  same("flow", steps.join(" → "));
  same("flowSmall", BRIEF.flowSmall);
  const times = [T.fBudget, T.fContract, T.fDelivery, T.fRevenue];
  files.flow = scene({
    id: "flow",
    style: `    #flow-stack { position: absolute; left: 190px; right: 190px; top: 380px; display: flex; flex-direction: column; align-items: center; }
    .flow-box { width: 100%; height: 132px; border: 4px solid rgba(244, 241, 234, 0.45); display: flex; align-items: center; justify-content: center; font-family: "Anton", sans-serif; font-size: 72px; text-transform: uppercase; color: rgba(244, 241, 234, 0.55); }
    .flow-arrow { width: 60px; height: 70px; margin: 10px 0; fill: rgba(244, 241, 234, 0.45); }
    #flow-small { position: absolute; left: 72px; right: 72px; bottom: 340px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 44px; line-height: 1.22; color: rgba(244, 241, 234, 0.9); }`,
    body: `    <div id="flow-stack">
      ${steps.map((s, i) => `<div id="flow-box-${i}" class="flow-box">${s}</div>${i < 3 ? `<svg id="flow-arrow-${i}" class="flow-arrow" viewBox="0 0 60 70"><path d="M22 0 H38 V44 H56 L30 70 L4 44 H22 Z" /></svg>` : ""}`).join("\n      ")}
    </div>
    <p id="flow-small" class="cx-serif">${words(BRIEF.flowSmall)}</p>`,
    js: `${fadeIn(["#flow-box-0", "#flow-box-1", "#flow-box-2", "#flow-box-3", "#flow-arrow-0", "#flow-arrow-1", "#flow-arrow-2"], 0.0, 0.3)}
    ${times.map((tt, i) => `tl.fromTo("#flow-box-${i}", { backgroundColor: "rgba(217,169,85,0)", color: "rgba(244,241,234,0.55)", borderColor: "rgba(244,241,234,0.45)" }, { backgroundColor: "rgba(217,169,85,1)", color: "#13213A", borderColor: "#D9A955", duration: 0.3, ease: "power2.out" }, ${r2(tt)});${i < 3 ? `\n    tl.fromTo("#flow-arrow-${i}", { fill: "rgba(244,241,234,0.45)" }, { fill: "#D9A955", duration: 0.25 }, ${r2(tt + 0.15)});` : ""}`).join("\n    ")}
    ${wordsIn("#flow-small", T.fSmall)}`,
  });
}

// ───────────────────────────── 7 · ENDING ─────────────────────────────
{
  same("ending", "Strong demand ≠", "a rising share price.");
  files.ending = scene({
    id: "ending",
    style: `    #end-line { font-size: 104px; line-height: 1.0; }
    #end-line .cx-gold { color: var(--color-gold, #d9a955); }`,
    body: `    <div class="cx-push" id="ending-push">${shot("ending-shot", "placeholder-trading.jpg", "A trading screen", 0, S.ending.dur)}</div>
    <div class="cx-fade-bottom is-tall"></div>
    ${credit("ending", "Footage: [credit]")}
    <div class="cx-block">
      <h2 id="end-line" class="cx-anton">${words("Strong demand **≠**")}<br />${words("a rising share price.")}</h2>
    </div>`,
    js: `tl.fromTo("#ending-push", { scale: 1.0 }, { scale: 1.04, duration: ${S.ending.dur}, ease: "none" }, 0);
    ${wordsIn("#end-line", 0.08)}`,
  });
}

// ───────────────────────────── 8 · END CARD ─────────────────────────────
{
  same("advice", BRIEF.advice);
  same("sources", BRIEF.sources);
  same("dateLine", BRIEF.dateLine);
  files.endcard = scene({
    id: "endcard",
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 560px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #ec-logo { width: 520px; height: auto; }
    #ec-slogan { margin-top: 40px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-advice { margin-top: 40px; padding: 12px 26px 10px; border: 3px solid var(--color-navy, #13213a); font-weight: 700; font-size: 36px; letter-spacing: 0.14em; text-transform: uppercase; }
    #ec-rule { width: 88px; height: 3px; margin: 40px 0 36px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 40px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 96px; right: 96px; bottom: 340px; text-align: center; color: var(--color-grey, #6f6f6f); font-size: 30px; line-height: 1.4; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `    <div id="ec-ground"></div>
    <div id="ec-stack" class="cx-serif">
      <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="ec-slogan">Ceteris · All else is never equal</p>
      <p id="ec-advice">${esc(BRIEF.advice)}</p>
      <div id="ec-rule"></div>
      <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <div id="ec-small" class="cx-serif">
      <p id="ec-sources">${esc(BRIEF.sources)}</p>
      <p id="ec-date">${esc(BRIEF.dateLine)}</p>
      <p id="ec-credits">Footage: [credits]</p>
    </div>`,
    js: `tl.fromTo("#ec-ground", { backgroundColor: "#13213A" }, { backgroundColor: "#F4F1EA", duration: 0.4, ease: "power2.inOut" }, 0);
    ${blurIn("#ec-logo", 0.2)}
    ${fadeIn(["#ec-slogan", "#ec-advice"], 0.3)}
    tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, 0.4);
    ${fadeIn(["#ec-cta", "#ec-small"], 0.3)}`,
  });
}

// CHROME — tag and the Seal until the end card.
files.chrome = `<template>
  <!-- Generated by tools/build-reel.mjs. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #chrome-top { position: absolute; left: 0; right: 0; top: 0; height: 460px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.62) 0%, rgba(19, 33, 58, 0.5) 22%, rgba(19, 33, 58, 0.3) 48%, rgba(19, 33, 58, 0.12) 72%, rgba(19, 33, 58, 0) 100%); }
    #chrome-tag { position: absolute; left: 72px; top: 212px; padding: 12px 20px 10px; background: var(--color-gold, #d9a955); color: var(--color-navy, #13213a); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; }
    #chrome-logo { position: absolute; right: 72px; top: 200px; width: 226px; height: auto; filter: drop-shadow(0 2px 10px rgba(19, 33, 58, 0.45)); }
  </style>
  <div id="root" data-composition-id="chrome" data-width="1080" data-height="1920">
    <div id="chrome-top" data-layout-allow-occlusion></div>
    <div id="chrome-tag">Explainer</div>
    <img id="chrome-logo" src="assets/brand/ceteris-logo-compact-reversed.svg" alt="Ceteris" />
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.to(["#chrome-tag", "#chrome-logo", "#chrome-top"], { opacity: 0, duration: 0.2, ease: "power2.in" }, ${r2(CHROME_END - 0.25)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
const VOICE = [[1, S.hook.start + V.hook], [2, S.case.start + V.cas], [3, S.rheinmetall.start + V.rhm], [4, S.lockheed.start + V.lmt], [5, S.booz.start + V.booz], [6, S.flow.start + V.flow], [7, S.ending.start + V.end]];
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track = 1) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "Are defence stocks a cheat code for investors?" -->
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
    <title>Are defence stocks a cheat code for investors?</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
      #chrome { z-index: 10; }
    </style>
  </head>
  <body>
    <!--
${SCENES.map((s) => `      ${s.id.padEnd(12)} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${SCENES.map((s) => host(s.id, s.start, s.dur)).join("\n")}
${host("chrome", 0, CHROME_END, 2)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${r2(t0)}" data-duration="${vo(n).dur}" data-track-index="3" data-volume="1"></audio>`).join("\n")}
${MUSIC ? `      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="1"></audio>` : "      <!-- no music yet -->"}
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
writeFileSync(join(ROOT, "assets/audio/voice-timeline.json"), JSON.stringify({ total: TOTAL, voice: VOICE.map(([n, t0]) => [r2(t0), r2(t0 + vo(n).dur)]) }, null, 1));
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s`);
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
console.log(CHECKS.length ? CHECKS.join("\n") : "price data: none in data/ (charts drawn as marked placeholders; −60% and $692 marked TO CONFIRM)");
