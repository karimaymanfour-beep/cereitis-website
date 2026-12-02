// build-reel.mjs: writes every composition of "Are defence stocks a cheat code for investors?"
//
// Every on-screen line is checked against the brief (BRIEF below); every beat is timed to the
// ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py).
//
// Price lines: the daily closes in data/ (tools/fetch-prices.py pulls them from Yahoo Finance).
//   data/rheinmetall-xetra-2026.csv   Date,Close,High  (Xetra, RHM.DE, EUR)
//   data/lockheed-nyse-2026.csv       Date,Close,High  (NYSE, LMT, USD)
// With them the real lines are drawn with a price axis, and "about −60%" and "$692 (2 March)"
// are checked against the data: a figure that doesn't match keeps a TO CONFIRM chip, and the
// build prints why. Without them the charts fall back to a marked placeholder sketch.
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
// Figures from the brief's body, used in graphics (Rheinmetall Q3 2026 statement, brief source [3]).
const FACTS = { backlogPrev: "€56.7bn", backlogNow: "€78bn", backlogPrevDate: "Sep 2025", backlogNowDate: "Sep 2026" };
const plain = (m) => m.replace(/\[\[|\]\]|\{\{|\}\}|\*\*|==/g, "");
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
// Words arrive one by one; **bold** runs are gold; ==phrase== gets the gold highlight band
// (the brand's cx-hl), id'd `${pfx}-hl1`, `-hl2`… so it can sweep in on the spoken word.
// One copy of the words: a gold band sweeps in under them while their colour wipes from cream
// to navy in step (background-clip: text), so the band and the colour move together.
const hl = (id, text) => `<span class="cx-w hlx" id="${id}"><span class="hlx-band" data-layout-allow-occlusion></span><span class="hlx-txt" data-layout-allow-overflow>${esc(text)}</span></span>`;
function words(markup, pfx = "w") {
  const out = [];
  const re = /==(.+?)==|\*\*(.+?)\*\*|(\S+)/g;
  let m, k = 0;
  while ((m = re.exec(markup))) {
    if (m[1]) out.push(hl(`${pfx}-hl${++k}`, m[1]));
    else if (m[2]) out.push(...m[2].split(" ").map((w) => `<span class="cx-w cx-gold">${glyph(esc(w))}</span>`));
    else out.push(`<span class="cx-w">${glyph(esc(m[3]))}</span>`);
  }
  return out.join(" ");
}
const sweep = (id, t0) => `tl.fromTo("#${id} .hlx-band", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.inOut" }, ${r2(t0)});
    tl.fromTo("#${id} .hlx-txt", { backgroundPosition: "100% 0%" }, { backgroundPosition: "0% 0%", duration: 0.4, ease: "power2.inOut" }, ${r2(t0)});`;
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.05 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.3) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, ${r2(t0)});`;
const chip = (id) => `<span id="${id}" class="confirm-chip">To confirm</span>`;
const GLYPH_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-ne { width: 0.5em; height: 0.82em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .hlx { position: relative; display: inline-block; white-space: nowrap; }
    .hlx-band { position: absolute; left: -0.12em; right: -0.12em; top: 6%; bottom: 2%; background: var(--color-gold, #d9a955); }
    .hlx-txt { position: relative; display: inline-block; padding: 0 0.12em; margin: 0 -0.12em; color: transparent; background-image: linear-gradient(to right, #13213a 50%, #f4f1ea 50%); background-size: 200% 100%; background-position: 100% 0%; -webkit-background-clip: text; background-clip: text; }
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
// Photos sit in a 1080 × 780 band at the top of their beat and bleed into the navy below.
// The grade (cooler, darker, less saturated, so they sit in the palette) is a HyperFrames
// media treatment; the fade is the brand's navy fade. Credits are on the end card.
const GRADING = JSON.stringify({ adjust: { exposure: -0.12, contrast: -0.04, temperature: -0.12, saturation: -0.38 } });
const PLATE_H = 780;
const bleed = (h) => `linear-gradient(to bottom, rgba(19, 33, 58, 0.92) 0px, rgba(19, 33, 58, 0.42) 230px, rgba(19, 33, 58, 0.3) ${Math.round(h * 0.46)}px, rgba(19, 33, 58, 0.55) ${Math.round(h * 0.64)}px, rgba(19, 33, 58, 0.88) ${Math.round(h * 0.83)}px, #13213a ${h}px)`;
const plate = (id, file, alt, dur, shift = 0, h = PLATE_H) => `<div id="${id}-plate" class="plate" style="height:${h}px" data-layout-allow-overflow><img id="${id}-photo" class="clip" data-start="0" data-duration="${dur}" src="assets/footage/${file}" alt="${esc(alt)}" data-color-grading='${GRADING}' style="top:${shift}px; height:${h}px" data-layout-allow-overflow /></div>
    <div id="${id}-bleed" class="plate-bleed" style="height:${h + 2}px; background:${bleed(h)}"></div>${shift ? `
    <div id="${id}-topfade" style="position:absolute; left:0; top:0; width:1080px; height:${shift + 200}px; background:linear-gradient(to bottom, #13213a 0px, #13213a ${shift + 6}px, rgba(19, 33, 58, 0) ${shift + 200}px)"></div>` : ""}`;
const plateJs = (id, dur) => `tl.fromTo("#${id}-photo", { scale: 1.0 }, { scale: 1.06, duration: ${dur}, ease: "none" }, 0);`;
const PLATE_CSS = `    .plate { position: absolute; left: 0; top: 0; width: 1080px; height: ${PLATE_H}px; overflow: hidden; }
    .plate img { position: absolute; left: 0; width: 1080px; height: ${PLATE_H}px; object-fit: cover; }
    .plate-bleed { position: absolute; left: 0; top: 0; width: 1080px; }`;
// One-colour logos (tools/make-logos.py): cream marks, no tiles.
const logo = (file, alt) => `<img class="co-logo" src="assets/logos/${file}" alt="${esc(alt)}" />`;
const files = {};

// ───────────────────────────── price charts ─────────────────────────────
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
function loadPrices(name) {
  const p = join(ROOT, "data", name);
  if (!existsSync(p)) return null;
  const [head, ...rows] = readFileSync(p, "utf8").trim().split(/\r?\n/);
  const col = head.toLowerCase().split(",").map((c) => c.trim());
  const iD = col.indexOf("date"), iC = col.indexOf("close"), iH = col.indexOf("high");
  return rows.map((l) => l.split(","))
    .map((f) => ({ day: f[iD], d: day(f[iD]), c: +f[iC], h: iH < 0 ? NaN : +f[iH] }))
    .filter((r) => !isNaN(r.c)).sort((a, b) => a.d - b.d);
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => `${+iso.slice(8, 10)} ${MON[+iso.slice(5, 7) - 1]}`;
const upTo = (data) => (data ? ` to ${shortDate(data.at(-1).day)}` : "");
const pct = (a, b) => ((b / a - 1) * 100).toFixed(1);
const money = (cur, v) => cur + Math.round(v).toLocaleString("en-GB");
const D0 = day("2026-01-01"), D1 = day("2026-12-02");
// The plot leaves the right edge free for the price axis and the price tags, as trading screens do.
const BOX = { x0: 72, x1: 876, y0: 830, y1: 1200 };
const TAG_W = 122;
function niceTicks(a, b, n = 5) {
  const raw = (b - a) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((v) => v >= raw);
  const out = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(v);
  return out;
}
// Keep a centred label inside the 72 px side margins.
const labelX = (x, text, px = 28) => { const half = text.length * px * 0.27; return r2(Math.min(Math.max(x, 72 + half), 1008 - half)); };
function priceChart({ id, data, schematic, markers, cur, source, exchange, peakRef = false, box = BOX }) {
  const { x0, x1, y0, y1 } = box;
  const xOf = (d) => r2(x0 + ((d - D0) / (D1 - D0)) * (x1 - x0));
  let line, area = "", yAt, back = "", front = "";
  if (data) {
    const lo = Math.min(...data.map((r) => r.c)), hi = Math.max(...data.map((r) => r.c));
    const a = lo - (hi - lo) * 0.14, b = hi + (hi - lo) * 0.06;
    const yOf = (c) => r2(y1 - ((c - a) / (b - a)) * (y1 - y0));
    line = "M" + data.map((r) => `${xOf(r.d)},${yOf(r.c)}`).join("L");
    area = `${line}L${xOf(data.at(-1).d)},${y1}L${xOf(data[0].d)},${y1}Z`;
    yAt = (d) => yOf(data.reduce((p, q) => (Math.abs(q.d - d) < Math.abs(p.d - d) ? q : p)).c);
    const last = data.at(-1), peak = data.reduce((p, q) => (q.c > p.c ? q : p));
    const tags = [{ key: "last", v: last.c }].concat(peakRef ? [{ key: "peak", v: peak.c }] : []);
    const ticks = niceTicks(a, b).filter((v) => tags.every((tg) => Math.abs(yOf(v) - yOf(tg.v)) > 42));
    back = ticks.map((v) => `<line class="chart-grid" x1="${x0}" y1="${yOf(v)}" x2="${x1}" y2="${yOf(v)}" /><text class="chart-y" x="${x1 + 16}" y="${yOf(v) + 10}">${money(cur, v)}</text>`).join("\n        ");
    if (peakRef) front += `<line id="${id}-ref" class="chart-ref" x1="${xOf(peak.d)}" y1="${yOf(peak.c)}" x2="${x1 + 10}" y2="${yOf(peak.c)}" />
        <circle id="${id}-peakdot" class="chart-dot" cx="${xOf(peak.d)}" cy="${yOf(peak.c)}" r="9" />`;
    front += tags.map((tg) => `
        <g id="${id}-tag-${tg.key}" class="chart-tag is-${tg.key}"><rect x="${x1 + 8}" y="${yOf(tg.v) - 24}" width="${TAG_W}" height="48" rx="6" /><text x="${x1 + 8 + TAG_W / 2}" y="${yOf(tg.v) + 10}">${money(cur, tg.v)}</text></g>`).join("");
  } else {
    // A sketch through the brief's event dates only: not prices, and marked as such.
    const yOf = (v) => r2(y1 - v * (y1 - y0));
    line = "M" + schematic.map(([d, v]) => `${xOf(day(d))},${yOf(v)}`).join("L");
    yAt = (d) => { for (let i = 1; i < schematic.length; i++) { const [da, va] = schematic[i - 1], [db, vb] = schematic[i]; const ta = day(da), tb = day(db); if (d <= tb) return yOf(va + ((d - ta) / (tb - ta)) * (vb - va)); } return yOf(schematic.at(-1)[1]); };
  }
  const months = ["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m, i) => `<text class="chart-m" x="${xOf(Date.UTC(2026, i * 2, 15))}" y="${y1 + 40}">${m}</text>`).join("");
  const mk = markers.map((m, i) => {
    const x = xOf(day(m.date)), y = yAt(day(m.date));
    return `<g id="${id}-mk${i}" class="chart-mk"><line x1="${x}" y1="${y0 - 30}" x2="${x}" y2="${y1}" /><circle cx="${x}" cy="${y}" r="9" /><text x="${labelX(x, m.label)}" y="${y0 - 74}" text-anchor="middle">${esc(m.label)}</text><text class="mk-note" x="${labelX(x, m.note)}" y="${y0 - 42}" text-anchor="middle">${esc(m.note)}</text></g>`;
  }).join("\n        ");
  const html = `<div id="${id}-chart" class="chart">
      <svg id="${id}-back" viewBox="0 0 1080 1920" class="chart-svg">
        ${back}
        <line class="chart-axis" x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" />
        ${months}
      </svg>
      <div id="${id}-linewrap" class="chart-linewrap"><svg viewBox="0 0 1080 1920" class="chart-svg">
        <defs><linearGradient id="${id}-grad" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${GOLD}" stop-opacity="0.32" /><stop offset="1" stop-color="${GOLD}" stop-opacity="0" /></linearGradient></defs>
        ${area ? `<path class="chart-area" d="${area}" fill="url(#${id}-grad)" />` : ""}
        <path class="chart-line${data ? "" : " is-sketch"}" d="${line}" />
      </svg></div>
      <svg viewBox="0 0 1080 1920" class="chart-svg">
        ${mk}
        ${front}
      </svg>
      ${data ? "" : `<div id="${id}-placeholder" class="chart-placeholder">Placeholder sketch · awaiting ${esc(exchange)} data</div>`}
      <div id="${id}-source" class="chart-source" style="top:${y1 + 66}px">Source: ${esc(source)}</div>
    </div>`;
  // The line is revealed left to right across the plot only, so it lands on the latest close on time.
  const js = (tDraw, dur) => `tl.fromTo("#${id}-linewrap", { clipPath: "inset(0px ${1080 - x0}px 0px 0px)" }, { clipPath: "inset(0px ${1080 - x1 - 8}px 0px 0px)", duration: ${dur}, ease: "power1.inOut" }, ${r2(tDraw)});
    ${fadeIn([`#${id}-back`, `#${id}-source`].concat(data ? [] : [`#${id}-placeholder`]), tDraw - 0.15, 0.3)}
    ${data ? fadeIn(`#${id}-tag-last`, tDraw + dur - 0.1, 0.25) : ""}`;
  const drop = (t0) => (peakRef && data ? `tl.fromTo("#${id}-peakdot", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.25, ease: "back.out(2)" }, ${r2(t0)});
    tl.fromTo("#${id}-ref", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.45, ease: "power2.out" }, ${r2(t0 + 0.1)});
    ${fadeIn(`#${id}-tag-peak`, t0 + 0.45, 0.25)}
    tl.fromTo("#${id}-tag-last", { scale: 1 }, { scale: 1.12, transformOrigin: "50% 50%", duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 }, ${r2(t0 + 0.7)});` : "");
  return { html, js, drop, markerIds: markers.map((_, i) => `#${id}-mk${i}`) };
}
const CHART_CSS = `    .chart { position: absolute; inset: 0; }
    .chart-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .chart-linewrap { position: absolute; inset: 0; }
    .chart-line { fill: none; stroke: ${GOLD}; stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
    .chart-line.is-sketch { stroke: #8a8f98; stroke-dasharray: 14 12; }
    .chart-grid { stroke: rgba(244, 241, 234, 0.16); stroke-width: 2; }
    .chart-axis { stroke: rgba(244, 241, 234, 0.45); stroke-width: 2; }
    .chart-m { fill: rgba(244, 241, 234, 0.75); font-family: "Tinos", "Times New Roman", serif; font-size: 28px; text-anchor: middle; }
    .chart-y { fill: rgba(244, 241, 234, 0.75); font-family: "Tinos", "Times New Roman", serif; font-size: 28px; }
    .chart-mk line { stroke: rgba(244, 241, 234, 0.55); stroke-width: 2; stroke-dasharray: 4 6; }
    .chart-mk circle { fill: ${GOLD}; stroke: #13213a; stroke-width: 3; }
    .chart-mk text.mk-note { font-weight: 400; font-style: italic; letter-spacing: 0; fill: rgba(244, 241, 234, 0.88); }
    .chart-mk text { fill: var(--color-cream, #f4f1ea); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.06em; }
    .chart-ref { stroke: rgba(244, 241, 234, 0.75); stroke-width: 2; stroke-dasharray: 8 8; }
    .chart-dot { fill: var(--color-cream, #f4f1ea); stroke: #13213a; stroke-width: 3; }
    .chart-tag rect { fill: ${GOLD}; }
    .chart-tag text { fill: #13213a; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; text-anchor: middle; }
    .chart-tag.is-peak rect { fill: #13213a; stroke: var(--color-cream, #f4f1ea); stroke-width: 2; }
    .chart-tag.is-peak text { fill: var(--color-cream, #f4f1ea); }
    .chart-placeholder { position: absolute; left: 80px; right: 80px; top: ${(BOX.y0 + BOX.y1) / 2 - 34}px; padding: 14px 10px 12px; text-align: center; border: 3px dashed ${BRICK}; background: rgba(19, 33, 58, 0.8); color: #e4826f; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.03em; text-transform: uppercase; }
    .chart-source { position: absolute; left: 72px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.78); }
    .co-head { position: absolute; left: 72px; top: 548px; display: flex; align-items: center; gap: 26px; }
    .co-logo { flex: none; height: 92px; width: auto; }
    .co-name { font-family: "Anton", sans-serif; font-size: 84px; line-height: 1; color: var(--color-cream, #f4f1ea); text-transform: uppercase; }
    .co-sub { position: absolute; left: 72px; top: 662px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 34px; color: rgba(244, 241, 234, 0.82); }
    .facts { position: absolute; left: 72px; right: 72px; bottom: 340px; }
    .fact { font-family: "Tinos", "Times New Roman", serif; font-size: 48px; line-height: 1.2; color: var(--color-cream, #f4f1ea); margin-top: 14px; }
    .fact .cx-gold { font-weight: 700; }`;

// ───────────────────────────── 1 · HOOK ─────────────────────────────
{
  same("hook", "Are defence stocks", "a cheat code", "for investors?");
  // Rheinmetall's chief executive between the German and French defence ministers, in front
  // of a tank, as a tall band that fades into the navy above the question.
  const HOOK_H = 1100;
  files.hook = scene({
    id: "hook",
    style: `${PLATE_CSS}
    #hook-a, #hook-c { display: block; font-size: 66px; line-height: 1.02; }
    #hook-b { display: block; font-size: 150px; line-height: 0.95; color: var(--color-gold, #d9a955); }`,
    body: `    ${plate("hook", "hook-rheinmetall.jpg", "Rheinmetall's chief executive with the German and French defence ministers in front of a tank", S.hook.dur, 0, HOOK_H)}
    <div class="cx-block">
      <h1 class="cx-anton"><span id="hook-a">Are defence stocks</span><span id="hook-b">a cheat code</span><span id="hook-c">for investors?</span></h1>
    </div>`,
    js: `tl.fromTo("#hook-photo", { scale: 1.0 }, { scale: 1.08, transformOrigin: "50% 35%", duration: ${S.hook.dur}, ease: "power1.out" }, 0);
    ${blurIn("#hook-a", 0.05)}
    ${blurIn("#hook-b", T.hook2)}
    ${blurIn("#hook-c", T.hook2 + 0.12)}`,
  });
}

// ───────────────────────────── 2 · THE CASE: bars ─────────────────────────────
{
  same("nato", "NATO allies: ==5% of GDP== by 2035");
  same("bars", "European defence stocks +450% vs MSCI Europe +40%");
  same("barsLabel", BRIEF.barsLabel);
  const BASE = 1270, MAXH = 450, W = 300;
  const hDef = MAXH, hMsci = Math.round((40 / 450) * MAXH);
  files.case = scene({
    id: "case",
    style: `    #case-nato { position: absolute; left: 72px; right: 72px; top: 520px; font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 66px; line-height: 1.04; color: var(--color-cream, #f4f1ea); }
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
${PLATE_CSS}
    #case-label { position: absolute; left: 72px; right: 72px; top: ${BASE + 120}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 30px; color: rgba(244, 241, 234, 0.8); }`,
    body: `    ${plate("case", "nato-hall.jpg", "NATO council hall", S.case.dur)}
    <div id="case-nato">${words("NATO allies: ==5% of GDP== by 2035", "case")}</div>
    <div id="case-bar-def" class="bar"></div>
    <div id="case-bar-msci" class="bar"></div>
    <div id="case-base"></div>
    <div id="case-val-def" class="bar-val">+450%</div>
    <div id="case-val-msci" class="bar-val">+40%</div>
    <div id="case-name-def" class="bar-name">European defence stocks</div>
    <div id="case-name-msci" class="bar-name">MSCI Europe</div>
    <div id="case-label">${esc(BRIEF.barsLabel)}</div>`,
    js: `${plateJs("case", S.case.dur)}
    ${blurIn("#case-nato", T.nato)}
    ${sweep("case-hl1", V.cas + at(2, "5"))}
    ${fadeIn(["#case-base", "#case-name-def", "#case-name-msci", "#case-label"], T.bars - 0.2)}
    tl.fromTo("#case-bar-def", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: ${r2(T.bars450 - T.bars)}, ease: "power2.inOut" }, ${T.bars});
    tl.fromTo("#case-bar-msci", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, ${r2(T.bars + 0.3)});
    ${blurIn("#case-val-msci", T.bars + 0.85)}
    ${blurIn("#case-val-def", T.bars450)}`,
  });
}

// ───────────────────────────── 3 · RHEINMETALL ─────────────────────────────
const CHECKS = [];
const RHM = loadPrices("rheinmetall-xetra-2026.csv");
const LMT = loadPrices("lockheed-nyse-2026.csv");
{
  same("rhm1", "Backlog: ==€78bn== (record)");
  same("rhm2", "2026 sales outlook ==cut twice==");
  same("rhm3", "Shares ==about −60%== from January peak");
  const data = RHM;
  let confirmed = false;
  if (data) {
    const jan = data.filter((r) => r.day.startsWith("2026-01"));
    const peak = jan.reduce((p, q) => (q.c > p.c ? q : p)), high = jan.reduce((p, q) => (q.h > p.h ? q : p)), last = data.at(-1);
    const drop = +pct(peak.c, last.c);
    confirmed = Math.abs(drop - -60) <= 2.5;
    CHECKS.push(`Rheinmetall: January peak close €${peak.c} (${peak.day}; intraday high €${high.h} on ${high.day}), latest close €${last.c} (${last.day}): ${drop}% from the peak close, ${pct(high.h, last.c)}% from the intraday high: ${confirmed ? "matches" : "does NOT match"} "about −60%"`);
    const move = (d) => { const i = data.findIndex((r) => r.day === d); return i > 0 ? `${pct(data[i - 1].c, data[i].c)}% (close to close)` : "no data"; };
    CHECKS.push(`Rheinmetall day moves: 11 Mar ${move("2026-03-11")} [brief: fell over 7%]; 6 Aug ${move("2026-08-06")}; 5 Nov ${move("2026-11-05")} [brief: closed 13% lower, Reuters]`);
  }
  const chart = priceChart({
    id: "rhm", data, cur: "€", source: `Xetra daily closes${upTo(RHM)}, via Yahoo Finance`, exchange: "Xetra", peakRef: true,
    schematic: [["2026-01-02", 0.72], ["2026-01-20", 1.0], ["2026-03-10", 0.86], ["2026-03-11", 0.78], ["2026-08-05", 0.56], ["2026-08-06", 0.48], ["2026-11-04", 0.36], ["2026-11-05", 0.2], ["2026-12-01", 0.18]],
    // The brief's three markers (sources [4] [5] [7]).
    markers: [{ date: "2026-03-11", label: "11 Mar", note: "2026 guidance" }, { date: "2026-08-06", label: "6 Aug", note: "1st outlook cut" }, { date: "2026-11-05", label: "5 Nov", note: "2nd outlook cut" }],
  });
  const tDraw = 0.45;
  files.rheinmetall = scene({
    id: "rheinmetall",
    style: `${CHART_CSS}
${PLATE_CSS}`,
    body: `    ${plate("rhm", "rheinmetall-hall.jpg", "Rheinmetall hall", S.rheinmetall.dur)}
    <div id="rhm-head" class="co-head">${logo("rheinmetall-mono.png", "Rheinmetall logo")}<div id="rhm-name" class="co-name">Rheinmetall</div></div>
    <div id="rhm-sub" class="co-sub">Share price, 2026</div>
    ${chart.html}
    <div class="facts">
      <p id="rhm-f1" class="fact">${words("Backlog: ==€78bn== (record)", "rhm1")}</p>
      <p id="rhm-f2" class="fact">${words("2026 sales outlook ==cut twice==", "rhm2")}</p>
      <p id="rhm-f3" class="fact">${words("Shares ==about −60%== from January peak", "rhm3")}${confirmed ? "" : chip("rhm-chip")}</p>
    </div>`,
    js: `${plateJs("rhm", S.rheinmetall.dur)}
    ${blurIn("#rhm-head", 0.05)}
    ${fadeIn("#rhm-sub", 0.25)}
    ${chart.js(tDraw, 1.5)}
    ${fadeIn(chart.markerIds[0], tDraw + 0.35)}
    ${wordsIn("#rhm-f1", T.rhmBacklog)}
    ${sweep("rhm1-hl1", T.rhmBacklog + 0.3)}
    ${wordsIn("#rhm-f2", T.rhmCuts)}
    ${sweep("rhm2-hl1", V.rhm + at(3, "cuts"))}
    ${fadeIn(chart.markerIds.slice(1), T.rhmCuts + 0.15)}
    ${wordsIn("#rhm-f3", T.rhmDrop)}
    ${sweep("rhm3-hl1", V.rhm + at(3, "60"))}
    ${chart.drop(T.rhmDrop + 0.1)}
    ${confirmed ? "" : fadeIn("#rhm-chip", T.rhmDrop + 0.5)}`,
  });
}

// ───────────────────────────── 4 · LOCKHEED MARTIN ─────────────────────────────
{
  same("lmt1", "Peak: ==$692== (2 March)");
  same("lmt2", "Q1 results ==below forecasts==");
  same("lmt3", "==4 Nov: −6.5%== after the US midterms");
  const data = LMT;
  let confirmed = false, peakNote = "2026 peak";
  if (data) {
    // "$692" is the intraday high (the High column); the chart line is daily closes.
    const mar2 = data.find((r) => r.day === "2026-03-02"), top = data.reduce((p, q) => (q.h > p.h ? q : p)), last = data.at(-1);
    confirmed = !!mar2 && Math.abs(mar2.h - 692) < 1 && top.day === "2026-03-02";
    if (confirmed) peakNote = "intraday high $692";
    const i4 = data.findIndex((r) => r.day === "2026-11-04");
    CHECKS.push(`Lockheed: 2 March intraday high $${mar2?.h}, close $${mar2?.c}; 2026's highest intraday high $${top.h} on ${top.day}: ${confirmed ? "matches" : "does NOT match"} "$692 (2 March)". Latest close $${last.c} (${last.day}). 4 Nov ${i4 > 0 ? pct(data[i4 - 1].c, data[i4].c) + "% close to close" : "no data"} [brief: −6.5% in morning trading, Reuters]`);
  }
  const chart = priceChart({
    id: "lmt", data, cur: "$", source: `NYSE daily closes${upTo(LMT)}, via Yahoo Finance`, exchange: "NYSE",
    schematic: [["2026-01-02", 0.55], ["2026-03-02", 1.0], ["2026-04-20", 0.84], ["2026-04-22", 0.66], ["2026-11-03", 0.58], ["2026-11-04", 0.44], ["2026-12-01", 0.42]],
    // The brief's two markers (sources [9] [11]).
    markers: [{ date: "2026-03-02", label: "2 Mar", note: peakNote }, { date: "2026-11-04", label: "4 Nov", note: "after the midterms" }],
  });
  files.lockheed = scene({
    id: "lockheed",
    style: `${CHART_CSS}
${PLATE_CSS}`,
    body: `    ${plate("lmt", "lockheed-sign.jpg", "Lockheed Martin Aeronautics sign", S.lockheed.dur)}
    <div id="lmt-head" class="co-head">${logo("lockheed-martin-mono.png", "Lockheed Martin logo")}<div id="lmt-name" class="co-name">Lockheed Martin</div></div>
    <div id="lmt-sub" class="co-sub">Share price, 2026</div>
    ${chart.html}
    <div class="facts">
      <p id="lmt-f1" class="fact">${words("Peak: ==$692== (2 March)", "lmt1")}${confirmed ? "" : chip("lmt-chip")}</p>
      <p id="lmt-f2" class="fact">${words("Q1 results ==below forecasts==", "lmt2")}</p>
      <p id="lmt-f3" class="fact">${words("==4 Nov: −6.5%== after the US midterms", "lmt3")}</p>
    </div>`,
    js: `${plateJs("lmt", S.lockheed.dur)}
    ${blurIn("#lmt-head", 0.05)}
    ${fadeIn("#lmt-sub", 0.2)}
    ${chart.js(0.25, 1.4)}
    ${fadeIn(chart.markerIds[0], T.lmtPeak)}
    ${wordsIn("#lmt-f1", T.lmtPeak + 0.05)}
    ${sweep("lmt1-hl1", T.lmtPeak + 0.35)}
    ${confirmed ? "" : fadeIn("#lmt-chip", T.lmtPeak + 0.4)}
    ${wordsIn("#lmt-f2", T.lmtQ1)}
    ${sweep("lmt2-hl1", V.lmt + at(4, "missed"))}
    ${fadeIn(chart.markerIds[1], T.lmtNov)}
    ${wordsIn("#lmt-f3", T.lmtNov + 0.05)}
    ${sweep("lmt3-hl1", T.lmtNov + 0.4)}`,
  });
}

// ───────────────────────────── 5 · BOOZ ALLEN HAMILTON ─────────────────────────────
// The US flag, one colour: 13 stripes, 50 stars, cream on navy.
function flagSvg(id, w, h) {
  const sh = h / 13, cw = r2(w * 0.4), ch = r2(sh * 7);
  const star = (R) => Array.from({ length: 10 }, (_, k) => { const a = (-90 + k * 36) * Math.PI / 180, r = k % 2 ? R * 0.4 : R; return `${r2(r * Math.cos(a))},${r2(r * Math.sin(a))}`; }).join(" ");
  const stripes = [0, 2, 4, 6, 8, 10, 12].map((i) => `<rect x="0" y="${r2(i * sh)}" width="${w}" height="${r2(sh)}" />`).join("");
  const stars = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) stars.push(`<use href="#${id}-star" x="${r2((cw * ((r % 2 ? 2 : 1) + c * 2)) / 12)}" y="${r2((ch * (r + 1)) / 10)}" />`);
  return `<svg id="${id}" class="flag" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="Flag of the United States"><defs><polygon id="${id}-star" points="${star(3.6)}" /></defs><g class="flag-stripes">${stripes}</g><rect class="flag-canton" x="0" y="0" width="${cw}" height="${ch}" /><g class="flag-stars">${stars.join("")}</g><rect class="flag-frame" x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" /></svg>`;
}
{
  same("booz1", BRIEF.booz1);
  const before = "26 Jan 2026: US Treasury ==cancels all== Booz Allen contracts", after = "→ ==shares fall sharply==";
  same("booz2", before, after);
  // The building across the top; below it the customer (the US flag) and the contractor (the
  // Booz Allen logo), joined by a contract that is struck out. All one-colour line work.
  const NY = 960, TX = 232, BX = 848, CW = 280, CH = 148;
  const D = { x0: 478, y0: NY - 82, x1: 602, y1: NY + 82, fold: 30 };
  files.booz = scene({
    id: "booz",
    style: `${PLATE_CSS}
    #booz-net { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .net-link { stroke: var(--color-gold, #d9a955); stroke-width: 6; stroke-linecap: round; }
    .doc path { fill: none; stroke: var(--color-cream, #f4f1ea); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .doc path.doc-body { fill: #13213a; }
    #booz-strike { stroke: var(--color-gold, #d9a955); stroke-width: 10; stroke-linecap: round; stroke-dasharray: 212 260; }
    #booz-arrow { fill: none; stroke: var(--color-gold, #d9a955); stroke-width: 5; stroke-linejoin: round; }
    .booz-card { position: absolute; top: ${NY - CH / 2}px; width: ${CW}px; height: ${CH}px; }
    #booz-flagcard { left: ${TX - CW / 2}px; }
    .flag { display: block; }
    .flag-stripes rect, .flag-stars use { fill: var(--color-cream, #f4f1ea); }
    .flag-canton { fill: #13213a; }
    .flag-frame { fill: none; stroke: var(--color-cream, #f4f1ea); stroke-width: 3; }
    #booz-co { left: ${BX - CW / 2}px; border: 3px solid var(--color-cream, #f4f1ea); background: #13213a; display: flex; align-items: center; justify-content: center; }
    #booz-co img { height: 98px; width: auto; }
    #booz-one { font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 120px; line-height: 0.95; color: var(--color-gold, #d9a955); }
    #booz-line { font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.24; color: var(--color-cream, #f4f1ea); margin-top: 16px; }`,
    body: `    ${plate("booz", "booz-building.jpg", "Booz Allen Hamilton building", S.booz.dur, 100)}
    <svg id="booz-net" viewBox="0 0 1080 1920">
      <line id="booz-link-l" class="net-link" x1="${TX + CW / 2 + 12}" y1="${NY}" x2="540" y2="${NY}" />
      <line id="booz-link-r" class="net-link" x1="540" y1="${NY}" x2="${BX - CW / 2 - 12}" y2="${NY}" />
      <g id="booz-doc" class="doc">
        <path class="doc-body" d="M${D.x0} ${D.y0} H${D.x1 - D.fold} L${D.x1} ${D.y0 + D.fold} V${D.y1} H${D.x0} Z" />
        <path d="M${D.x1 - D.fold} ${D.y0} V${D.y0 + D.fold} H${D.x1}" />
        <path d="M${D.x0 + 20} ${D.y0 + 30} H${D.x0 + 70} M${D.x0 + 20} ${D.y0 + 62} H${D.x1 - 20} M${D.x0 + 20} ${D.y0 + 84} H${D.x1 - 20} M${D.x0 + 20} ${D.y0 + 106} H${D.x1 - 36}" />
        <path d="M${D.x0 + 22} ${D.y1 - 26} c8 -16 14 -16 18 0 s10 10 16 -4 s10 -8 16 4 M${D.x0 + 74} ${D.y1 - 18} H${D.x1 - 20}" />
      </g>
      <line id="booz-strike" x1="${540 - 84}" y1="${NY + 64}" x2="${540 + 84}" y2="${NY - 64}" />
      <path id="booz-arrow" d="M${BX - 22} ${NY + CH / 2 + 34} H${BX + 22} V${NY + CH / 2 + 100} H${BX + 50} L${BX} ${NY + CH / 2 + 162} L${BX - 50} ${NY + CH / 2 + 100} H${BX - 22} Z" />
    </svg>
    <div id="booz-flagcard" class="booz-card">${flagSvg("booz-flag", CW, CH)}</div>
    <div id="booz-co" class="booz-card">${logo("booz-allen-mono.png", "Booz Allen logo")}</div>
    <div class="cx-block">
      <div id="booz-one">${esc(BRIEF.booz1)}</div>
      <p id="booz-line"><span id="booz-l1">${words(before, "booz1")}</span> <span id="booz-l2">${words(after, "booz2")}</span></p>
    </div>`,
    js: `${plateJs("booz", S.booz.dur)}
    tl.fromTo(["#booz-flagcard", "#booz-co"], { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.4)", stagger: 0.12 }, 0.15);
    // "depend on one customer": the contract joins them.
    tl.fromTo("#booz-link-l", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.out" }, ${r2(T.boozOne - 0.4)});
    tl.fromTo("#booz-link-r", { scaleX: 0, transformOrigin: "100% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.out" }, ${r2(T.boozOne - 0.4)});
    tl.fromTo("#booz-doc", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${r2(T.boozOne - 0.1)});
    ${blurIn("#booz-one", T.boozOne)}
    ${wordsIn("#booz-l1", T.boozWhen)}
    // "cancelled": the contract is struck out and the links break.
    tl.fromTo("#booz-strike", { strokeDashoffset: 230 }, { strokeDashoffset: 0, duration: 0.3, ease: "power3.out" }, ${T.boozStrike});
    ${sweep("booz1-hl1", T.boozStrike + 0.05)}
    tl.to("#booz-link-l", { rotation: 14, stroke: "#6F6F6F", duration: 0.4, ease: "power2.in" }, ${r2(T.boozStrike + 0.15)});
    tl.to("#booz-link-r", { rotation: -14, stroke: "#6F6F6F", duration: 0.4, ease: "power2.in" }, ${r2(T.boozStrike + 0.15)});
    tl.to("#booz-doc", { opacity: 0.5, duration: 0.4 }, ${r2(T.boozStrike + 0.2)});
    // "shares fall sharply"
    tl.fromTo("#booz-arrow", { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${T.boozFall});
    tl.to("#booz-co", { opacity: 0.5, y: 22, duration: 0.45, ease: "power2.in" }, ${T.boozFall});
    ${wordsIn("#booz-l2", T.boozFall)}
    ${sweep("booz2-hl1", T.boozFall + 0.25)}`,
  });
}

