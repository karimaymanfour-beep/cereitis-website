// build-reel.mjs: writes every composition of "The ships are coming back to Suez".
//
// Every on-screen line is checked against the brief (BRIEF below) and every beat is timed to
// the ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py).
//
// Run from this reel's folder. The map needs d3-geo, topojson-client and world-atlas (Natural
// Earth) in a scratch folder, never in the website:
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm i d3-geo@3 topojson-client@3 world-atlas@2
//   NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs
// Re-running overwrites the compositions: make copy and timing changes HERE.

import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const req = createRequire(join(process.env.NODE_PATH_MAPGEN || process.cwd(), "noop.js"));
const d3geo = req("d3-geo");
const topojson = req("topojson-client");
const landTopo = req("world-atlas/land-50m.json");
const countriesTopo = req("world-atlas/countries-50m.json");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
const BRIEF = {
  hook: "The ships are coming back to Suez. Here's why.",
  hookSmall: "$780m in November",
  late1: "Late 2023: Yemen's Houthis start attacking ships in the Red Sea",
  late2: "Shipping lines reroute around Africa",
  bars: "Canal revenue: 2023 $10.25bn → 2024 $3.99bn",
  ships: "Ships: −50%",
  oct: "Oct 2025: the Houthis pause attacks on merchant ships",
  y26a: "2026: the Iran war disrupts the Strait of Hormuz",
  y26b: "Saudi oil shifts to the Red Sea",
  y26c: "Suez crude tanker traffic above pre-crisis levels",
  jul1: "July 2026: the Houthis declare a blockade on Saudi Red Sea ports",
  jul2: "The threat targets ships calling at Saudi ports",
  julMap: "Houthi blockade declared on Saudi ports",
  nov1: "$780m (+105%)",
  nov2: "1,550 ships (+33.6%)",
  nov3: "Back: Evergreen (8 Nov), ONE (15 Nov)",
  nov4: "100+ mega container ships since September",
  nov5: "Still ~28% below pre-crisis tonnage",
  gauge: "~28% below pre-crisis tonnage (Lloyd's List, week of 16–22 Nov)",
  what1: "What could happen: the short route cuts Asia–Europe voyage times and fuel costs",
  what2: "analysts say returning capacity could push freight rates down",
  what3: "The risk: the Houthi–Saudi conflict sits on the same sea lane",
  egypt1: "For Egypt: every ship means foreign currency.",
  egypt2: "November: the most ships since the crisis began.",
  egypt3: "The comeback has started.",
  timeline: "Late 2023 → 2024 → Oct 2025 → 2026 → Jul 2026 → Nov 2026",
  sources: "Sources: Suez Canal Authority, Lloyd's List, Reuters, AP, FreightWaves",
  dateLine: "Data as of 3 December 2026",
};
// Where each date's facts come from: the brief's "story in six dates".
const SRC = {
  late: "AFP",
  y2024: "Suez Canal Authority, via AP",
  oct: "FreightWaves",
  y2026: "TT News, Lloyd's List",
  jul: "Reuters",
  nov: "Suez Canal Authority",
};
const plain = (m) => m.replace(/\*\*|==/g, "");
function same(key, ...parts) {
  const got = parts.map(plain).join(" ").replace(/\s+/g, " ").trim();
  if (got !== BRIEF[key]) throw new Error(`Text drift in ${key}:\n  brief: ${BRIEF[key]}\n  reel:  ${got}`);
}
// House rule: the data source is "Lloyd's List", never its longer brand name.
for (const v of Object.values(BRIEF).concat(Object.values(SRC))) if (/Intelligence/i.test(v)) throw new Error("banned word on screen");

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO = JSON.parse(readFileSync(join(ROOT, "assets/audio/vo.json"), "utf8"));
const vo = (n) => VO.lines[n - 1];
const at = (n, word, k = 1) => {
  let c = 0;
  for (const w of vo(n).words) if (w.text.replace(/[.,?!:;]/g, "").toLowerCase() === word.toLowerCase() && ++c === k) return w.start;
  throw new Error(`word "${word}" not found in voice line ${n}`);
};
const r2 = (v) => +v.toFixed(2);
const LEAD = 0.06, TAIL = 0.1;
const LINE = { hook: 1, late: 2, y2024: 3, oct: 4, y2026: 5, jul: 6, nov: 7, what: 8, egypt: 9 };
const V = Object.fromEntries(Object.keys(LINE).map((k) => [k, k === "hook" ? 0.05 : LEAD]));
// w(beat, word): when a word is spoken, in the beat's own time.
const w = (beat, word, k = 1) => r2(V[beat] + at(LINE[beat], word, k));
const T = { egyptLast: w("egypt", "comeback") - 0.25 };
const SCENES = [
  ...Object.keys(LINE).map((id) => ({ id, dur: r2(V[id] + vo(LINE[id]).dur + TAIL) })),
  { id: "endcard", dur: 3.0 },
];
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
S.egypt.dur = r2(Math.max(S.egypt.dur, T.egyptLast + 2.6)); // the closing line holds for reading
let t = 0;
for (const s of SCENES) { s.start = r2(t); t += s.dur; }
const TOTAL = r2(t);
const CHROME_END = S.endcard.start;
// The map runs under the five dated beats, Late 2023 to July 2026, as one scene.
const MAP = { start: S.late.start, dur: r2(S.nov.start - S.late.start) };
const BARS_IN = r2(w("y2024", "canal's") - 0.3); // in the 2024 beat's time
const mt = (beat, word, k = 1) => r2(S[beat].start - MAP.start + w(beat, word, k)); // a word, in map time
const mb = (beat) => r2(S[beat].start - MAP.start); // a beat's start, in map time

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Tinos and Anton have no →: draw it, in the text's own colour.
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/→/g, ARROW);
// One copy of the words: a gold band sweeps in under them while their colour wipes from cream to
// navy in step (background-clip: text). ==phrase== is highlighted, **words** are gold.
const hl = (id, text) => `<span class="cx-w hlx" id="${id}"><span class="hlx-band" data-layout-allow-occlusion></span><span class="hlx-txt" data-layout-allow-overflow>${esc(text)}</span></span>`;
function words(markup, pfx = "w") {
  const out = [];
  const re = /==(.+?)==|\*\*(.+?)\*\*|(\S+)/g;
  let m, k = 0;
  while ((m = re.exec(markup))) {
    if (m[1]) out.push(hl(`${pfx}-hl${++k}`, m[1]));
    else if (m[2]) out.push(...m[2].split(" ").map((x) => `<span class="cx-w cx-gold">${glyph(esc(x))}</span>`));
    else out.push(`<span class="cx-w">${glyph(esc(m[3]))}</span>`);
  }
  return out.join(" ");
}
const sweep = (id, t0) => `tl.fromTo("#${id} .hlx-band", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.4, ease: "power2.inOut" }, ${r2(t0)});
    tl.fromTo("#${id} .hlx-txt", { backgroundPosition: "100% 0%" }, { backgroundPosition: "0% 0%", duration: 0.4, ease: "power2.inOut" }, ${r2(t0)});`;
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.05 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.3) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.2) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${d}, ease: "power2.in" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, ${r2(t0)});`;
// A counter that ticks up and stops on the exact figure. The final text is in the HTML.
const counter = (sel, from, to, fmt, t0, t1) =>
  `{ const el = document.querySelector("${sel}"); const c = { v: ${from} }; const show = () => { el.textContent = (${fmt})(c.v); };
      tl.set(c, { v: ${from}, onComplete: show }, 0);
      tl.to(c, { v: ${to}, duration: ${r2(t1 - t0)}, ease: "power2.out", onUpdate: show, onComplete: () => { el.textContent = (${fmt})(${to}); } }, ${r2(t0)}); }`;
const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .hlx { position: relative; display: inline-block; white-space: nowrap; }
    .hlx-band { position: absolute; left: -0.12em; right: -0.12em; top: 6%; bottom: 2%; background: var(--color-gold, #d9a955); }
    .hlx-txt { position: relative; display: inline-block; padding: 0 0.12em; margin: 0 -0.12em; color: transparent; background-image: linear-gradient(to right, #13213a 50%, #f4f1ea 50%); background-size: 200% 100%; background-position: 100% 0%; -webkit-background-clip: text; background-clip: text; }
    /* The text block: one line at a time, bottom-anchored above the timeline strip. */
    .tb { position: absolute; left: 72px; right: 72px; bottom: 480px; height: 300px; }
    .tb-line { position: absolute; left: 0; right: 0; bottom: 0; font-family: "Tinos", "Times New Roman", serif; font-size: 50px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    .tb-line .cx-gold { font-weight: 700; }
    .tb-src { position: absolute; left: 72px; right: 72px; top: 1452px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.72); }`;