// ───────────────────────────── 6 · FLOW ─────────────────────────────
{
  const steps = ["Budget", "Contract", "Delivery", "Revenue"];
  same("flow", steps.join(" → "));
  const FLOW_SMALL = "Prices also move on ==elections, peace talks and expectations==";
  same("flowSmall", FLOW_SMALL);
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
    <p id="flow-small" class="cx-serif">${words(FLOW_SMALL, "flow")}</p>`,
    js: `${fadeIn(["#flow-box-0", "#flow-box-1", "#flow-box-2", "#flow-box-3", "#flow-arrow-0", "#flow-arrow-1", "#flow-arrow-2"], 0.0, 0.3)}
    ${times.map((tt, i) => `tl.fromTo("#flow-box-${i}", { backgroundColor: "rgba(217,169,85,0)", color: "rgba(244,241,234,0.55)", borderColor: "rgba(244,241,234,0.45)" }, { backgroundColor: "rgba(217,169,85,1)", color: "#13213A", borderColor: "#D9A955", duration: 0.3, ease: "power2.out" }, ${r2(tt)});${i < 3 ? `\n    tl.fromTo("#flow-arrow-${i}", { fill: "rgba(244,241,234,0.45)" }, { fill: "#D9A955", duration: 0.25 }, ${r2(tt + 0.15)});` : ""}`).join("\n    ")}
    ${wordsIn("#flow-small", T.fSmall)}
    ${sweep("flow-hl1", V.flow + at(6, "elections"))}`,
  });
}

// ───────────────────────────── 7 · ENDING ─────────────────────────────
{
  same("ending", "Strong demand ≠", "a rising share price.");
  // Drawn, no footage: Rheinmetall's demand (its order backlog, the brief's two figures) beside
  // its share price (2026 closes).
  const BASE = 1150, BH = 380, BW = 140;
  const prev = 56.7, now = 78.0; // FACTS.backlogPrev / FACTS.backlogNow, in €bn
  if (FACTS.backlogPrev !== `€${prev}bn` || FACTS.backlogNow !== `€${Math.round(now)}bn`) throw new Error("ending bars drift from FACTS");
  const bars = [[FACTS.backlogPrevDate, prev, FACTS.backlogPrev, 112], [FACTS.backlogNowDate, now, FACTS.backlogNow, 312]];
  const L = { x0: 600, x1: 984, y0: 770, y1: 1090 };
  let mini = "", peakLab = "", lastLab = "";
  if (RHM) {
    const lo = Math.min(...RHM.map((r) => r.c)), hi = Math.max(...RHM.map((r) => r.c)), a = lo - (hi - lo) * 0.1;
    const xOf = (d) => r2(L.x0 + ((d - D0) / (D1 - D0)) * (L.x1 - L.x0)), yOf = (c) => r2(L.y1 - ((c - a) / (hi - a)) * (L.y1 - L.y0));
    const peak = RHM.reduce((p, q) => (q.c > p.c ? q : p)), last = RHM.at(-1);
    mini = `<path id="end-pline" d="M${RHM.map((r) => `${xOf(r.d)},${yOf(r.c)}`).join("L")}" />
        <circle id="end-pdot0" class="end-dot" cx="${xOf(peak.d)}" cy="${yOf(peak.c)}" r="9" />
        <circle id="end-pdot1" class="end-dot" cx="${xOf(last.d)}" cy="${yOf(last.c)}" r="9" />`;
    peakLab = `<div id="end-plab0" class="end-val" style="left:${xOf(peak.d) - 24}px; top:${yOf(peak.c) - 76}px">${money("€", peak.c)}</div>`;
    lastLab = `<div id="end-plab1" class="end-val is-right" style="right:${1080 - 1008}px; top:${yOf(last.c) + 18}px">${money("€", last.c)}</div>`;
  }
  files.ending = scene({
    id: "ending",
    style: `    .end-head { position: absolute; top: 540px; font-family: "Anton", sans-serif; font-size: 66px; line-height: 1; text-transform: uppercase; }
    #end-h0 { left: 72px; color: var(--color-gold, #d9a955); }
    #end-h1 { left: 576px; color: var(--color-cream, #f4f1ea); }
    .end-sub { position: absolute; top: 624px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 30px; color: rgba(244, 241, 234, 0.82); }
    #end-s0 { left: 72px; }
    #end-s1 { left: 576px; }
    .end-bar { position: absolute; bottom: ${1920 - BASE}px; width: ${BW}px; background: var(--color-gold, #d9a955); }
    .end-bval { position: absolute; width: 220px; text-align: center; font-family: "Anton", sans-serif; font-size: 54px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .end-blab { position: absolute; top: ${BASE + 18}px; width: 220px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-size: 28px; color: rgba(244, 241, 234, 0.8); }
    .end-base { position: absolute; top: ${BASE}px; height: 3px; background: rgba(244, 241, 234, 0.45); }
    #end-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #end-pline { fill: none; stroke: var(--color-cream, #f4f1ea); stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; }
    .end-dot { fill: var(--color-cream, #f4f1ea); stroke: #13213a; stroke-width: 3; }
    .end-val { position: absolute; font-family: "Anton", sans-serif; font-size: 54px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #end-ne { position: absolute; left: 510px; top: 840px; width: 60px; font-size: 120px; line-height: 1; color: var(--color-gold, #d9a955); text-align: center; }
    #end-src { position: absolute; left: 72px; right: 72px; top: ${BASE + 74}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.75); }
    #end-line { font-size: 104px; line-height: 1.0; }
    #end-line .cx-gold { color: var(--color-gold, #d9a955); }`,
    body: `    <div id="end-h0" class="end-head">Demand</div>
    <div id="end-s0" class="end-sub">Rheinmetall order backlog</div>
    <div id="end-h1" class="end-head">Share price</div>
    <div id="end-s1" class="end-sub">Rheinmetall, 2026</div>
    ${bars.map(([lab, v, txt, x], i) => `<div id="end-bar${i}" class="end-bar" style="left:${x}px; height:${Math.round((v / now) * BH)}px"></div>
    <div id="end-bval${i}" class="end-bval" style="left:${x + BW / 2 - 110}px; top:${BASE - Math.round((v / now) * BH) - 70}px">${esc(txt)}</div>
    <div id="end-blab${i}" class="end-blab" style="left:${x + BW / 2 - 110}px">${esc(lab)}</div>`).join("\n    ")}
    <div class="end-base" style="left:72px; width:432px"></div>
    <div class="end-base" style="left:576px; width:432px"></div>
    <svg id="end-svg" viewBox="0 0 1080 1920">
      <g id="end-pwrap">${mini}</g>
    </svg>
    ${peakLab}
    ${lastLab}
    <div id="end-ne">${NE}</div>
    <div id="end-src">Sources: Rheinmetall; Xetra closes${upTo(RHM)} via Yahoo Finance</div>
    <div class="cx-block">
      <h2 id="end-line" class="cx-anton">${words("Strong demand **≠**")}<br />${words("a rising share price.")}</h2>
    </div>`,
    js: `${fadeIn(["#end-h0", "#end-s0", "#end-h1", "#end-s1", ".end-base", "#end-src"], 0.0, 0.25)}
    tl.fromTo(["#end-bar0", "#end-bar1"], { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.55, ease: "power2.out", stagger: 0.18 }, 0.12);
    ${fadeIn("#end-bval0", 0.55, 0.2)}
    ${fadeIn(["#end-bval1", "#end-blab0", "#end-blab1"], 0.72, 0.2)}
    tl.fromTo("#end-pwrap", { clipPath: "inset(0px ${1080 - L.x0 + 12}px 0px 0px)" }, { clipPath: "inset(0px ${1080 - L.x1 - 14}px 0px 0px)", duration: 1.0, ease: "power1.inOut" }, 0.25);
    ${RHM ? fadeIn("#end-plab0", 0.35, 0.2) : ""}
    ${RHM ? fadeIn("#end-plab1", 1.2, 0.2) : ""}
    tl.fromTo("#end-ne", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, 0.9);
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
      <p id="ec-credits">Photos: Alternatives Économiques; [credits]</p>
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