function scene({ id, style = "", body, js, bg = true }) {
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <link rel="stylesheet" href="assets/reel.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden;${bg ? " background: var(--color-navy, #13213a);" : ""} }
${BASE_CSS}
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
// A full-bleed shot with a slow push-in (placeholder until the licensed stock arrives).
const shot = (id, file, alt, dur) => `    <div class="cx-push" id="${id}-push" data-layout-allow-overflow>
      <img id="${id}-shot" class="clip" data-start="0" data-duration="${dur}" src="assets/footage/${file}" alt="${esc(alt)}" />
    </div>`;
const push = (id, dur, to = 1.05) => `tl.fromTo("#${id}-push", { scale: 1.0 }, { scale: ${to}, duration: ${dur}, ease: "none" }, 0);`;
const files = {};

// ───────────────────────────── the map: Natural Earth coastline, places and chokepoints only ─────────────────────────────
// One Mercator projection in large units; each view is a viewBox on it. The camera tweens the
// viewBox. Routes, ships and labels are drawn per view in screen space, while the camera is still.
const projection = d3geo.geoMercator().fitWidth(3000, { type: "MultiPoint", coordinates: [[-22, -40], [80, 47]] });
const R = { x0: 72, y0: 300, x1: 1008, y1: 1230 }; // the map's part of the frame
function view(lon0, lat0, lon1, lat1, box = R) {
  const [x0, y1] = projection([lon0, lat0]);
  const [x1, y0] = projection([lon1, lat1]);
  const k = Math.min((box.x1 - box.x0) / (x1 - x0), (box.y1 - box.y0) / (y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const vb = [cx - (box.x0 + box.x1) / 2 / k, cy - (box.y0 + box.y1) / 2 / k, 1080 / k, 1920 / k];
  const xy = (lon, lat) => { const [x, y] = projection([lon, lat]); return [r2((x - vb[0]) * k), r2((y - vb[1]) * k)]; };
  return { k, vb, str: vb.map((v) => +v.toFixed(2)).join(" "), xy };
}
const VIEW = {
  A: view(27.5, 11, 48, 32.5), // the Red Sea, Suez to the Gulf of Aden
  B: view(-22, -40, 80, 47), // Asia to Europe, both ways round
  C: view(30, 11, 60.5, 32.2), // the Red Sea and the Gulf
  D: view(31, 14.5, 46.5, 30.6), // the Saudi Red Sea coast
};
const EXT = [[VIEW.B.vb[0] - 50, VIEW.B.vb[1] - 50], [VIEW.B.vb[0] + VIEW.B.vb[2] + 50, VIEW.B.vb[1] + VIEW.B.vb[3] + 50]];
const clipProj = d3geo.geoMercator().scale(projection.scale()).translate(projection.translate()).clipExtent(EXT);
const geoPath = d3geo.geoPath(clipProj).digits(1);
const landD = geoPath(topojson.feature(landTopo, landTopo.objects.land));
const countries = topojson.feature(countriesTopo, countriesTopo.objects.countries).features;
const saudi = countries.find((c) => c.properties.name === "Saudi Arabia");
if (!saudi) throw new Error("no Saudi Arabia in Natural Earth");

// Sea routes as lon/lat waypoints (kept in open water at these scales).
const GULF_OF_ADEN = [[60, 14], [54, 13.6], [51, 13.2], [48, 12.6], [45.5, 12.0], [44.0, 12.25], [43.35, 12.6]];
const RED_SEA_N = [[42.9, 13.4], [42.0, 14.6], [41.6, 15.3], [40.2, 17.8], [38.8, 20.3], [37.6, 22.6], [36.4, 24.6], [35.3, 26.4], [34.2, 27.5], [33.85, 27.75], [33.4, 28.2], [32.88, 28.95], [32.58, 29.6], [32.56, 29.95], [32.42, 30.32], [32.3, 30.6], [32.32, 31.0], [32.31, 31.3], [32.1, 31.9]];
const MED_W = [[28, 33.6], [20, 34.6], [12.2, 37.25], [5, 37.8], [-2, 36.5], [-5.6, 35.95], [-9.6, 36.4], [-10.5, 41], [-10, 47.5]];
const AFRICA = [[80, 5.4], [70, 2], [60, -6], [52, -18], [47.5, -28.5], [38, -34.5], [26, -36.2], [19, -36.6], [13, -31.5], [8, -20], [2, -8], [-8, 1], [-18, 10], [-20, 17], [-19, 24], [-14, 31], [-11, 36], [-10.5, 41], [-10, 47.5]];
const SUEZ_ROUTE = [[80, 5.4], [70, 9], ...GULF_OF_ADEN, ...RED_SEA_N, ...MED_W];
const YANBU_N = [[38.0, 23.95], [37.5, 24.4], [36.4, 25.4], [35.3, 26.4], ...RED_SEA_N.slice(8)];
const GULF_LANE = [[50.3, 26.8], [51.2, 27.05], [52.6, 26.8], [54.0, 26.15], [55.6, 26.3], [56.3, 26.6], [56.75, 26.35], [57.05, 25.75], [57.6, 24.9], [59.0, 24.0], [60.5, 23.3]];
const PLACES = { suez: [32.33, 30.6], bab: [43.35, 12.6], cape: [18.47, -34.36], hormuz: [56.35, 26.55], abqaiq: [49.67, 25.94], yanbu: [38.06, 24.09], jeddah: [39.17, 21.49], jazan: [42.55, 16.89] };

// A route in a view's screen space: great-circle pieces, projected, then smoothed (Chaikin).
function route(v, lonlats, iters = 3) {
  let pts = [];
  for (let i = 1; i < lonlats.length; i++) {
    const f = d3geo.geoInterpolate(lonlats[i - 1], lonlats[i]);
    const n = Math.max(2, Math.ceil(d3geo.geoDistance(lonlats[i - 1], lonlats[i]) * 180 / Math.PI / 0.5));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) pts.push(v.xy(...f(j / n)));
  }
  for (let it = 0; it < iters; it++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    out.push(pts.at(-1));
    pts = out;
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = "M" + pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join("L");
  return { pts, cum, len: cum.at(-1), d };
}
function along(rt, s) {
  s = Math.max(0, Math.min(rt.len, s));
  let i = rt.cum.findIndex((c) => c >= s);
  if (i <= 0) i = 1;
  const [ax, ay] = rt.pts[i - 1], [bx, by] = rt.pts[i];
  const u = (s - rt.cum[i - 1]) / (rt.cum[i] - rt.cum[i - 1] || 1);
  return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, a: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
}
// A ship sails from distance s0 to s1 along the route between t0 and t1 (keyframes every ~16 px).
function sail(sel, rt, s0, s1, t0, t1) {
  const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / 16));
  let prev = null;
  const kf = [];
  for (let i = 0; i <= n; i++) {
    const p = along(rt, s0 + ((s1 - s0) * i) / n);
    let a = p.a;
    if (prev !== null) while (a - prev > 180) a -= 360;
    if (prev !== null) while (a - prev < -180) a += 360;
    prev = a;
    kf.push({ x: r2(p.x), y: r2(p.y), rotation: r2(a) });
  }
  const dt = r2((t1 - t0) / n);
  return `tl.set("${sel}", ${JSON.stringify(kf[0])}, 0);
    tl.to("${sel}", { keyframes: ${JSON.stringify(kf.slice(1).map((k) => ({ ...k, duration: dt, ease: "none" })))} }, ${r2(t0)});`;
}
const HULL = {
  box: `<svg viewBox="0 0 44 16" width="44" height="16"><path d="M1 3 H31 L43 8 L31 13 H1 Z" /></svg>`,
  tanker: `<svg viewBox="0 0 44 16" width="44" height="16"><path d="M1 4 H29 Q43 4 43 8 Q43 12 29 12 H1 Z" /></svg>`,
};
const ship = (id, kind = "box") => `<div id="${id}" class="ship is-${kind}">${HULL[kind]}</div>`;
// Map labels: places and chokepoints only.
const label = (v, [lon, lat], text, { dx = 0, dy = 0, anchor = "start", cls = "", rot = 0, size = 28 } = {}) => {
  const [x, y] = v.xy(lon, lat);
  return `<text class="map-label ${cls}" x="${r2(x + dx)}" y="${r2(y + dy)}" text-anchor="${anchor}" font-size="${size}"${rot ? ` transform="rotate(${r2(rot)} ${r2(x + dx)} ${r2(y + dy)})"` : ""}>${esc(text)}</text>`;
};
const dot = (v, ll, cls = "") => { const [x, y] = v.xy(...ll); return `<circle class="map-dot ${cls}" cx="${x}" cy="${y}" r="9" />`; };
const angleOf = (v, a, b) => { const [ax, ay] = v.xy(...a), [bx, by] = v.xy(...b); return (Math.atan2(by - ay, bx - ax) * 180) / Math.PI; };
const MAP_CSS = `    .map-land { fill: #213354; }
    .ov { position: absolute; inset: 0; }
    .ov > svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .rt { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .rt-gold { stroke: ${GOLD}; stroke-width: 5; }
    .rt-faint { stroke: rgba(244, 241, 234, 0.4); stroke-width: 3; stroke-dasharray: 2 12; }
    .rt-grey { stroke: ${GREY}; stroke-width: 3; stroke-dasharray: 10 10; }
    .ship { position: absolute; left: 0; top: 0; width: 44px; height: 16px; margin: -8px 0 0 -22px; }
    .ship svg { display: block; overflow: visible; }
    .ship.is-box path { fill: ${GOLD}; stroke: #13213a; stroke-width: 2; }
    .ship.is-tanker path { fill: ${CREAM}; stroke: #13213a; stroke-width: 2; }
    .ring { fill: none; stroke: ${GOLD}; stroke-width: 3; }
    .ring-port { fill: none; stroke: ${CREAM}; stroke-width: 3; }
    .ring-grey { fill: rgba(138, 143, 152, 0.28); stroke: ${GREY}; stroke-width: 3; }
    .map-label.is-country { font-weight: 400; letter-spacing: 0.24em; fill: rgba(244, 241, 234, 0.5); stroke-width: 0; }
    .map-label.is-sea { font-weight: 400; font-style: italic; letter-spacing: 0.06em; fill: rgba(201, 204, 210, 0.85); stroke-width: 0; }
    .map-label.is-grey { fill: #b9bcc2; }
    .map-label { stroke-width: 6px; }`;

// ───────────────────────────── 1 · HOOK ─────────────────────────────
{
  same("hook", "The ships are", "coming back", "to Suez.", "Here's why.");
  same("hookSmall", BRIEF.hookSmall);
  files.hook = scene({
    id: "hook",
    style: `    #hook-small { display: inline-block; margin-bottom: 26px; padding: 10px 18px 8px; border: 2px solid var(--color-gold, #d9a955); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; letter-spacing: 0.08em; color: var(--color-gold, #d9a955); }
    #hook-a { display: block; font-size: 72px; line-height: 1.0; }
    #hook-b { display: block; font-size: 158px; line-height: 0.95; color: var(--color-gold, #d9a955); }
    #hook-c { display: block; font-size: 158px; line-height: 0.95; }
    #hook-d { margin-top: 22px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 52px; color: var(--color-cream, #f4f1ea); }`,
    body: `${shot("hook", "hook-canal-aerial.jpg", "A container ship entering the Suez Canal, from the air (placeholder)", S.hook.dur)}
    <div class="cx-fade-bottom is-tall"></div>
    <div class="cx-block">
      <div id="hook-small">${esc(BRIEF.hookSmall)}</div>
      <h1 class="cx-anton"><span id="hook-a">The ships are</span><span id="hook-b">coming back</span><span id="hook-c">to Suez.</span></h1>
      <p id="hook-d">Here's why.</p>
    </div>`,
    js: `${push("hook", S.hook.dur, 1.06)}
    // Frame 0 already reads: the cover is the headline over the shot.
    ${blurIn("#hook-d", w("hook", "why") - 0.1)}`,
  });
}

// ───────────────────────────── 2–6 · THE MAP (one scene under five dated beats) ─────────────────────────────
const CAM = [
  // [from, to, start, duration] in map time
  ["A", "B", mt("late", "shipping") + 0.1, 1.05],
  ["B", "A", mb("oct") + 0.02, 1.0],
  ["A", "C", mb("y2026") + 0.02, 1.1],
  ["C", "D", mb("jul") + 0.02, 1.0],
];
const settle = (i) => r2(CAM[i][2] + CAM[i][3]);
{
  const A = VIEW.A, B = VIEW.B, C = VIEW.C, D = VIEW.D;
  const SPEED = 62; // px a second
  // A1 · Late 2023: ships head north to Suez; Bab el-Mandeb rings on "attacking".
  const a1 = route(A, [...GULF_OF_ADEN.slice(2), ...RED_SEA_N]);
  const tAtt = mt("late", "Houthis"), tA1out = CAM[0][2] - 0.05;
  const a1Ships = [0.12, 0.42, 0.7].map((f, i) => ({ id: `a1-s${i}`, s0: f * a1.len }));
  // B · the long way round: the Suez route goes grey, ships take the Cape.
  const bAfrica = route(B, AFRICA, 2), bSuez = route(B, SUEZ_ROUTE, 2);
  const tB = settle(0), tBout = CAM[1][2] - 0.05;
  const bShips = [0.04, 0.24, 0.44, 0.64, 0.84].map((f, i) => ({ id: `b-s${i}`, s0: f * bAfrica.len }));
  // A2 · Oct 2025: a few ships come back through the Red Sea.
  const a2 = route(A, [...GULF_OF_ADEN.slice(2), ...RED_SEA_N]);
  const tA2 = settle(1), tA2out = CAM[2][2] - 0.05;
  // C · 2026: the Gulf lane greys out at Hormuz; oil moves to Yanbu; tankers go north through Suez.
  const cLane = route(C, GULF_LANE), cNorth = route(C, YANBU_N);
  const tC = settle(2), tCout = CAM[3][2] - 0.05;
  const tHormuz = mt("y2026", "Hormuz"), tSaudi = mt("y2026", "Saudi"), tTankers = mt("y2026", "tankers");
  const [px0, py0] = C.xy(...PLACES.abqaiq), [px1, py1] = C.xy(...PLACES.yanbu);
  const qx = r2((px0 + px1) / 2), qy = r2(Math.min(py0, py1) - 70), ex = px1 + 30, ey = py1 - 6;
  const pipe = `M${px0},${py0} Q${qx},${qy} ${ex},${ey}`;
  const ha = Math.atan2(ey - qy, ex - qx), hp = (a, d) => `${r2(ex + Math.cos(a) * d)},${r2(ey + Math.sin(a) * d)}`;
  const head = `${hp(ha, 14)} ${hp(ha + Math.PI * 0.82, 24)} ${hp(ha - Math.PI * 0.82, 24)}`;
  // D · July 2026: Saudi Red Sea ports marked; container lines keep coming north.
  const dNorth = route(D, [...GULF_OF_ADEN.slice(4), ...RED_SEA_N]);
  const tD = settle(3), tYet = mt("jul", "Yet");
  const ports = [["jeddah", "Jeddah"], ["yanbu", "Yanbu"], ["jazan", "Jazan"]];
  const redSeaRot = (v) => angleOf(v, [43.0, 13.2], [34.2, 27.5]) + 180;
  const tEnd = MAP.dur;

  const js = [];
  // camera
  for (const [from, to, t0, d] of CAM) js.push(`tl.fromTo("#map-svg", { attr: { viewBox: "${VIEW[from].str}" } }, { attr: { viewBox: "${VIEW[to].str}" }, duration: ${d}, ease: "power2.inOut", immediateRender: false }, ${r2(t0)});`);
  js.push(`tl.set("#map-svg", { attr: { viewBox: "${VIEW.A.str}" } }, 0);`);
  // A1
  js.push(fadeIn("#ov-a1", 0.0, 0.25), fadeOut("#ov-a1", tA1out - 0.2, 0.2));
  for (const sh of a1Ships) js.push(sail(`#${sh.id}`, a1, sh.s0, sh.s0 + SPEED * tA1out, 0, tA1out));
  js.push(`tl.fromTo(["#a1-ring0", "#a1-ring1"], { attr: { r: 10 }, opacity: 1 }, { attr: { r: 70 }, opacity: 0, duration: 1.1, ease: "power2.out", stagger: 0.35, immediateRender: false }, ${r2(tAtt - 0.1)});`);
  js.push(fadeIn(["#a1-bab", "#a1-bablab"], tAtt - 0.1, 0.25));
  js.push(`tl.to("#a1-route", { stroke: "${GREY}", duration: 0.3 }, ${r2(tAtt + 0.3)});`);
  // B
  js.push(fadeIn("#ov-b", tB - 0.05, 0.25), fadeOut("#ov-b", tBout - 0.2, 0.2));
  js.push(`tl.fromTo("#b-africa", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: "power1.inOut" }, ${r2(tB)});`);
  for (const sh of bShips) js.push(sail(`#${sh.id}`, bAfrica, sh.s0, sh.s0 + SPEED * 1.25 * (tBout - tB), tB, tBout));
  js.push(`tl.fromTo(".b-ship", { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.12 }, ${r2(tB + 0.2)});`);
  // the 2024 bars sit over the map: it dims under them
  js.push(`tl.fromTo("#map-dim", { opacity: 0 }, { opacity: 0.8, duration: 0.35, ease: "power2.out" }, ${r2(mb("y2024") + BARS_IN - 0.1)});`);
  js.push(fadeOut("#b-labels", mb("y2024") + BARS_IN - 0.15, 0.25));
  js.push(`tl.to("#map-dim", { opacity: 0, duration: 0.35, ease: "power2.in" }, ${r2(mb("oct") - 0.15)});`);
  // A2
  js.push(fadeIn("#ov-a2", tA2 - 0.05, 0.25), fadeOut("#ov-a2", tA2out - 0.2, 0.2));
  js.push(sail("#a2-s0", a2, 0.02 * a2.len, 0.02 * a2.len + SPEED * (tA2out - tA2 + 0.3), tA2 - 0.3, tA2out));
  js.push(sail("#a2-s1", a2, 0.0, SPEED * (tA2out - tA2 - 0.6), tA2 + 0.3, tA2out));
  js.push(fadeIn("#a2-s1", tA2 + 0.3, 0.3));
  // C
  js.push(fadeIn("#ov-c", tC - 0.05, 0.25), fadeOut("#ov-c", tCout - 0.2, 0.2));
  js.push(sail("#c-t0", cLane, 0.1 * cLane.len, 0.1 * cLane.len + SPEED * (tHormuz - tC + 0.2), tC - 0.2, tHormuz));
  js.push(sail("#c-t1", cLane, 0.45 * cLane.len, 0.45 * cLane.len + SPEED * (tHormuz - tC + 0.2), tC - 0.2, tHormuz));
  js.push(`tl.to("#c-lane", { stroke: "${GREY}", duration: 0.35 }, ${r2(tHormuz)});`);
  js.push(`tl.to(["#c-t0", "#c-t1"], { opacity: 0.35, duration: 0.35 }, ${r2(tHormuz)});`);
  js.push(fadeIn(["#c-hormuz", "#c-hormuzlab"], tHormuz, 0.3));
  js.push(`tl.fromTo("#c-pipe", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, ${r2(tSaudi)});`);
  js.push(fadeIn("#c-head", tSaudi + 0.8, 0.15), fadeIn(["#c-yanbu", "#c-yanbulab"], tSaudi + 0.7, 0.25));
  js.push(fadeIn("#c-oil", tSaudi, 0.2), wordsIn("#c-oil", tSaudi + 0.05), sweep("coil-hl1", mt("y2026", "Red") - 0.05));
  for (let i = 0; i < 3; i++) {
    const t0 = tTankers + i * 0.9;
    js.push(fadeIn(`#c-n${i}`, t0, 0.25), sail(`#c-n${i}`, cNorth, 0, SPEED * 1.1 * (tCout - t0), t0, tCout));
  }
  js.push(fadeIn("#c-suezlab", tTankers, 0.3));
  // D
  js.push(fadeIn("#ov-d", tD - 0.05, 0.25));
  ports.forEach(([k], i) => js.push(`tl.fromTo("#d-ring-${k}", { opacity: 0, attr: { r: 40 } }, { opacity: 1, attr: { r: 20 }, duration: 0.35, ease: "power2.out" }, ${r2(tD + 0.1 + i * 0.15)});`, fadeIn(`#d-lab-${k}`, tD + 0.2 + i * 0.15, 0.25)));
  js.push(fadeIn("#d-tag", mt("jul", "blockade") - 0.1, 0.3), fadeIn("#d-tag2", mt("jul", "blockade") + 0.5, 0.3));
  for (let i = 0; i < 3; i++) {
    const t0 = tYet - 0.3 + i * 0.4, s0 = (0.04 + 0.2 * i) * dNorth.len;
    js.push(fadeIn(`#d-s${i}`, t0, 0.25), sail(`#d-s${i}`, dNorth, s0, s0 + SPEED * (tEnd - t0), t0, tEnd));
  }

  const [hx, hy] = C.xy(...PLACES.hormuz);
  const [bx, by] = A.xy(...PLACES.bab);
  const [tagX, tagY] = [676, 500]; // empty Saudi interior, right of Yanbu, inside the action-safe box
  const [oilX, oilY] = C.xy(41.2, 29.6);
  files.map = scene({
    id: "map",
    style: `${MAP_CSS}
    #map-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #map-dim { position: absolute; inset: 0; background: #13213a; opacity: 0; }
    #map-fade { position: absolute; left: 0; right: 0; top: 1190px; height: 730px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.55) 60px, rgba(19, 33, 58, 0.9) 110px, #13213a 140px); }
    #d-tag { position: absolute; left: ${r2(tagX)}px; top: ${r2(tagY)}px; width: 300px; padding: 12px 16px 14px; border: 2px solid ${CREAM}; background: rgba(19, 33, 58, 0.88); font-family: "Tinos", "Times New Roman", serif; font-size: 30px; line-height: 1.18; color: ${CREAM}; }
    #d-tag2 { display: block; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(244, 241, 234, 0.4); font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.85); }
    #c-oil { position: absolute; left: ${r2(oilX)}px; top: ${r2(oilY)}px; width: 290px; padding: 10px 14px 12px; border-left: 5px solid ${GOLD}; background: rgba(19, 33, 58, 0.86); font-family: "Tinos", "Times New Roman", serif; font-size: 32px; line-height: 1.15; color: ${CREAM}; }`,
    body: `    <svg id="map-svg" viewBox="${VIEW.A.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <path class="map-land" d="${landD}" data-layout-allow-overflow />
      <path class="map-coast" d="${landD}" data-layout-allow-overflow />
    </svg>
    <!-- A1 · Late 2023 -->
    <div id="ov-a1" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path id="a1-route" class="rt rt-faint" d="${a1.d}" />
        <circle id="a1-ring0" class="ring" cx="${bx}" cy="${by}" r="10" style="opacity:0" />
        <circle id="a1-ring1" class="ring" cx="${bx}" cy="${by}" r="10" style="opacity:0" />
        <g id="a1-bab">${dot(A, PLACES.bab)}</g>
        <g id="a1-bablab">${label(A, PLACES.bab, "Bab el-Mandeb", { dx: -24, dy: 2, anchor: "end" })}</g>
        ${label(A, PLACES.suez, "Suez Canal", { dx: 18, dy: 8 })}
        ${label(A, [38.3, 21.0], "Red Sea", { cls: "is-sea", anchor: "middle", rot: redSeaRot(A), size: 30 })}
        ${label(A, [29.6, 26.2], "Egypt", { cls: "is-country", anchor: "middle", size: 28 })}
        ${label(A, [44.2, 24.4], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}
        ${label(A, [46.8, 15.6], "Yemen", { cls: "is-country", anchor: "middle", size: 28 })}
      </svg>
      ${a1Ships.map((s) => ship(s.id)).join("\n      ")}
    </div>
    <!-- B · round Africa -->
    <div id="ov-b" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path class="rt rt-grey" d="${bSuez.d}" />
        <path id="b-africa" class="rt rt-gold" d="${bAfrica.d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" style="stroke-linecap:butt" />
        <g id="b-labels">
          ${dot(B, PLACES.suez, "is-cream")}
          ${label(B, PLACES.suez, "Suez Canal", { dx: 20, dy: -14 })}
          ${dot(B, PLACES.cape, "is-cream")}
          ${label(B, PLACES.cape, "Cape of Good Hope", { dx: 0, dy: 64, anchor: "middle" })}
          ${label(B, [64, 31], "Asia", { cls: "is-country", anchor: "middle", size: 28 })}
          ${label(B, [3, 46], "Europe", { cls: "is-country", anchor: "middle", size: 28 })}
          ${label(B, [21, 6], "Africa", { cls: "is-country", anchor: "middle", size: 28 })}
        </g>
      </svg>
      ${bShips.map((s) => ship(s.id).replace('class="ship', 'class="b-ship ship')).join("\n      ")}
    </div>
    <div id="map-dim"></div>
    <!-- A2 · Oct 2025 -->
    <div id="ov-a2" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path class="rt rt-faint" d="${a2.d}" />
        ${label(A, PLACES.bab, "Bab el-Mandeb", { dx: -24, dy: 2, anchor: "end" })}
        ${label(A, PLACES.suez, "Suez Canal", { dx: 18, dy: 8 })}
        ${label(A, [38.3, 21.0], "Red Sea", { cls: "is-sea", anchor: "middle", rot: redSeaRot(A), size: 30 })}
      </svg>
      ${ship("a2-s0")}
      ${ship("a2-s1")}
    </div>
    <!-- C · 2026 -->
    <div id="ov-c" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path id="c-lane" class="rt rt-gold" d="${cLane.d}" style="stroke-width:4" />
        <path class="rt rt-faint" d="${cNorth.d}" />
        <circle id="c-hormuz" class="ring-grey" cx="${hx}" cy="${hy}" r="30" />
        <g id="c-hormuzlab">${label(C, PLACES.hormuz, "Strait of Hormuz", { dx: 0, dy: -46, anchor: "middle", cls: "is-grey" })}</g>
        <path id="c-pipe" class="rt rt-gold" d="${pipe}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" style="stroke-width:7; stroke-linecap:butt" />
        <polygon id="c-head" points="${head}" fill="${GOLD}" />
        <g id="c-yanbu">${dot(C, PLACES.yanbu)}</g>
        <g id="c-yanbulab">${label(C, PLACES.yanbu, "Yanbu", { dx: -22, dy: 10, anchor: "end" })}</g>
        <g id="c-suezlab">${label(C, PLACES.suez, "Suez Canal", { dx: 18, dy: -10 })}</g>
        ${label(C, [45.6, 21.0], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}
      </svg>
      <div id="c-oil">${words("Saudi oil shifts to the ==Red Sea==", "coil")}</div>
      ${ship("c-t0", "tanker")}
      ${ship("c-t1", "tanker")}
      ${[0, 1, 2].map((i) => ship(`c-n${i}`, "tanker")).join("\n      ")}
    </div>
    <!-- D · July 2026 -->
    <div id="ov-d" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path class="rt rt-faint" d="${dNorth.d}" />
        ${ports.map(([k, name]) => { const [x, y] = D.xy(...PLACES[k]); return `<circle id="d-ring-${k}" class="ring-port" cx="${x}" cy="${y}" r="20" />\n        <g id="d-lab-${k}">${label(D, PLACES[k], name, { dx: 32, dy: 10 })}</g>`; }).join("\n        ")}
        ${label(D, PLACES.suez, "Suez Canal", { dx: 18, dy: 8 })}
        ${label(D, [36.2, 21.6], "Red Sea", { cls: "is-sea", anchor: "middle", rot: redSeaRot(D), size: 30 })}
      </svg>
      <div id="d-tag">${esc(BRIEF.julMap)}<span id="d-tag2">${esc(BRIEF.jul2)}</span></div>
      ${[0, 1, 2].map((i) => ship(`d-s${i}`)).join("\n      ")}
    </div>
    <div id="map-fade"></div>`,
    js: js.join("\n    "),
  });
  same("julMap", BRIEF.julMap);
}

// ───────────────────────────── the five dated beats' text (over the map) ─────────────────────────────
const textBeat = (id, lines, extraStyle = "", extraBody = "", extraJs = []) => {
  // lines: [{ key, markup, at, hlAt? }] shown one at a time
  const body = lines.map((L, i) => `      <p id="${id}-l${i}" class="tb-line">${words(L.markup, `${id}${i}`)}</p>`).join("\n");
  const js = [];
  lines.forEach((L, i) => {
    js.push(wordsIn(`#${id}-l${i}`, L.at));
    (L.hl || []).forEach((h, k) => js.push(sweep(`${id}${i}-hl${k + 1}`, h)));
    if (i + 1 < lines.length) js.push(fadeOut(`#${id}-l${i}`, lines[i + 1].at - 0.22, 0.2));
  });
  return scene({
    id,
    bg: false,
    style: extraStyle,
    body: `${extraBody}
    <div class="tb">
${body}
    </div>
    <p id="${id}-src" class="tb-src">Source: ${esc(SRC[id])}</p>`,
    js: [...extraJs, fadeIn(`#${id}-src`, 0.1, 0.3), ...js].join("\n    "),
  });
};
{
  const L1 = "**Late 2023:** Yemen's Houthis start ==attacking ships== in the Red Sea", L2 = "Shipping lines ==reroute around Africa==";
  same("late1", L1); same("late2", L2);
  files.late = textBeat("late", [
    { markup: L1, at: 0.1, hl: [w("late", "attacking")] },
    { markup: L2, at: w("late", "Lines") - 0.05, hl: [w("late", "Africa") - 0.2] },
  ]);
}
{
  // 2024: the canal's revenue as two bars to scale, over the dimmed map.
  same("bars", "Canal revenue:", "2023", "$10.25bn", "→", "2024", "$3.99bn");
  const SHIPS = "Ships: ==−50%==";
  same("ships", SHIPS);
  const BASE = 1150, MAXH = 560, BW = 250;
  const h23 = MAXH, h24 = Math.round((3.99 / 10.25) * MAXH);
  files.y2024 = textBeat("y2024", [{ markup: SHIPS, at: w("y2024", "$4") - 0.05, hl: [w("y2024", "$4") + 0.25] }],
    `    #y2024-title { position: absolute; left: 72px; top: 330px; font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 72px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .bar { position: absolute; bottom: ${1920 - BASE}px; width: ${BW}px; }
    #y2024-b0 { left: 170px; height: ${h23}px; background: var(--color-cream, #f4f1ea); }
    #y2024-b1 { left: 660px; height: ${h24}px; background: var(--color-gold, #d9a955); }
    .bar-val { position: absolute; width: 360px; text-align: center; font-family: "Anton", sans-serif; font-size: 92px; line-height: 1; }
    #y2024-v0 { left: ${170 + BW / 2 - 180}px; bottom: ${1920 - BASE + h23 + 16}px; color: var(--color-cream, #f4f1ea); }
    #y2024-v1 { left: ${660 + BW / 2 - 180}px; bottom: ${1920 - BASE + h24 + 16}px; color: var(--color-gold, #d9a955); }
    .bar-year { position: absolute; top: ${BASE + 18}px; width: ${BW}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 38px; letter-spacing: 0.08em; color: var(--color-cream, #f4f1ea); }
    #y2024-y0 { left: 170px; }
    #y2024-y1 { left: 660px; }
    #y2024-base { position: absolute; left: 72px; right: 72px; top: ${BASE}px; height: 3px; background: rgba(244, 241, 234, 0.5); }
    #y2024-arrow { position: absolute; left: 474px; top: ${BASE - h24 - 120}px; font-size: 120px; line-height: 1; color: var(--color-gold, #d9a955); }`,
    `    <div id="y2024-title">Canal revenue</div>
    <div id="y2024-b0" class="bar"></div>
    <div id="y2024-b1" class="bar"></div>
    <div id="y2024-base"></div>
    <div id="y2024-v0" class="bar-val">$10.25bn</div>
    <div id="y2024-v1" class="bar-val">$3.99bn</div>
    <div id="y2024-y0" class="bar-year">2023</div>
    <div id="y2024-y1" class="bar-year">2024</div>
    <div id="y2024-arrow">${ARROW}</div>`,
    [fadeIn(["#y2024-title", "#y2024-base", "#y2024-y0", "#y2024-y1"], BARS_IN, 0.3),
      `tl.fromTo("#y2024-b0", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.5, ease: "power3.out" }, ${r2(BARS_IN + 0.1)});`,
      blurIn("#y2024-v0", w("y2024", "$10") - 0.1),
      `tl.fromTo("#y2024-b1", { scaleY: ${r2(h23 / h24)}, transformOrigin: "50% 100%", opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.7, ease: "power2.inOut" }, ${r2(w("y2024", "$10") + 0.3)});`,
      fadeIn("#y2024-arrow", w("y2024", "$10") + 0.3, 0.3),
      blurIn("#y2024-v1", w("y2024", "$4") - 0.05)]);
}
{
  const L = "**Oct 2025:** the Houthis ==pause attacks== on merchant ships";
  same("oct", L);
  files.oct = textBeat("oct", [{ markup: L, at: 0.1, hl: [w("oct", "paused")] }]);
}
{
  const L1 = "**2026:** the Iran war disrupts the ==Strait of Hormuz==", L2 = "Saudi oil shifts to the ==Red Sea==", L3 = "Suez crude tanker traffic ==above pre-crisis levels==";
  same("y26a", L1); same("y26b", L2); same("y26c", L3);
  // "Saudi oil shifts to the Red Sea" labels the arrow on the map (see the map scene).
  files.y2026 = textBeat("y2026", [
    { markup: L1, at: 0.1, hl: [w("y2026", "Hormuz")] },
    { markup: L3, at: w("y2026", "Saudi") + 0.75, hl: [w("y2026", "tankers") + 0.1] },
  ]);
}
{
  const L1 = "**July 2026:** the Houthis declare a ==blockade== on Saudi Red Sea ports", L2 = "The threat targets ==ships calling at Saudi ports==";
  same("jul1", L1); same("jul2", L2);
  // "The threat targets ships calling at Saudi ports" goes under the blockade label on the map.
  files.jul = textBeat("jul", [{ markup: L1, at: 0.1, hl: [w("jul", "blockade")] }]);
}

// ───────────────────────────── 7 · NOVEMBER: who came back, then the numbers ─────────────────────────────
const LINES_BACK = [["evergreen", "Evergreen", "8 Nov"], ["one", "ONE", "15 Nov"]];
const LINES_ROW2 = [["maersk", "Maersk"], ["msc", "MSC"], ["cma-cgm", "CMA CGM"], ["hapag-lloyd", "Hapag-Lloyd"], ["cosco", "COSCO"]];
const logoOrName = (slug, name) => existsSync(join(ROOT, `assets/logos/${slug}-mono.png`))
  ? `<img class="lg-img" src="assets/logos/${slug}-mono.png" alt="${esc(name)} logo" />`
  : `<span class="lg-name">${esc(name)}</span>`;
{
  const N3 = "Back: **Evergreen** (8 Nov), **ONE** (15 Nov)";
  same("nov3", N3);
  same("nov4", "100+", "mega container ships since September");
  same("nov1", "$780m", "(+105%)");
  same("nov2", "1,550 ships", "(+33.6%)");
  const N5 = "Still ==~28% below== pre-crisis tonnage";
  same("nov5", N5);
  same("gauge", "~28% below pre-crisis tonnage", "(Lloyd's List, week of 16–22 Nov)");
  const tEver = w("nov", "Evergreen"), tOne = w("nov", "One");
  const tRow2 = [w("nov", "Maersk"), w("nov", "MSC"), w("nov", "CMACGM")];
  const tOver = w("nov", "Over"), tNov = w("nov", "November", 2), t780 = w("nov", "$780"), tTon = w("nov", "tonnage");
  const GRID = { cols: 20, rows: 5, x0: 72, y0: 1000, cw: 46.8, ch: 40 };
  const grid = [];
  for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) grid.push(`<path class="g-ship" d="M${r2(GRID.x0 + c * GRID.cw + 6)} ${GRID.y0 + r * GRID.ch + 10} h24 l9 6 l-9 6 h-24 z" />`);
  const G = { x0: 72, x1: 1008, y: 960, h: 64 };
  const gx = r2(G.x0 + 0.72 * (G.x1 - G.x0));
  files.nov = scene({
    id: "nov",
    style: `    .lg { position: absolute; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 3px solid rgba(244, 241, 234, 0.55); }
    .lg.is-back { border-color: var(--color-gold, #d9a955); }
    .lg-name { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; letter-spacing: 0.02em; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .is-back .lg-name { font-size: 56px; }
    .is-row2 .lg-name { font-size: 28px; }
    .lg-img { max-width: 82%; max-height: 54%; }
    .lg-date { margin-top: 10px; padding: 6px 14px 4px; background: var(--color-gold, #d9a955); color: #13213a; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; letter-spacing: 0.06em; }
    #nov-100 { position: absolute; left: 72px; top: 770px; font-family: "Anton", sans-serif; font-size: 190px; line-height: 1; color: var(--color-gold, #d9a955); }
    #nov-100lab { position: absolute; left: 450px; right: 72px; top: 812px; font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    #nov-grid { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .g-ship { fill: var(--color-gold, #d9a955); }
    #nov-gridsrc { position: absolute; left: 72px; top: 1212px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.72); }
    .big-row { position: absolute; left: 72px; right: 72px; display: flex; align-items: baseline; gap: 28px; }
    #nov-r1 { top: 330px; }
    #nov-r2 { top: 600px; }
    .big { font-family: "Anton", sans-serif; line-height: 1; white-space: nowrap; }
    #nov-rev { font-size: 230px; color: var(--color-gold, #d9a955); }
    #nov-revpct { font-size: 96px; color: var(--color-cream, #f4f1ea); }
    #nov-ships { font-size: 130px; color: var(--color-cream, #f4f1ea); }
    #nov-shipspct { font-size: 80px; color: var(--color-cream, #f4f1ea); }
    .big-lab { position: absolute; left: 72px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(244, 241, 234, 0.8); }
    #nov-revlab { top: 568px; }
    #nov-shipslab { top: 752px; }
    #nov-cmp { position: absolute; left: 72px; top: 800px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.72); }
    #nov-gauge { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #g-frame { fill: none; stroke: rgba(244, 241, 234, 0.6); stroke-width: 3; }
    #g-fill { fill: var(--color-gold, #d9a955); }
    #g-gap { fill: rgba(244, 241, 234, 0.1); }
    .g-tick { stroke: var(--color-cream, #f4f1ea); stroke-width: 3; }
    .g-txt { font-family: "Tinos", "Times New Roman", serif; font-size: 30px; fill: var(--color-cream, #f4f1ea); }
    .g-txt.is-bold { font-weight: 700; }
    #nov-glab { position: absolute; left: 72px; right: 72px; top: ${G.y + G.h + 34}px; font-family: "Tinos", "Times New Roman", serif; font-size: 40px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    #nov-glab i { display: block; font-size: 30px; color: rgba(244, 241, 234, 0.78); margin-top: 6px; }`,
    body: `    <div id="nov-s1">
      ${LINES_BACK.map(([slug, name, date], i) => `<div id="lg-${slug}" class="lg is-back" style="left:${72 + i * 482}px; top:330px; width:454px; height:220px">${logoOrName(slug, name)}<span class="lg-date">${esc(date)}</span></div>`).join("\n      ")}
      ${LINES_ROW2.map(([slug, name], i) => `<div id="lg-${slug}" class="lg is-row2" style="left:${r2(72 + i * 190.5)}px; top:580px; width:174px; height:110px">${logoOrName(slug, name)}</div>`).join("\n      ")}
      <div id="nov-100">100+</div>
      <div id="nov-100lab">mega container ships since September</div>
      <svg id="nov-grid" viewBox="0 0 1080 1920">${grid.join("")}</svg>
      <div id="nov-gridsrc">Ships of 16,000 TEU and above · Lloyd's List</div>
    </div>
    <div id="nov-s2">
      <div id="nov-r1" class="big-row"><span id="nov-rev" class="big">$780m</span><span id="nov-revpct" class="big">(+105%)</span></div>
      <div id="nov-revlab" class="big-lab">Canal revenue, November</div>
      <div id="nov-r2" class="big-row"><span id="nov-ships" class="big">1,550 ships</span><span id="nov-shipspct" class="big">(+33.6%)</span></div>
      <div id="nov-shipslab" class="big-lab">Canal traffic, November</div>
      <div id="nov-cmp">Against November 2025 · ${esc(SRC.nov)}</div>
      <svg id="nov-gauge" viewBox="0 0 1080 1920">
        <rect id="g-gap" x="${gx}" y="${G.y}" width="${r2(G.x1 - gx)}" height="${G.h}" />
        <rect id="g-fill" x="${G.x0}" y="${G.y}" width="${r2(gx - G.x0)}" height="${G.h}" />
        <rect id="g-frame" x="${G.x0}" y="${G.y}" width="${G.x1 - G.x0}" height="${G.h}" />
        <g id="g-marks">
          <line class="g-tick" x1="${G.x1}" y1="${G.y - 62}" x2="${G.x1}" y2="${G.y + G.h}" />
          <text class="g-txt" x="${G.x1 - 12}" y="${G.y - 70}" text-anchor="end">Pre-crisis</text>
          <path class="g-tick" d="M${gx} ${G.y - 12} V${G.y - 22} H${G.x1 - 10} V${G.y - 12}" fill="none" />
          <text class="g-txt is-bold" x="${r2((gx + G.x1) / 2)}" y="${G.y - 34}" text-anchor="middle">~28% below</text>
        </g>
      </svg>
      <div id="nov-glab"><b>~28% below pre-crisis tonnage</b><i>(Lloyd's List, week of 16–22 Nov)</i></div>
    </div>
    <div class="tb">
      <p id="nov-l0" class="tb-line">${words(N3, "nov0")}</p>
      <p id="nov-l1" class="tb-line">${words(N5, "nov1")}</p>
    </div>`,
    js: [
      // screen 1: the lines that came back, then the hundred big ships
      `tl.fromTo("#lg-evergreen", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out" }, ${r2(tEver - 0.05)});`,
      `tl.fromTo("#lg-one", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out" }, ${r2(tOne - 0.05)});`,
      wordsIn("#nov-l0", tEver),
      ...LINES_ROW2.map(([slug], i) => `tl.fromTo("#lg-${slug}", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, ${r2(i < 3 ? tRow2[i] - 0.05 : tRow2[2] + 0.25 * (i - 2))});`),
      fadeOut("#nov-l0", tOver - 0.25, 0.2),
      blurIn("#nov-100", tOver - 0.05),
      fadeIn("#nov-100lab", tOver + 0.15, 0.3),
      `tl.fromTo(".g-ship", { opacity: 0 }, { opacity: 1, duration: 0.12, stagger: 0.012 }, ${r2(tOver + 0.1)});`,
      fadeIn("#nov-gridsrc", tOver + 0.15, 0.3),
      fadeOut("#nov-s1", tNov - 0.25, 0.22),
      // screen 2: November's figures, then the gap still left
      fadeIn(["#nov-revlab", "#nov-shipslab", "#nov-cmp"], tNov - 0.1, 0.3),
      blurIn("#nov-rev", tNov - 0.05),
      counter("#nov-rev", 0, 780, "(v) => '$' + Math.round(v) + 'm'", tNov - 0.05, t780 + 0.35),
      blurIn("#nov-revpct", w("nov", "double") - 0.1),
      blurIn("#nov-ships", t780 + 0.2),
      counter("#nov-ships", 0, 1550, "(v) => Math.round(v).toLocaleString('en-GB') + ' ships'", t780 + 0.2, t780 + 1.0),
      blurIn("#nov-shipspct", t780 + 1.05),
      fadeIn(["#g-frame", "#g-gap"], tTon - 0.3, 0.25),
      `tl.fromTo("#g-fill", { attr: { width: 0 } }, { attr: { width: ${r2(gx - G.x0)} }, duration: 0.9, ease: "power2.out" }, ${r2(tTon - 0.2)});`,
      fadeIn("#g-marks", tTon + 0.6, 0.3),
      fadeIn("#nov-glab", tTon - 0.1, 0.3),
      wordsIn("#nov-l1", tTon - 0.15),
      sweep("nov1-hl1", w("nov", "30") - 0.05),
      `tl.set("#nov-s2", { opacity: 0 }, 0); tl.set("#nov-s2", { opacity: 1 }, ${r2(tNov - 0.12)});`,
    ].join("\n    "),
  });
}

// ───────────────────────────── 8 · WHAT COULD HAPPEN: the terminal | the Red Sea ─────────────────────────────
{
  const W1 = "**What could happen:** the short route cuts ==Asia–Europe voyage times== and fuel costs";
  const W2 = "analysts say returning capacity could push ==freight rates down==";
  const W3 = "**The risk:** the ==Houthi–Saudi conflict== sits on the same sea lane";
  same("what1", W1); same("what2", W2); same("what3", W3);
  const P = { x0: 556, y0: 330, x1: 1040, y1: 1210 };
  const M = view(32.4, 12.2, 44.4, 30.2, P);
  const lane = route(M, [...GULF_OF_ADEN.slice(4), ...RED_SEA_N]);
  // The Saudi Red Sea coast: Saudi Arabia's outline, clipped to a band along that coast
  // (from the Gulf of Aqaba to the Yemeni border) so no land border is drawn.
  const COAST = [[35.0, 29.3], [34.83, 28.7], [34.62, 28.1], [35.2, 28.05], [35.7, 27.35], [36.45, 26.23], [37.27, 25.05], [38.06, 24.09], [39.03, 22.8], [39.17, 21.5], [40.27, 20.15], [41.08, 19.13], [41.53, 18.21], [42.55, 16.89], [42.78, 16.42]];
  const band = [...COAST.map(([lo, la]) => [lo + 0.6, la]), ...COAST.slice().reverse().map(([lo, la]) => [lo - 1.4, la])];
  const toPx = ([lo, la]) => M.xy(lo, la).join(",");
  const projM = d3geo.geoMercator().scale(projection.scale() * M.k).translate([projection.translate()[0] * M.k - M.vb[0] * M.k, projection.translate()[1] * M.k - M.vb[1] * M.k]);
  const saudiD = d3geo.geoPath(projM).digits(1)(saudi);
  const tShort = w("what", "short"), tAn = w("what", "Analysts"), tRisk = w("what", "risk");
  files.what = scene({
    id: "what",
    style: `${MAP_CSS}
    #what-left { position: absolute; left: 0; top: 0; width: 536px; height: 1240px; overflow: hidden; }
    #what-left .cx-push > img { width: 536px; height: 1240px; object-position: 50% 50%; }
    #what-right { position: absolute; left: 544px; top: 0; width: 536px; height: 1240px; overflow: hidden; }
    #what-right > svg { position: absolute; left: -544px; top: 0; width: 1080px; height: 1920px; }
    #what-coast { fill: none; stroke: ${GOLD}; stroke-width: 7; stroke-linejoin: round; }
    #what-fade { position: absolute; left: 0; right: 0; top: 1000px; height: 920px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.6) 110px, rgba(19, 33, 58, 0.92) 190px, #13213a 250px); }`,
    body: `    <div id="what-left">
${shot("what", "what-terminal.jpg", "A European container terminal (placeholder)", S.what.dur).replace(/^ {4}/gm, "      ")}
    </div>
    <div id="what-right">
      <svg viewBox="${M.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" data-layout-allow-overflow>
        <path class="map-land" d="${landD}" data-layout-allow-overflow />
        <path class="map-coast" d="${landD}" data-layout-allow-overflow />
      </svg>
      <svg viewBox="0 0 1080 1920" data-layout-allow-overflow>
        <defs><clipPath id="what-band"><polygon points="${band.map(toPx).join(" ")}" /></clipPath></defs>
        <path class="rt rt-faint" d="${lane.d}" data-layout-allow-overflow />
        <g id="what-coastwrap" data-layout-allow-overflow><path id="what-coast" d="${saudiD}" clip-path="url(#what-band)" /></g>
        ${label(M, [38.0, 20.6], "Red Sea", { cls: "is-sea", anchor: "middle", rot: angleOf(M, [43.0, 13.2], [34.2, 27.5]) + 180, size: 30 })}
        ${label(M, [41.4, 25.6], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}
      </svg>
      <div id="what-ships" style="position:absolute; left:-544px; top:0; width:1080px; height:1920px" data-layout-allow-overflow>
        ${[0, 1].map((i) => ship(`what-s${i}`)).join("\n        ")}
      </div>
    </div>
    <div id="what-fade"></div>
    <div class="tb">
      <p id="what-l0" class="tb-line">${words(W1, "what0")}</p>
      <p id="what-l1" class="tb-line">${words(W2, "what1")}</p>
      <p id="what-l2" class="tb-line">${words(W3, "what2")}</p>
    </div>`,
    js: [
      push("what", S.what.dur, 1.05),
      `tl.fromTo("#what-right", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0.05);`,
      ...[0, 1].map((i) => sail(`#what-s${i}`, lane, (0.15 + 0.4 * i) * lane.len, (0.15 + 0.4 * i) * lane.len + 30 * S.what.dur, 0, S.what.dur)),
      wordsIn("#what-l0", tShort - 0.85),
      sweep("what0-hl1", w("what", "Asia") - 0.05),
      fadeOut("#what-l0", tAn - 0.25),
      wordsIn("#what-l1", tAn - 0.05),
      sweep("what1-hl1", w("what", "freight") - 0.05),
      fadeOut("#what-l1", tRisk - 0.45),
      wordsIn("#what-l2", tRisk - 0.25),
      `tl.fromTo("#what-coastwrap", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${r2(tRisk)});`,
      sweep("what2-hl1", w("what", "conflict") - 0.25),
    ].join("\n    "),
  });
}

// ───────────────────────────── 9 · FOR EGYPT ─────────────────────────────
{
  const E1 = "**For Egypt:** every ship means ==foreign currency.==";
  const E2 = "**November:** the ==most ships== since the crisis began.";
  same("egypt1", E1); same("egypt2", E2);
  same("egypt3", "The comeback", "has started.");
  const tEvery = w("egypt", "every"), tNov = w("egypt", "November");
  files.egypt = scene({
    id: "egypt",
    style: `    #egypt-close { position: absolute; left: 72px; right: 72px; bottom: 480px; font-size: 128px; line-height: 0.96; color: var(--color-cream, #f4f1ea); }
    #egypt-close .cx-gold { color: var(--color-gold, #d9a955); }
    #egypt-fade { position: absolute; left: 0; right: 0; top: 700px; height: 1220px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.2) 120px, rgba(19, 33, 58, 0.5) 240px, rgba(19, 33, 58, 0.8) 360px, rgba(19, 33, 58, 0.95) 440px, #13213a 500px); }`,
    body: `${shot("egypt", "egypt-canal-sunset.jpg", "The Suez Canal at sunset (placeholder)", S.egypt.dur)}
    <div id="egypt-fade"></div>
    <div class="tb">
      <p id="egypt-l0" class="tb-line">${words(E1, "egypt0")}</p>
      <p id="egypt-l1" class="tb-line">${words(E2, "egypt1")}</p>
    </div>
    <h2 id="egypt-close" class="cx-anton">${words("The comeback **has started.**", "egypt2")}</h2>`,
    js: [
      push("egypt", S.egypt.dur, 1.06),
      wordsIn("#egypt-l0", 0.05),
      sweep("egypt0-hl1", w("egypt", "profit") - 0.05),
      fadeOut("#egypt-l0", tNov - 0.25),
      wordsIn("#egypt-l1", tNov - 0.05),
      sweep("egypt1-hl1", w("egypt", "most") - 0.05),
      fadeOut("#egypt-l1", T.egyptLast - 0.22),
      wordsIn("#egypt-close", T.egyptLast),
    ].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
{
  same("sources", BRIEF.sources);
  same("dateLine", BRIEF.dateLine);
  files.endcard = scene({
    id: "endcard",
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 600px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #ec-logo { width: 520px; height: auto; }
    #ec-slogan { margin-top: 40px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 44px 0 40px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 40px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 96px; right: 96px; bottom: 340px; text-align: center; color: var(--color-grey, #6f6f6f); font-size: 30px; line-height: 1.4; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `    <div id="ec-ground"></div>
    <div id="ec-stack" class="cx-serif">
      <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="ec-slogan">Ceteris · All else is never equal</p>
      <div id="ec-rule"></div>
      <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <div id="ec-small" class="cx-serif">
      <p id="ec-sources">${esc(BRIEF.sources)}</p>
      <p id="ec-date">${esc(BRIEF.dateLine)}</p>
      <p id="ec-credits">Footage: [credits] · Map: Natural Earth</p>
    </div>`,
    js: `tl.fromTo("#ec-ground", { backgroundColor: "#13213A" }, { backgroundColor: "#F4F1EA", duration: 0.4, ease: "power2.inOut" }, 0);
    ${blurIn("#ec-logo", 0.2)}
    ${fadeIn("#ec-slogan", 0.3)}
    tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, 0.4);
    ${fadeIn(["#ec-cta", "#ec-small"], 0.3)}`,
  });
}

// ───────────────────────────── TIMELINE STRIP: Late 2023 → Nov 2026, from the map to the end card ─────────────────────────────
const STRIP = { start: S.late.start, dur: r2(S.endcard.start - S.late.start) };
{
  const nodes = [["Late 2023", "late"], ["2024", "y2024"], ["Oct 2025", "oct"], ["2026", "y2026"], ["Jul 2026", "jul"], ["Nov 2026", "nov"]];
  same("timeline", nodes.map(([l]) => l).join(" → "));
  const Y = 1528, X0 = 140, DX = 160;
  const on = nodes.map(([, beat]) => r2(S[beat].start - STRIP.start));
  const js = [fadeIn("#st-svg", 0.0, 0.3)];
  nodes.forEach((_, i) => {
    const t0 = on[i];
    js.push(`tl.fromTo("#st-dot${i}", { attr: { r: 7 }, fill: "#13213A", stroke: "${GREY}" }, { attr: { r: 11 }, fill: "${GOLD}", stroke: "${GOLD}", duration: 0.3, ease: "power2.out", immediateRender: false }, ${t0});`);
    js.push(`tl.fromTo("#st-lab${i}", { fill: "${GREY}" }, { fill: "${GOLD}", duration: 0.3, immediateRender: false }, ${t0});`);
    if (i > 0) js.push(`tl.fromTo("#st-prog", { attr: { x2: ${X0 + (i - 1) * DX} } }, { attr: { x2: ${X0 + i * DX} }, duration: 0.4, ease: "power2.inOut", immediateRender: false }, ${r2(t0 - 0.1)});`);
    if (i + 1 < nodes.length) {
      js.push(`tl.to("#st-dot${i}", { attr: { r: 7 }, fill: "${CREAM}", stroke: "${CREAM}", duration: 0.3 }, ${on[i + 1]});`);
      js.push(`tl.to("#st-lab${i}", { fill: "rgba(244,241,234,0.8)", duration: 0.3 }, ${on[i + 1]});`);
    }
  });
  files.strip = `<template>
  <!-- Generated by tools/build-reel.mjs. The running timeline: the current date lights up. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #st-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .st-dot { stroke-width: 3; }
    .st-lab { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.02em; text-anchor: middle; }
  </style>
  <div id="root" data-composition-id="strip" data-width="1080" data-height="1920">
    <svg id="st-svg" viewBox="0 0 1080 1920">
      <line x1="${X0}" y1="${Y}" x2="${X0 + 5 * DX}" y2="${Y}" stroke="rgba(244,241,234,0.3)" stroke-width="3" />
      <line id="st-prog" x1="${X0}" y1="${Y}" x2="${X0}" y2="${Y}" stroke="${GOLD}" stroke-width="4" />
      ${nodes.map(([lab], i) => `<circle id="st-dot${i}" class="st-dot" cx="${X0 + i * DX}" cy="${Y}" r="7" fill="#13213A" stroke="${GREY}" />
      <text id="st-lab${i}" class="st-lab" x="${X0 + i * DX}" y="${Y + 46}" fill="${GREY}">${esc(lab)}</text>`).join("\n      ")}
    </svg>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${js.join("\n    ")}
    window.__timelines["strip"] = tl;
  </script>
</template>
`;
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
const VOICE = Object.keys(LINE).map((id) => [LINE[id], r2(S[id].start + V[id])]);
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track, kind = "graphics") => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="${track}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
const MAIN = ["hook", "nov", "what", "egypt", "endcard"];
const OVER = ["late", "y2024", "oct", "y2026", "jul"];
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "The ships are coming back to Suez" -->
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
    <title>The ships are coming back to Suez</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
${OVER.map((id) => `      #${id} { z-index: 3; }`).join("\n")}
      #strip { z-index: 5; }
      #chrome { z-index: 10; }
    </style>
  </head>
  <body>
    <!--
${SCENES.map((s) => `      ${s.id.padEnd(10)} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
      map        ${MAP.start.toFixed(2).padStart(6)} - ${(MAP.start + MAP.dur).toFixed(2).padStart(6)} s  (under the dated beats)
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${host("hook", S.hook.start, S.hook.dur, 1)}
${host("map", MAP.start, MAP.dur, 1)}
${MAIN.slice(1).map((id) => host(id, S[id].start, S[id].dur, 1)).join("\n")}
${OVER.map((id) => host(id, S[id].start, S[id].dur, 2)).join("\n")}
${host("strip", STRIP.start, STRIP.dur, 3)}
${host("chrome", 0, CHROME_END, 4)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${t0}" data-duration="${vo(n).dur}" data-track-index="5" data-volume="1"></audio>`).join("\n")}
${MUSIC ? `      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="6" data-volume="1"></audio>` : "      <!-- no music yet -->"}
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
writeFileSync(join(ROOT, "assets/audio/voice-timeline.json"), JSON.stringify({ total: TOTAL, voice: VOICE.map(([n, t0]) => [t0, r2(t0 + vo(n).dur)]) }, null, 1));
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s · map ${MAP.start}–${r2(MAP.start + MAP.dur)} s`);
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
console.log(`land path ${(landD.length / 1024).toFixed(0)} KB`);
