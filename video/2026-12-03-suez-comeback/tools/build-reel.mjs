// build-reel.mjs: writes every composition of "The ships are coming back to Suez".
//
// Every on-screen line is checked against the brief (BRIEF below) and every beat is timed to
// the ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py). The three photos and
// seven logos come from tools/prepare-photos.sh (git-ignored).
//
// Colour code: gold for what the story follows (routes, ships, key figures, places named in the
// voice, which light up on the map as they are spoken); red only for conflict (attacks, the
// Hormuz disruption, the blockade, the Houthi-Saudi conflict), on the map and in the text.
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
const plain = (m) => m.replace(/\*\*|==|!!|\^\^/g, "");
function same(key, ...parts) {
  const got = parts.map(plain).join(" ").replace(/\s+/g, " ").trim();
  if (got !== BRIEF[key]) throw new Error(`Text drift in ${key}:\n  brief: ${BRIEF[key]}\n  reel:  ${got}`);
}
// House rule: the data source is "Lloyd's List", never its longer brand name.
for (const v of Object.values(BRIEF).concat(Object.values(SRC))) if (/Intelligence/i.test(v)) throw new Error("banned word on screen");

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO = JSON.parse(readFileSync(join(ROOT, "assets/audio/vo.json"), "utf8"));
const vo = (n) => VO.lines[n - 1];
// Words match without punctuation, "$", "%" or the hyphens Whisper leaves on split compounds.
const norm = (s) => s.replace(/[.,?!:;$%]/g, "").replace(/^-+|-+$/g, "").toLowerCase();
const at = (n, word, k = 1) => {
  let c = 0;
  for (const w of vo(n).words) if (norm(w.text) === norm(word) && ++c === k) return w.start;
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
  // the hook holds a beat after "Here's why." so it reads clean before the map dissolves in
  ...Object.keys(LINE).map((id) => ({ id, dur: r2(V[id] + vo(LINE[id]).dur + TAIL + (id === "hook" ? 0.45 : 0)) })),
  { id: "endcard", dur: 3.2 },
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
const RED = "#C04A3C"; // conflict only: a muted brick red that sits with the navy, gold and cream
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Tinos and Anton have no →: draw it, in the text's own colour.
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/→/g, ARROW);
// One copy of the words: a gold band sweeps in under them while their colour wipes from cream to
// navy in step (background-clip: text). ==phrase== is highlighted in gold, !!phrase!! in red (a
// conflict; the words stay cream), **words** are gold and bold, ^^place^^ is gold (a country or
// region named in the voice, lit on the map at the same moment).
const hl = (id, text, red = false) => `<span class="cx-w hlx${red ? " is-red" : ""}" id="${id}"><span class="hlx-band" data-layout-allow-occlusion></span><span class="hlx-txt" data-layout-allow-overflow>${esc(text)}</span></span>`;
function words(markup, pfx = "w") {
  const out = [];
  const re = /==(.+?)==|!!(.+?)!!|\*\*(.+?)\*\*|\^\^(.+?)\^\^|(\S+)/g;
  let m, k = 0;
  while ((m = re.exec(markup))) {
    if (m[1]) out.push(hl(`${pfx}-hl${++k}`, m[1]));
    else if (m[2]) out.push(hl(`${pfx}-hl${++k}`, m[2], true));
    else if (m[3]) out.push(...m[3].split(" ").map((x) => `<span class="cx-w cx-gold">${glyph(esc(x))}</span>`));
    else if (m[4]) out.push(...m[4].split(" ").map((x) => `<span class="cx-w cx-place">${glyph(esc(x))}</span>`));
    else out.push(`<span class="cx-w">${glyph(esc(m[5]))}</span>`);
  }
  return out.join(" ");
}
// Motion is calm and even: every reveal takes at least 0.45 s on a gentle ease (sine or power2),
// fades cross rather than cut, and nothing snaps (no power4, no sub-0.3 s pops).
const sweep = (id, t0) => `tl.fromTo("#${id} .hlx-band", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.6, ease: "sine.inOut" }, ${r2(t0)});
    tl.fromTo("#${id} .hlx-txt", { backgroundPosition: "100% 0%" }, { backgroundPosition: "0% 0%", duration: 0.6, ease: "sine.inOut" }, ${r2(t0)});`;
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .cx-w", { opacity: 0, y: 10, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power2.out", stagger: 0.035 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.5) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${Math.max(d, 0.45)}, ease: "sine.out" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.4) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${Math.max(d, 0.35)}, ease: "sine.in" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 12, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power2.out" }, ${r2(t0)});`;
// A counter that ticks up and stops on the exact figure. The final text is in the HTML.
const counter = (sel, from, to, fmt, t0, t1, ease = "power3.out") =>
  `{ const el = document.querySelector("${sel}"); const c = { v: ${from} }; const show = () => { el.textContent = (${fmt})(c.v); };
      tl.set(c, { v: ${from}, onComplete: show }, 0);
      tl.to(c, { v: ${to}, duration: ${r2(Math.max(t1 - t0, 1.2))}, ease: "${ease}", onUpdate: show, onComplete: () => { el.textContent = (${fmt})(${to}); } }, ${r2(t0)}); }`;
const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .hlx { position: relative; display: inline-block; white-space: nowrap; }
    .hlx-band { position: absolute; left: -0.12em; right: -0.12em; top: 6%; bottom: 2%; background: var(--color-gold, #d9a955); }
    .hlx-txt { position: relative; display: inline-block; padding: 0 0.12em; margin: 0 -0.12em; color: transparent; background-image: linear-gradient(to right, #13213a 50%, #f4f1ea 50%); background-size: 200% 100%; background-position: 100% 0%; -webkit-background-clip: text; background-clip: text; }
    .hlx.is-red .hlx-band { background: ${RED}; }
    .hlx.is-red .hlx-txt { background-image: linear-gradient(to right, #f4f1ea 50%, #f4f1ea 50%); }
    .cx-place { color: var(--color-gold, #d9a955); }
    /* The text block: one line at a time, bottom-anchored above the timeline strip. */
    .tb { position: absolute; left: 72px; right: 72px; bottom: 480px; height: 300px; }
    .tb-line { position: absolute; left: 0; right: 0; bottom: 0; font-family: "Tinos", "Times New Roman", serif; font-size: 50px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    .tb-line .cx-gold { font-weight: 700; }
    .tb-src { position: absolute; left: 72px; right: 72px; top: 1452px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.72); }`;
// A scene with xf > 0 starts xf seconds early and dissolves in over the scene before it; its own
// timeline (tl, timed to the voice) then runs from xf, so every cue stays on its word.
const XF = { map: 0.6, nov: 0.6, what: 0.6, egypt: 0.6, endcard: 0.7 };
function scene({ id, style = "", body, js, bg = true }) {
  const xf = XF[id] || 0;
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <link rel="stylesheet" href="assets/reel.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #${id}-xf { position: absolute; inset: 0;${bg ? " background: var(--color-navy, #13213a);" : ""} }
${BASE_CSS}
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    <div id="${id}-xf">
${body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline();
    ${js}
    const root = gsap.timeline({ paused: true });
    ${xf ? `root.fromTo("#${id}-xf", { opacity: 0 }, { opacity: 1, duration: ${xf}, ease: "sine.inOut" }, 0);\n    ` : ""}root.add(tl, ${xf});
    window.__timelines["${id}"] = root;
  </script>
</template>
`;
}
// Photos sit in a band at the top of their beat and bleed into the navy below. The grade is a
// light HyperFrames media treatment (a touch cooler and calmer, so the canal's turquoise sits
// with the palette); the fade is the brand's navy fade. Credits are on the end card.
const GRADING = JSON.stringify({ adjust: { exposure: -0.06, contrast: 0.03, temperature: -0.06, saturation: -0.2 } });
const bleed = (h) => `linear-gradient(to bottom, rgba(19, 33, 58, 0.55) 0px, rgba(19, 33, 58, 0.2) 200px, rgba(19, 33, 58, 0.08) ${Math.round(h * 0.44)}px, rgba(19, 33, 58, 0.35) ${Math.round(h * 0.64)}px, rgba(19, 33, 58, 0.78) ${Math.round(h * 0.83)}px, #13213a ${h}px)`;
const plate = (id, file, alt, dur, h) => `    <div id="${id}-plate" class="plate" style="height:${h}px" data-layout-allow-overflow><img id="${id}-photo" class="clip" data-start="0" data-duration="${dur}" src="assets/footage/${file}" alt="${esc(alt)}" data-color-grading='${GRADING}' style="height:${h}px" data-layout-allow-overflow /></div>
    <div id="${id}-bleed" class="plate-bleed" style="height:${h + 2}px; background:${bleed(h)}"></div>`;
const plateJs = (id, dur, to = 1.06) => `tl.fromTo("#${id}-photo", { scale: 1.0 }, { scale: ${to}, duration: ${dur}, ease: "none" }, 0);`;
const PLATE_CSS = `    .plate { position: absolute; left: 0; top: 0; width: 1080px; overflow: hidden; }
    .plate img { position: absolute; left: 0; top: 0; width: 1080px; object-fit: cover; }
    .plate-bleed { position: absolute; left: 0; top: 0; width: 1080px; }`;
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
// Land without specks: islands under 1,200 km² are left out, so the coast reads clean at every
// scale (Socotra, Cyprus, Crete and Qeshm stay; the reef islets and atolls go).
function dropSpecks(f, minKm2 = 1200) {
  const SR = 4 * Math.PI / 510.1e6; // steradians per km²
  const big = (poly) => { let a = d3geo.geoArea({ type: "Polygon", coordinates: poly }); if (a > 2 * Math.PI) a = 4 * Math.PI - a; return a >= minKm2 * SR; };
  const geoms = f.type === "FeatureCollection" ? f.features.map((x) => x.geometry) : [f.type === "Feature" ? f.geometry : f];
  const polys = geoms.flatMap((g) => (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]));
  return { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: polys.filter(big) } };
}
const LAND = dropSpecks(topojson.feature(landTopo, landTopo.objects.land));
const landD = geoPath(LAND);
const countries = topojson.feature(countriesTopo, countriesTopo.objects.countries).features;
const country = (name) => { const f = countries.find((c) => c.properties.name === name); if (!f) throw new Error(`no ${name} in Natural Earth`); return f; };
const saudi = country("Saudi Arabia");
// Africa as one shape (no inner borders): every country whose centre is in Africa's box, less the
// Middle East and Europe's islands that fall inside it.
const NOT_AFRICA = new Set(["Yemen", "Saudi Arabia", "Oman", "United Arab Emirates", "Qatar", "Bahrain", "Kuwait", "Iraq", "Iran", "Syria", "Lebanon", "Jordan", "Israel", "Palestine", "Cyprus", "N. Cyprus", "Malta", "Saint Helena"]);
const africaGeoms = countriesTopo.objects.countries.geometries.filter((g) => {
  const f = countries.find((c) => c.properties.name === g.properties.name);
  const [lo, la] = d3geo.geoCentroid(f);
  return lo > -26 && lo < 60 && la > -40 && la < 38 && !NOT_AFRICA.has(g.properties.name);
});
if (africaGeoms.length < 50) throw new Error(`Africa: only ${africaGeoms.length} countries`);
const africa = topojson.merge(countriesTopo, africaGeoms);
// Land, or a country, in the big projection's units, clipped to the views a scene uses (+ margin).
function clipTo(vbs, margin = 60) {
  const x0 = Math.min(...vbs.map((v) => v[0])) - margin, y0 = Math.min(...vbs.map((v) => v[1])) - margin;
  const x1 = Math.max(...vbs.map((v) => v[0] + v[2])) + margin, y1 = Math.max(...vbs.map((v) => v[1] + v[3])) + margin;
  return d3geo.geoPath(d3geo.geoMercator().scale(projection.scale()).translate(projection.translate()).clipExtent([[x0, y0], [x1, y1]])).digits(1);
}
const landTopoFeature = LAND;
// A country that lights up when the voice names it: the palette's dark gold, with a gold outline,
// faded in on the word (a see-through gold over the navy land would read grey). Its name turns
// cream and bold on it.
const DARK_GOLD = "#9A6E2E";
const CTRY_CSS = `    .ctry { fill: ${DARK_GOLD}; fill-opacity: 0; stroke: ${GOLD}; stroke-opacity: 0; stroke-width: 2.5px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }`;
const lightUp = (sel, t0, fill = 0.85, d = 0.7) => `tl.to("${sel}", { fillOpacity: ${fill}, strokeOpacity: 1, duration: ${d}, ease: "sine.inOut" }, ${r2(t0)});`;
const lightOff = (sel, t0, d = 0.6) => `tl.to("${sel}", { fillOpacity: 0, strokeOpacity: 0, duration: ${d}, ease: "sine.inOut" }, ${r2(t0)});`;
// a place name on open map: to gold; a country's name on its own lit shape: to cream, bold
const goldLabel = (sel, t0) => `tl.fromTo("${sel} text", { fill: "rgba(244, 241, 234, 0.5)" }, { fill: "${GOLD}", duration: 0.6, ease: "sine.inOut", immediateRender: false }, ${r2(t0)});`;
const litLabel = (sel, t0) => `tl.fromTo("${sel} text", { fill: "rgba(244, 241, 234, 0.5)" }, { fill: "${CREAM}", duration: 0.6, ease: "sine.inOut", immediateRender: false }, ${r2(t0)});
    tl.set("${sel} text", { fontWeight: 700 }, ${r2(t0)});`;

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
// The camera: one driver sets the map's viewBox from the scene's time. Each move zooms about its
// fixed point (the zoom is geometric, so it feels even) on a sine ease. Every overlay (routes,
// ships, labels drawn in one view's screen space) is carried with the land by the same driver, so
// it can fade out and in during a move without sliding or popping.
function camJs(svgSel, views, moves, ovs, dur) {
  const VB = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, v.vb.map((x) => +x.toFixed(3))]));
  return `{
    const VB = ${JSON.stringify(VB)};
    const MOVES = ${JSON.stringify(moves.map(([a, b, t0, d]) => [a, b, r2(t0), r2(d)]))};
    const OVS = ${JSON.stringify(ovs)}.map(([s, v]) => [document.querySelector(s), VB[v]]);
    const svg = document.querySelector("${svgSel}");
    const ease = (p) => -(Math.cos(Math.PI * p) - 1) / 2;
    const lerp = (a, b, p) => {
      const w = a[2] * Math.pow(b[2] / a[2], p), h = (w * a[3]) / a[2];
      const u = Math.abs(b[2] - a[2]) / a[2] < 0.08 ? p : (a[2] - w) / (a[2] - b[2]);
      const cx = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * u, cy = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * u;
      return [cx - w / 2, cy - h / 2, w, h];
    };
    const camAt = (t) => {
      let vb = VB[MOVES[0][0]];
      for (const [f, to, t0, d] of MOVES) {
        if (t >= t0 + d) { vb = VB[to]; continue; }
        if (t > t0) vb = lerp(VB[f], VB[to], ease((t - t0) / d));
        break;
      }
      return vb;
    };
    const apply = (t) => {
      const vb = camAt(t), k = 1080 / vb[2];
      svg.setAttribute("viewBox", vb.map((x) => x.toFixed(2)).join(" "));
      for (const [el, v] of OVS) {
        const tx = (v[0] - vb[0]) * k, ty = (v[1] - vb[1]) * k, sc = (k * v[2]) / 1080;
        el.style.transform = "translate(" + tx.toFixed(2) + "px, " + ty.toFixed(2) + "px) scale(" + sc.toFixed(5) + ")";
      }
    };
    const cam = { t: 0 };
    apply(0);
    tl.fromTo(cam, { t: 0 }, { t: ${r2(dur)}, duration: ${r2(dur)}, ease: "none", immediateRender: false, onUpdate: () => apply(cam.t) }, 0);
  }`;
}
const ship = (id, kind = "box") => `<div id="${id}" class="ship is-${kind}">${HULL[kind]}</div>`;
// Map labels: places and chokepoints only.
const label = (v, [lon, lat], text, { dx = 0, dy = 0, anchor = "start", cls = "", rot = 0, size = 28 } = {}) => {
  const [x, y] = v.xy(lon, lat);
  return `<text class="map-label ${cls}" x="${r2(x + dx)}" y="${r2(y + dy)}" text-anchor="${anchor}" font-size="${size}"${rot ? ` transform="rotate(${r2(rot)} ${r2(x + dx)} ${r2(y + dy)})"` : ""}>${esc(text)}</text>`;
};
const dot = (v, ll, cls = "") => { const [x, y] = v.xy(...ll); return `<circle class="map-dot ${cls}" cx="${x}" cy="${y}" r="9" />`; };
const angleOf = (v, a, b) => { const [ax, ay] = v.xy(...a), [bx, by] = v.xy(...b); return (Math.atan2(by - ay, bx - ax) * 180) / Math.PI; };
const MAP_CSS = `    .map-land { fill: #213354; }
    .ov { position: absolute; inset: 0; transform-origin: 0 0; }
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
    .ring-red { fill: none; stroke: ${RED}; stroke-width: 4; }
    .dot-red { fill: ${RED}; stroke: #13213a; stroke-width: 3; }
    .ring-redfill { fill: rgba(192, 74, 60, 0.3); stroke: ${RED}; stroke-width: 4; }
    .ring-port { fill: rgba(192, 74, 60, 0.22); stroke: ${RED}; stroke-width: 4; }
    .ring-grey { fill: rgba(138, 143, 152, 0.28); stroke: ${GREY}; stroke-width: 3; }
    .map-label.is-country { font-weight: 400; letter-spacing: 0.24em; fill: rgba(244, 241, 234, 0.5); stroke-width: 0; }
    .map-label.is-sea { font-weight: 400; font-style: italic; letter-spacing: 0.06em; fill: rgba(201, 204, 210, 0.85); stroke-width: 0; }
    .map-label.is-grey { fill: #b9bcc2; }
    .map-label { stroke: none; }`;

// A faint drawn chart for screens that would otherwise be plain navy: Natural Earth land a shade
// off the navy, a hairline coast, the Suez lane in faint gold with a few ships on it, and a slow
// push-in. It sits well under the text (its contrast is low by design).
const FULL = { x0: 0, y0: 0, x1: 1080, y1: 1920 };
const SUEZ_LANE = [[34.2, 27.5], ...RED_SEA_N.slice(9), [32.0, 32.4], [31.6, 33.2]];
function chartBg(id, v, { lane = null, ships = 0, dur, speed = 22, mask = "", cls = "" }) {
  const p = clipTo([v.vb], 240);
  const rt = lane ? route(v, lane) : null;
  const ids = rt ? Array.from({ length: ships }, (_, i) => `${id}-cs${i}`) : [];
  const room = rt ? Math.max(0, rt.len - speed * dur) : 0;
  const body = `    <div id="${id}-chart" class="chart ${cls}"${mask ? ` style="-webkit-mask-image: ${mask}; mask-image: ${mask}"` : ""} data-layout-allow-overflow>
      <svg viewBox="${v.str}" preserveAspectRatio="xMidYMid slice" data-layout-allow-overflow><path class="chart-land" d="${p(LAND)}" /></svg>
      ${rt ? `<svg viewBox="0 0 1080 1920" data-layout-allow-overflow><path class="chart-lane" d="${rt.d}" /></svg>` : ""}
      ${ids.map((s) => ship(s)).join("\n      ")}
    </div>`;
  const js = [`tl.fromTo("#${id}-chart", { scale: 1 }, { scale: 1.05, duration: ${r2(dur)}, ease: "none" }, 0);`,
    ...ids.map((s, i) => { const s0 = room * ((i + 0.5) / ids.length); return sail(`#${s}`, rt, s0, s0 + speed * dur, 0, dur); })];
  return { body, js };
}
const CHART_CSS = `    .chart { position: absolute; inset: 0; transform-origin: 50% 45%; }
    .chart > svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .chart-land { fill: #1b2c4a; stroke: rgba(244, 241, 234, 0.17); stroke-width: 1.2px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .chart-lane { fill: none; stroke: rgba(217, 169, 85, 0.32); stroke-width: 3; stroke-dasharray: 2 12; stroke-linecap: round; }
    .chart .ship { position: absolute; left: 0; top: 0; width: 44px; height: 16px; margin: -8px 0 0 -22px; opacity: 0.42; }
    .chart .ship svg { display: block; overflow: visible; }
    .chart .ship path { fill: ${GOLD}; stroke: #13213a; stroke-width: 2; }
    .chart.is-cream .chart-land { fill: rgba(19, 33, 58, 0.045); stroke: rgba(19, 33, 58, 0.16); }`;

// ───────────────────────────── 1 · HOOK ─────────────────────────────
{
  same("hook", "The ships are", "coming back", "to Suez.", "Here's why.");
  same("hookSmall", BRIEF.hookSmall);
  // Below the photo, the canal on a faint chart instead of plain navy.
  const hookChart = chartBg("hook", view(29.4, 25.0, 35.6, 31.9, { x0: 0, y0: 860, x1: 1080, y1: 1920 }), { lane: SUEZ_LANE, ships: 2, dur: S.hook.dur, speed: 26, mask: "linear-gradient(to bottom, transparent 0px, transparent 820px, #000 1120px)" });
  files.hook = scene({
    id: "hook",
    style: `${PLATE_CSS}
${CHART_CSS}
    #hook-small { display: block; margin-bottom: 20px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 38px; letter-spacing: 0.1em; color: var(--color-gold, #d9a955); }
    #hook-a { display: block; font-size: 72px; line-height: 1.0; }
    #hook-b { display: block; font-size: 158px; line-height: 0.95; color: var(--color-gold, #d9a955); }
    #hook-c { display: block; font-size: 158px; line-height: 0.95; }
    #hook-d { margin-top: 22px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 52px; color: var(--color-cream, #f4f1ea); }`,
    body: `${hookChart.body}
${plate("hook", "hook-canal.jpg", "A container ship sailing through the Suez Canal, from the air", S.hook.dur, 900)}
    <div class="cx-block">
      <div id="hook-small">${esc(BRIEF.hookSmall)}</div>
      <h1 class="cx-anton"><span id="hook-a">The ships are</span><span id="hook-b">coming back</span><span id="hook-c">to Suez.</span></h1>
      <p id="hook-d">Here's why.</p>
    </div>`,
    js: `${plateJs("hook", S.hook.dur, 1.07)}
    ${hookChart.js.join("\n    ")}
    // Frame 0 already reads: the cover is the headline over the shot.
    ${blurIn("#hook-d", w("hook", "Here's") - 0.1)}`,
  });
}

// ───────────────────────────── 2–6 · THE MAP (one scene under five dated beats) ─────────────────────────────
const CAM = [
  // [from, to, start, duration] in map time: long, even moves
  ["A", "B", r2(mt("late", "shipping") - 0.2), 1.9],
  ["B", "A", r2(mb("oct") - 0.3), 1.8],
  ["A", "C", r2(mb("y2026") - 0.15), 1.8],
  ["C", "D", r2(mb("jul") - 0.15), 1.7],
];
const settle = (i) => r2(CAM[i][2] + CAM[i][3]);
// Overlays cross-fade during a move, carried by the camera: the old one over its first half, the
// new one over its second half.
// Labels leave as a move starts and arrive as it settles, so no text is read while it scales.
const labOut = (sel, t0) => `tl.to("${sel} text", { opacity: 0, duration: 0.35, ease: "sine.in" }, ${r2(t0)});`;
const labIn = (sel, t1) => `tl.fromTo("${sel} text", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out" }, ${r2(t1 - 0.3)});`;
const ovOut = (sel, i) => fadeOut(sel, CAM[i][2], r2(CAM[i][3] * 0.5)) + "\n    " + labOut(sel, CAM[i][2] - 0.05);
const ovIn = (sel, i) => fadeIn(sel, r2(CAM[i][2] + CAM[i][3] * 0.42), r2(CAM[i][3] * 0.58)) + "\n    " + labIn(sel, settle(i));
const outEnd = (i) => r2(CAM[i][2] + CAM[i][3] * 0.5), inStart = (i) => r2(CAM[i][2] + CAM[i][3] * 0.42);
{
  const A = VIEW.A, B = VIEW.B, C = VIEW.C, D = VIEW.D;
  const SPEED = 62; // px a second
  // A1 · Late 2023: ships head north to Suez; Yemen lights up on "Yemen's"; Bab el-Mandeb turns
  // red on "attacking".
  const a1 = route(A, [...GULF_OF_ADEN.slice(2), ...RED_SEA_N]);
  const tAtt = mt("late", "attacking"), tA1out = outEnd(0), tYemen = mt("late", "Yemen's");
  const a1Ships = [0.12, 0.42, 0.7].map((f, i) => ({ id: `a1-s${i}`, s0: f * a1.len }));
  // B · the long way round: the Suez route goes grey, ships take the Cape.
  const bAfrica = route(B, AFRICA, 2), bSuez = route(B, SUEZ_ROUTE, 2);
  const tB = inStart(0), tBout = outEnd(1);
  const bShips = [0.04, 0.24, 0.44, 0.64, 0.84].map((f, i) => ({ id: `b-s${i}`, s0: f * bAfrica.len }));
  // A2 · Oct 2025: a few ships come back through the Red Sea.
  const a2 = route(A, [...GULF_OF_ADEN.slice(2), ...RED_SEA_N]);
  const tA2 = settle(1), tA2out = outEnd(2);
  // C · 2026: the Gulf lane greys out at Hormuz; oil moves to Yanbu; tankers go north through Suez.
  const cLane = route(C, GULF_LANE), cNorth = route(C, YANBU_N);
  const tC = settle(2), tCout = outEnd(3);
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
  // camera: the map and every overlay move together
  js.push(camJs("#map-svg", VIEW, CAM, [["#ov-a1", "A"], ["#ov-b", "B"], ["#ov-a2", "A"], ["#ov-c", "C"], ["#ov-d", "D"]], tEnd));
  // A1
  js.push(fadeIn("#ov-a1", 0.0, 0.5), ovOut("#ov-a1", 0));
  for (const sh of a1Ships) js.push(sail(`#${sh.id}`, a1, sh.s0, sh.s0 + SPEED * tA1out, 0, tA1out));
  js.push(`tl.fromTo(["#a1-ring0", "#a1-ring1", "#a1-ring2"], { attr: { r: 10 }, opacity: 0.9 }, { attr: { r: 90 }, opacity: 0, duration: 1.8, ease: "sine.out", stagger: 0.5, immediateRender: false }, ${r2(tAtt - 0.1)});`);
  js.push(fadeIn("#a1-bablab", tYemen - 0.4, 0.5), fadeIn("#a1-bab", tAtt - 0.15, 0.5), fadeIn("#a1-glow", tAtt - 0.1, 0.9));
  // the map's colour code: countries the voice names light up in gold
  js.push(`tl.set(".ctry", { fillOpacity: 0, strokeOpacity: 0 }, 0);`);
  js.push(lightUp("#ct-yemen", tYemen - 0.05), litLabel("#a1-yemenlab", tYemen - 0.05), lightOff("#ct-yemen", CAM[0][2]));
  js.push(`tl.to("#a1-route", { stroke: "${GREY}", duration: 0.7, ease: "sine.inOut" }, ${r2(tAtt + 0.3)});`);
  // B
  js.push(ovIn("#ov-b", 0), ovOut("#ov-b", 1));
  js.push(`tl.fromTo("#b-africa", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.0, ease: "sine.inOut" }, ${r2(tB + 0.2)});`);
  for (const sh of bShips) js.push(sail(`#${sh.id}`, bAfrica, sh.s0, sh.s0 + SPEED * 1.25 * (tBout - tB), tB, tBout));
  js.push(`tl.fromTo(".b-ship", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "sine.out", stagger: 0.25 }, ${r2(tB + 0.5)});`);
  js.push(lightUp("#ct-africa", mt("late", "Africa") - 0.15), litLabel("#b-africalab", mt("late", "Africa") - 0.1), lightOff("#ct-africa", mb("y2024") + BARS_IN - 0.15));
  // the 2024 bars sit over the map: it dims under them
  js.push(`tl.fromTo("#map-dim", { opacity: 0 }, { opacity: 0.62, duration: 0.7, ease: "sine.inOut" }, ${r2(mb("y2024") + BARS_IN - 0.25)});`);
  js.push(fadeOut("#b-labels", mb("y2024") + BARS_IN - 0.6, 0.5));
  js.push(`tl.to("#map-dim", { opacity: 0, duration: 0.8, ease: "sine.inOut" }, ${r2(CAM[1][2] - 0.2)});`);
  // A2
  js.push(ovIn("#ov-a2", 1), ovOut("#ov-a2", 2));
  js.push(sail("#a2-s0", a2, 0.02 * a2.len, 0.02 * a2.len + SPEED * (tA2out - tA2 + 0.3), tA2 - 0.3, tA2out));
  js.push(sail("#a2-s1", a2, 0.0, SPEED * (tA2out - tA2 - 0.6), tA2 + 0.3, tA2out));
  js.push(fadeIn("#a2-s1", tA2 + 0.3, 0.6));
  // the pause: Bab el-Mandeb's red cools to grey on "paused"
  { const tP = mt("oct", "paused");
    js.push(`tl.to("#a2-ring", { stroke: "${GREY}", duration: 1.0, ease: "sine.inOut" }, ${r2(tP)});`, fadeOut("#a2-glow", tP, 1.0)); }
  // C
  js.push(ovIn("#ov-c", 2), ovOut("#ov-c", 3));
  js.push(sail("#c-t0", cLane, 0.1 * cLane.len, 0.1 * cLane.len + SPEED * (tHormuz - tC + 0.2), tC - 0.2, tHormuz));
  js.push(sail("#c-t1", cLane, 0.45 * cLane.len, 0.45 * cLane.len + SPEED * (tHormuz - tC + 0.2), tC - 0.2, tHormuz));
  js.push(`tl.to("#c-lane", { stroke: "${GREY}", duration: 0.8, ease: "sine.inOut" }, ${r2(tHormuz - 0.1)});`);
  js.push(`tl.to(["#c-t0", "#c-t1"], { opacity: 0.35, duration: 0.8, ease: "sine.inOut" }, ${r2(tHormuz - 0.1)});`);
  // Iran lights up on "Iran"; Hormuz turns red on "disrupted"; Saudi Arabia lights up on "Saudi"
  { const tIran = mt("y2026", "Iran"), tDis = mt("y2026", "disrupted");
    js.push(lightUp("#ct-iran", tIran - 0.05), litLabel("#c-iranlab", tIran - 0.05), `tl.to("#ct-iran", { fillOpacity: 0, strokeOpacity: 0.7, duration: 0.9, ease: "sine.inOut" }, ${r2(tSaudi)});`, lightOff("#ct-iran", CAM[3][2]));
    js.push(`tl.fromTo(["#c-hpulse0", "#c-hpulse1", "#c-hpulse2"], { attr: { r: 12 }, opacity: 0.9 }, { attr: { r: 100 }, opacity: 0, duration: 1.8, ease: "sine.out", stagger: 0.5, immediateRender: false }, ${r2(tDis - 0.1)});`);
    js.push(fadeIn(["#c-hormuz", "#c-hormuzlab"], tDis - 0.1, 0.6));
    js.push(lightUp("#ct-saudi", tSaudi - 0.1), litLabel("#c-saudilab", tSaudi - 0.1)); }
  js.push(`tl.fromTo("#c-pipe", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: "sine.inOut" }, ${r2(tSaudi - 0.05)});`);
  js.push(fadeIn("#c-head", tSaudi + 1.15, 0.45), fadeIn(["#c-yanbu", "#c-yanbulab"], tSaudi + 0.9, 0.5));
  js.push(fadeIn("#c-oil", tSaudi - 0.05, 0.5), wordsIn("#c-oil", tSaudi), sweep("coil-hl1", mt("y2026", "Red") - 0.05));
  for (let i = 0; i < 3; i++) {
    const t0 = tTankers + i * 0.9;
    js.push(fadeIn(`#c-n${i}`, t0, 0.6), sail(`#c-n${i}`, cNorth, 0, SPEED * 1.1 * (tCout - t0), t0, tCout));
  }
  js.push(fadeIn("#c-suezlab", tTankers, 0.6));
  // D: the blockade's ports in red; Saudi Arabia, lit since 2026, pulses on "Saudi"
  js.push(ovIn("#ov-d", 3));
  ports.forEach(([k], i) => js.push(`tl.fromTo("#d-ring-${k}", { opacity: 0, attr: { r: 34 } }, { opacity: 1, attr: { r: 20 }, duration: 0.7, ease: "sine.out" }, ${r2(tD - 0.2 + i * 0.25)});`, fadeIn(`#d-lab-${k}`, tD - 0.1 + i * 0.25, 0.6)));
  { const tBlk = mt("jul", "blockade"), tSa = mt("jul", "Saudi");
    ports.forEach(([k], i) => js.push(`tl.fromTo(["#d-pulse-${k}-0", "#d-pulse-${k}-1"], { attr: { r: 18 }, opacity: 0.9 }, { attr: { r: 80 }, opacity: 0, duration: 1.7, ease: "sine.out", stagger: 0.55, immediateRender: false }, ${r2(tBlk - 0.1 + i * 0.15)});`));
    js.push(litLabel("#d-saudilab", tD - 0.3), `tl.to("#ct-saudi", { fillOpacity: 1, duration: 0.5, ease: "sine.inOut" }, ${r2(tSa - 0.1)});`, `tl.to("#ct-saudi", { fillOpacity: 0.85, duration: 0.8, ease: "sine.inOut" }, ${r2(tSa + 0.5)});`); }
  js.push(fadeIn("#d-tag", mt("jul", "blockade") - 0.15, 0.6), fadeIn("#d-tag2", mt("jul", "blockade") + 0.6, 0.6));
  for (let i = 0; i < 3; i++) {
    const t0 = tYet - 0.3 + i * 0.4, s0 = (0.04 + 0.2 * i) * dNorth.len;
    js.push(fadeIn(`#d-s${i}`, t0, 0.6), sail(`#d-s${i}`, dNorth, s0, s0 + SPEED * (tEnd - t0), t0, tEnd));
  }

  const [hx, hy] = C.xy(...PLACES.hormuz);
  const [bx, by] = A.xy(...PLACES.bab);
  const [tagX, tagY] = [676, 500]; // empty Saudi interior, right of Yanbu, inside the action-safe box
  const [oilX, oilY] = C.xy(41.2, 29.6);
  files.map = scene({
    id: "map",
    style: `${MAP_CSS}
${CTRY_CSS}
    #map-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #map-dim { position: absolute; inset: 0; background: #13213a; opacity: 0; }
    #map-fade { position: absolute; left: 0; right: 0; top: 1190px; height: 730px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.55) 60px, rgba(19, 33, 58, 0.9) 110px, #13213a 140px); }
    #d-tag { position: absolute; left: ${r2(tagX)}px; top: ${r2(tagY)}px; width: 300px; padding: 12px 16px 14px 18px; border-left: 6px solid ${RED}; background: rgba(19, 33, 58, 0.9); font-family: "Tinos", "Times New Roman", serif; font-size: 30px; line-height: 1.18; color: ${CREAM}; }
    #d-tag2 { display: block; margin-top: 12px; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.85); }
    #c-oil { position: absolute; left: ${r2(oilX)}px; top: ${r2(oilY)}px; width: 290px; padding: 10px 14px 12px; border-left: 5px solid ${GOLD}; background: rgba(19, 33, 58, 0.86); font-family: "Tinos", "Times New Roman", serif; font-size: 32px; line-height: 1.15; color: ${CREAM}; }`,
    body: `    <svg id="map-svg" viewBox="${VIEW.A.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <path class="map-land" d="${landD}" data-layout-allow-overflow />
      <path id="ct-africa" class="ctry" d="${geoPath(africa)}" data-layout-allow-overflow />
      <path id="ct-yemen" class="ctry" d="${geoPath(country("Yemen"))}" data-layout-allow-overflow />
      <path id="ct-saudi" class="ctry" d="${geoPath(saudi)}" data-layout-allow-overflow />
      <path id="ct-iran" class="ctry" d="${geoPath(country("Iran"))}" data-layout-allow-overflow />
      <path class="map-coast" d="${landD}" data-layout-allow-overflow />
    </svg>
    <!-- A1 · Late 2023 -->
    <div id="ov-a1" class="ov">
      <svg viewBox="0 0 1080 1920">
        <defs><radialGradient id="redglow"><stop offset="0" stop-color="${RED}" stop-opacity="0.5" /><stop offset="0.55" stop-color="${RED}" stop-opacity="0.2" /><stop offset="1" stop-color="${RED}" stop-opacity="0" /></radialGradient></defs>
        <circle id="a1-glow" cx="${bx}" cy="${by}" r="150" fill="url(#redglow)" style="opacity:0" />
        <path id="a1-route" class="rt rt-faint" d="${a1.d}" />
        <circle id="a1-ring0" class="ring-red" cx="${bx}" cy="${by}" r="10" style="opacity:0" />
        <circle id="a1-ring1" class="ring-red" cx="${bx}" cy="${by}" r="10" style="opacity:0" />
        <circle id="a1-ring2" class="ring-red" cx="${bx}" cy="${by}" r="10" style="opacity:0" />
        <g id="a1-bab"><circle class="dot-red" cx="${bx}" cy="${by}" r="10" /></g>
        <g id="a1-bablab">${label(A, PLACES.bab, "Bab el-Mandeb", { dx: -24, dy: 2, anchor: "end" })}</g>
        ${label(A, PLACES.suez, "Suez Canal", { dx: 18, dy: 8 })}
        ${label(A, [38.3, 21.0], "Red Sea", { cls: "is-sea", anchor: "middle", rot: redSeaRot(A), size: 30 })}
        ${label(A, [29.6, 26.2], "Egypt", { cls: "is-country", anchor: "middle", size: 28 })}
        ${label(A, [44.2, 24.4], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}
        <g id="a1-yemenlab">${label(A, [46.8, 15.6], "Yemen", { cls: "is-country", anchor: "middle", size: 28 })}</g>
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
          <g id="b-africalab">${label(B, [21, 6], "Africa", { cls: "is-country", anchor: "middle", size: 28 })}</g>
        </g>
        ${(() => { const [x, y] = B.xy(...PLACES.bab); return `<circle class="ring-red" cx="${x}" cy="${y}" r="17" /><circle class="dot-red" cx="${x}" cy="${y}" r="7" />`; })()}
      </svg>
      ${bShips.map((s) => ship(s.id).replace('class="ship', 'class="b-ship ship')).join("\n      ")}
    </div>
    <div id="map-dim"></div>
    <!-- A2 · Oct 2025 -->
    <div id="ov-a2" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path class="rt rt-faint" d="${a2.d}" />
        <circle id="a2-glow" cx="${bx}" cy="${by}" r="150" fill="url(#redglow)" style="opacity:0.7" />
        <circle id="a2-ring" class="ring-red" cx="${bx}" cy="${by}" r="20" />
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
        ${[0, 1, 2].map((i) => `<circle id="c-hpulse${i}" class="ring-red" cx="${hx}" cy="${hy}" r="12" style="opacity:0" />`).join("")}
        <circle id="c-hormuz" class="ring-redfill" cx="${hx}" cy="${hy}" r="30" />
        <g id="c-iranlab">${label(C, [54.2, 29.6], "Iran", { cls: "is-country", anchor: "middle", size: 28 })}</g>
        <g id="c-hormuzlab">${label(C, PLACES.hormuz, "Strait of Hormuz", { dx: 0, dy: -46, anchor: "middle", cls: "is-grey" })}</g>
        <path id="c-pipe" class="rt rt-gold" d="${pipe}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" style="stroke-width:7; stroke-linecap:butt" />
        <polygon id="c-head" points="${head}" fill="${GOLD}" />
        <g id="c-yanbu">${dot(C, PLACES.yanbu)}</g>
        <g id="c-yanbulab">${label(C, PLACES.yanbu, "Yanbu", { dx: -22, dy: 10, anchor: "end" })}</g>
        <g id="c-suezlab">${label(C, PLACES.suez, "Suez Canal", { dx: 18, dy: -10 })}</g>
        <g id="c-saudilab">${label(C, [45.6, 21.0], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}</g>
      </svg>
      <div id="c-oil">${words("^^Saudi^^ oil shifts to the ==Red Sea==", "coil")}</div>
      ${ship("c-t0", "tanker")}
      ${ship("c-t1", "tanker")}
      ${[0, 1, 2].map((i) => ship(`c-n${i}`, "tanker")).join("\n      ")}
    </div>
    <!-- D · July 2026 -->
    <div id="ov-d" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path class="rt rt-faint" d="${dNorth.d}" />
        ${ports.map(([k, name]) => { const [x, y] = D.xy(...PLACES[k]); return `<circle id="d-pulse-${k}-0" class="ring-red" cx="${x}" cy="${y}" r="18" style="opacity:0" /><circle id="d-pulse-${k}-1" class="ring-red" cx="${x}" cy="${y}" r="18" style="opacity:0" />
        <circle id="d-ring-${k}" class="ring-port" cx="${x}" cy="${y}" r="20" />\n        <g id="d-lab-${k}">${label(D, PLACES[k], name, { dx: 32, dy: 10 })}</g>`; }).join("\n        ")}
        <g id="d-saudilab">${label(D, [43.6, 19.8], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}</g>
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
const textBeat = (id, lines, extraStyle = "", extraBody = "", extraJs = [], extraOut = []) => {
  // lines: [{ key, markup, at, hlAt? }] shown one at a time
  const body = lines.map((L, i) => `      <p id="${id}-l${i}" class="tb-line">${words(L.markup, `${id}${i}`)}</p>`).join("\n");
  const js = [];
  lines.forEach((L, i) => {
    js.push(wordsIn(`#${id}-l${i}`, L.at));
    (L.hl || []).forEach((h, k) => js.push(sweep(`${id}${i}-hl${k + 1}`, h)));
    if (i + 1 < lines.length) js.push(fadeOut(`#${id}-l${i}`, lines[i + 1].at - 0.38, 0.4));
  });
  // the beat hands over to the next one with a fade, never a cut
  js.push(fadeOut([`#${id}-l${lines.length - 1}`, `#${id}-src`, ...extraOut], r2(S[id].dur - 0.45), 0.45));
  return scene({
    id,
    bg: false,
    style: extraStyle,
    body: `${extraBody}
    <div class="tb">
${body}
    </div>
    <p id="${id}-src" class="tb-src">Source: ${esc(SRC[id])}</p>`,
    js: [...extraJs, fadeIn(`#${id}-src`, 0.1, 0.5), ...js].join("\n    "),
  });
};
{
  const L1 = "**Late 2023:** ^^Yemen's^^ Houthis start !!attacking ships!! in the Red Sea", L2 = "Shipping lines ==reroute around Africa==";
  same("late1", L1); same("late2", L2);
  files.late = textBeat("late", [
    { markup: L1, at: 0.1, hl: [w("late", "attacking")] },
    { markup: L2, at: w("late", "shipping") - 0.1, hl: [w("late", "Africa") - 0.2] },
  ]);
}
{
  // 2024: the canal's revenue as two bars to scale, over the dimmed map.
  same("bars", "Canal revenue:", "2023", "$10.25bn", "→", "2024", "$3.99bn");
  const SHIPS = "Ships: ==−50%==";
  same("ships", SHIPS);
  const BASE = 1150, MAXH = 560, BW = 250;
  const h23 = MAXH, h24 = Math.round((3.99 / 10.25) * MAXH);
  // "Ships: −50%" as ten ships, five of which go dark: the brief's own proportion, no new figure.
  const SROW = { n: 10, dx: 92, y: 1262 }, sx0 = (1080 - ((SROW.n - 1) * SROW.dx + 58)) / 2;
  const shipRow = Array.from({ length: SROW.n }, (_, i) => `<path id="y2024-sh${i}" class="y-ship" d="M${r2(sx0 + i * SROW.dx)} ${SROW.y} h44 l14 9 l-14 9 h-44 z" />`).join("");
  const t10 = w("y2024", "10"), t4 = w("y2024", "four");
  const FALL = r2(Math.max(t4 - t10, 1.5)); // the 2024 bar falls over the whole "10 billion dollars to four"
  // The ships line and row come in with the bars, and half the row goes dark as revenue falls.
  files.y2024 = textBeat("y2024", [{ markup: SHIPS, at: BARS_IN + 0.25, hl: [t10 + 0.3] }],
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
    #y2024-arrow { position: absolute; left: 474px; top: ${BASE - h24 - 120}px; font-size: 120px; line-height: 1; color: var(--color-gold, #d9a955); }
    #y2024-ships { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .y-ship { fill: ${GOLD}; stroke: ${GOLD}; stroke-width: 2; stroke-linejoin: round; }`,
    `    <div id="y2024-title">Canal revenue</div>
    <div id="y2024-b0" class="bar"></div>
    <div id="y2024-b1" class="bar"></div>
    <div id="y2024-base"></div>
    <div id="y2024-v0" class="bar-val">$10.25bn</div>
    <div id="y2024-v1" class="bar-val">$3.99bn</div>
    <div id="y2024-y0" class="bar-year">2023</div>
    <div id="y2024-y1" class="bar-year">2024</div>
    <div id="y2024-arrow">${ARROW}</div>
    <svg id="y2024-ships" viewBox="0 0 1080 1920">${shipRow}</svg>`,
    [fadeIn(["#y2024-title", "#y2024-base", "#y2024-y0", "#y2024-y1"], BARS_IN - 0.1, 0.6),
      `tl.fromTo("#y2024-b0", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 1.0, ease: "power2.out" }, ${r2(BARS_IN + 0.05)});`,
      blurIn("#y2024-v0", t10 - 0.2),
      // 2024 starts at 2023's height and falls; its figure rides the bar down, counting to $3.99bn
      `tl.fromTo("#y2024-b1", { scaleY: ${r2(h23 / h24)}, transformOrigin: "50% 100%", opacity: 0 }, { scaleY: 1, opacity: 1, duration: ${FALL}, ease: "sine.inOut" }, ${r2(t10 + 0.15)});`,
      `tl.fromTo("#y2024-v1", { y: ${-(h23 - h24)} }, { y: 0, duration: ${FALL}, ease: "sine.inOut" }, ${r2(t10 + 0.15)});`,
      fadeIn("#y2024-v1", t10 + 0.15, 0.5),
      counter("#y2024-v1", 10.25, 3.99, "(v) => '$' + v.toFixed(2) + 'bn'", t10 + 0.15, t10 + 0.15 + FALL, "sine.inOut"),
      fadeIn("#y2024-arrow", t10 + 0.15, 0.6),
      `tl.fromTo(".y-ship", { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.5, ease: "sine.out", stagger: 0.06 }, ${r2(BARS_IN + 0.3)});`,
      `tl.to([${Array.from({ length: SROW.n / 2 }, (_, i) => `"#y2024-sh${SROW.n - 1 - i}"`).join(", ")}], { fill: "#13213A", stroke: "${GREY}", duration: 0.6, ease: "sine.inOut", stagger: 0.16 }, ${r2(t10 + 0.2)});`],
    ["#y2024-title", ".bar", "#y2024-base", ".bar-val", ".bar-year", "#y2024-arrow", "#y2024-ships"]);
}
{
  const L = "**Oct 2025:** the Houthis ==pause attacks== on merchant ships";
  same("oct", L);
  files.oct = textBeat("oct", [{ markup: L, at: 0.1, hl: [w("oct", "paused")] }]);
}
{
  const L1 = "**2026:** the !!Iran war!! disrupts the Strait of Hormuz", L2 = "^^Saudi^^ oil shifts to the ==Red Sea==", L3 = "Suez crude tanker traffic ==above pre-crisis levels==";
  same("y26a", L1); same("y26b", L2); same("y26c", L3);
  // "Saudi oil shifts to the Red Sea" labels the arrow on the map (see the map scene).
  files.y2026 = textBeat("y2026", [
    { markup: L1, at: 0.1, hl: [w("y2026", "Iran") - 0.05] },
    { markup: L3, at: w("y2026", "Saudi") + 0.75, hl: [w("y2026", "tankers") + 0.1] },
  ]);
}
{
  const L1 = "**July 2026:** the Houthis declare a !!blockade!! on ^^Saudi^^ Red Sea ports", L2 = "The threat targets ==ships calling at Saudi ports==";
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
  const tRow2 = [w("nov", "Maersk"), w("nov", "MSC"), w("nov", "CMAC")]; // Whisper writes CMA CGM as "CMAC-GM"
  const tOver = w("nov", "Over"), tNov = w("nov", "November", 2), t780 = w("nov", "780"), tTon = w("nov", "tonnage");
  const GRID = { cols: 20, rows: 5, x0: 72, y0: 730, cw: 46.8, ch: 40 };
  const grid = [];
  for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) grid.push(`<path class="g-ship" d="M${r2(GRID.x0 + c * GRID.cw + 6)} ${GRID.y0 + r * GRID.ch + 10} h24 l9 6 l-9 6 h-24 z" />`);
  const G = { x0: 72, x1: 1008, y: 960, h: 64 };
  const gx = r2(G.x0 + 0.72 * (G.x1 - G.x0));
  // Once the photo goes, the figures sit on a faint chart of the canal with ships moving through it.
  const novChart = chartBg("nov", view(29.0, 26.4, 36.4, 32.6, FULL), { lane: SUEZ_LANE, ships: 4, dur: r2(S.nov.dur + XF.nov), speed: 20 });
  files.nov = scene({
    id: "nov",
    style: `${PLATE_CSS}
${CHART_CSS}
    #nov-chart { opacity: 0; }
    #nov-s2 { opacity: 0; }
    .lg { position: absolute; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(19, 33, 58, 0.66); }
    .lg.is-back { background: rgba(19, 33, 58, 0.84); }
    .lg-name { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; letter-spacing: 0.02em; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .is-back .lg-name { font-size: 56px; }
    .is-row2 .lg-name { font-size: 28px; }
    .lg-img { display: block; max-width: 78%; max-height: 56%; }
    .is-back .lg-img { max-width: 80%; max-height: 46%; }
    .lg-date { margin-top: 10px; padding: 6px 14px 4px; background: var(--color-gold, #d9a955); color: #13213a; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; letter-spacing: 0.06em; }
    #nov-100 { position: absolute; left: 72px; top: 480px; font-family: "Anton", sans-serif; font-size: 190px; line-height: 1; color: var(--color-gold, #d9a955); }
    #nov-100lab { position: absolute; left: 450px; right: 72px; top: 522px; font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    #nov-grid { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .g-ship { fill: var(--color-gold, #d9a955); }
    #nov-gridsrc { position: absolute; left: 72px; top: 942px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: rgba(244, 241, 234, 0.72); }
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
    body: `${novChart.body}
${plate("nov", "nov-containers.jpg", "Maersk containers stacked at a port", r2(S.nov.dur + XF.nov), 760)}
    <div id="nov-s1">
      <div id="nov-logos">
      ${LINES_BACK.map(([slug, name, date], i) => `<div id="lg-${slug}" class="lg is-back" style="left:${72 + i * 482}px; top:600px; width:454px; height:210px">${logoOrName(slug, name)}<span class="lg-date">${esc(date)}</span></div>`).join("\n      ")}
      ${LINES_ROW2.map(([slug, name], i) => `<div id="lg-${slug}" class="lg is-row2" style="left:${i < 3 ? 72 + i * 320 : 232 + (i - 3) * 320}px; top:${i < 3 ? 836 : 978}px; width:296px; height:118px">${logoOrName(slug, name)}</div>`).join("\n      ")}
      </div>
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
      `tl.fromTo("#lg-evergreen", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, ${r2(tEver - 0.15)});`,
      `tl.fromTo("#lg-one", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, ${r2(tOne - 0.15)});`,
      wordsIn("#nov-l0", tEver - 0.05),
      ...LINES_ROW2.map(([slug], i) => `tl.fromTo("#lg-${slug}", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" }, ${r2(i < 3 ? tRow2[i] - 0.15 : tRow2[2] + 0.4 * (i - 2))});`),
      plateJs("nov", r2(S.nov.dur + XF.nov), 1.06),
      ...novChart.js,
      fadeOut("#nov-l0", tOver - 0.55, 0.45),
      fadeOut(["#nov-logos", "#nov-plate", "#nov-bleed"], tOver - 0.7, 0.8),
      fadeIn("#nov-chart", tOver - 0.6, 1.2),
      blurIn("#nov-100", tOver - 0.15),
      fadeIn("#nov-100lab", tOver + 0.1, 0.6),
      `tl.fromTo(".g-ship", { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.4, ease: "sine.out", stagger: 0.016 }, ${r2(tOver + 0.1)});`,
      fadeIn("#nov-gridsrc", tOver + 0.4, 0.6),
      fadeOut("#nov-s1", tNov - 0.5, 0.45),
      // screen 2: November's figures, then the gap still left
      fadeIn(["#nov-revlab", "#nov-shipslab", "#nov-cmp"], tNov - 0.15, 0.6),
      blurIn("#nov-rev", tNov - 0.1),
      counter("#nov-rev", 0, 780, "(v) => '$' + Math.round(v) + 'm'", tNov - 0.1, t780 + 0.5),
      blurIn("#nov-revpct", w("nov", "double") - 0.15),
      blurIn("#nov-ships", t780 + 0.5),
      counter("#nov-ships", 0, 1550, "(v) => Math.round(v).toLocaleString('en-GB') + ' ships'", t780 + 0.5, t780 + 2.0),
      blurIn("#nov-shipspct", t780 + 1.9),
      fadeIn(["#g-frame", "#g-gap"], tTon - 0.4, 0.6),
      `tl.fromTo("#g-fill", { attr: { width: 0 } }, { attr: { width: ${r2(gx - G.x0)} }, duration: 1.6, ease: "sine.inOut" }, ${r2(tTon - 0.3)});`,
      fadeIn("#g-marks", tTon + 1.0, 0.6),
      fadeIn("#nov-glab", tTon - 0.2, 0.6),
      wordsIn("#nov-l1", tTon - 0.2),
      sweep("nov1-hl1", w("nov", "30") - 0.1),
      `tl.set("#nov-s2", { opacity: 1 }, ${r2(tNov - 0.2)});`,
      fadeOut(["#nov-l1", "#nov-s2"], r2(S.nov.dur - 0.55), 0.5),
    ].join("\n    "),
  });
}

// ───────────────────────────── 8 · WHAT COULD HAPPEN: drawn, Asia to Europe, then the Red Sea ─────────────────────────────
{
  const W1t = "**What could happen:** the short route cuts ==Asia–Europe voyage times== and fuel costs";
  const W2t = "analysts say returning capacity could push ==freight rates down==";
  const W3t = "**The risk:** the !!Houthi–Saudi conflict!! sits on the same sea lane";
  same("what1", W1t); same("what2", W2t); same("what3", W3t);
  // Two views on the same projection: Asia to Europe both ways round, then the Red Sea.
  const W = { A: view(-14, -37, 108, 56), B: view(31.5, 11.5, 46, 30.5) };
  const wPath = clipTo([W.A.vb, W.B.vb]);
  const wLand = wPath(landTopoFeature);
  const ASIA_START = [[103.8, 1.25], [100.5, 3.2], [97.5, 5.6], [94, 6.2], [88, 6], [80, 5.4]];
  const EUROPE_END = [[-10, 47.5], [-5.5, 48.8], [-1.5, 50.2], [2.0, 51.2], [4.0, 51.95]];
  const viaSuez = route(W.A, [...ASIA_START.slice(0, -1), ...SUEZ_ROUTE, ...EUROPE_END.slice(1)], 2);
  const viaCape = route(W.A, [...ASIA_START.slice(0, -1), ...AFRICA, ...EUROPE_END.slice(1)], 2);
  const lane = route(W.B, [...GULF_OF_ADEN.slice(4), ...RED_SEA_N]);
  // the conflict's stretch of the lane: Bab el-Mandeb to the latitude of Jeddah
  const hot = route(W.B, [[43.6, 12.4], [43.35, 12.6], ...RED_SEA_N.slice(0, 5)]);
  const tShort = w("what", "short"), tCosts = w("what", "costs"), tAn = w("what", "Analysts"), tRisk = w("what", "risk");
  const tAsia = w("what", "Asia"), tEur = w("what", "Europe"), tSaudi = w("what", "Saudi"), tConf = w("what", "conflict"), tSame = w("what", "same");
  const cam = { t0: r2(tRisk - 0.6), d: 1.7 };
  const tW2 = r2(cam.t0 + cam.d);
  // The race: one ship each way, leaving Asia together at the same speed, from "Why come back?".
  // The Suez ship reaches Europe on "costs"; the other is still off Africa. Geometry only: no
  // times or distances shown.
  const tDraw = 0.25, tGo = r2(w("what", "Why") + 0.75), tArrive = r2(tCosts + 0.3);
  const v = viaSuez.len / (tArrive - tGo);
  const tCapeEnd = r2(tAn + 0.6);
  // Returning capacity: a calm stream of ships on the Suez route.
  const stream = [0, 1, 2, 3, 4].map((i) => ({ id: `wa-r${i}`, t0: r2(tAn - 0.2 + i * 0.6) }));
  const v2 = viaSuez.len / 7.5;
  const [sx, sy] = W.A.xy(...PLACES.suez), [ex, ey] = W.A.xy(4.0, 51.95), [ax, ay] = W.A.xy(103.8, 1.25);
  const [bx2, by2] = W.B.xy(...PLACES.bab);
  const js = [
    camJs("#what-svg", W, [["A", "B", cam.t0, cam.d]], [["#wa", "A"], ["#wb", "B"]], S.what.dur),
    `tl.set(".ctry", { fillOpacity: 0, strokeOpacity: 0 }, 0);`,
    fadeIn("#wa", 0.0, 0.5), fadeOut("#wa", cam.t0, r2(cam.d * 0.5)), labOut("#wa", cam.t0 - 0.05),
    `tl.fromTo("#wa-cape", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: "sine.inOut" }, ${tDraw});`,
    `tl.fromTo("#wa-suez", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: "sine.inOut" }, ${r2(tDraw + 0.1)});`,
    goldLabel("#wa-asialab", tAsia - 0.1), goldLabel("#wa-europelab", tEur - 0.1),
    fadeIn(["#wa-s", "#wa-c"], tGo - 0.3, 0.5),
    sail("#wa-s", viaSuez, 0, viaSuez.len, tGo, tArrive),
    sail("#wa-c", viaCape, 0, v * (tCapeEnd - tGo), tGo, tCapeEnd),
    `tl.fromTo("#wa-pulse0", { attr: { r: 10 }, opacity: 0.9 }, { attr: { r: 56 }, opacity: 0, duration: 1.6, ease: "sine.out", immediateRender: false }, ${tArrive});`,
    fadeOut("#wa-s", tArrive + 0.5, 0.6), fadeOut("#wa-c", tCapeEnd, 0.6), fadeOut("#wa-cape", tAn, 0.9),
    ...stream.map((r) => fadeIn(`#${r.id}`, r.t0, 0.5) + "\n    " + sail(`#${r.id}`, viaSuez, 0, v2 * (tW2 - r.t0), r.t0, tW2)),
    fadeIn("#wb", r2(cam.t0 + cam.d * 0.42), r2(cam.d * 0.58)), labIn("#wb", tW2),
    ...[0, 1, 2].map((i) => sail(`#wb-s${i}`, lane, (0.06 + 0.3 * i) * lane.len, (0.06 + 0.3 * i) * lane.len + 40 * (S.what.dur - tW2 + 0.3), tW2 - 0.3, S.what.dur)),
    lightUp("#wct-saudi", tSaudi - 0.1), litLabel("#wb-saudilab", tSaudi - 0.1),
    `tl.fromTo("#wb-hot", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "sine.inOut" }, ${r2(tConf - 0.15)});`,
    fadeIn("#wb-glow", tConf - 0.1, 0.9),
    `tl.fromTo(["#wb-pulse0", "#wb-pulse1"], { attr: { r: 10 }, opacity: 0.9 }, { attr: { r: 80 }, opacity: 0, duration: 1.7, ease: "sine.out", stagger: 0.55, immediateRender: false }, ${r2(tConf - 0.1)});`,
    `tl.to("#wb-lane", { stroke: "${RED}", opacity: 1, duration: 0.8, ease: "sine.inOut" }, ${r2(tSame - 0.15)});`,
    wordsIn("#what-l0", 0.15),
    sweep("what0-hl1", tAsia - 0.1),
    fadeOut("#what-l0", tAn - 0.45),
    wordsIn("#what-l1", tAn - 0.1),
    sweep("what1-hl1", w("what", "freight") - 0.1),
    fadeOut("#what-l1", tRisk - 0.55),
    wordsIn("#what-l2", tRisk - 0.2),
    sweep("what2-hl1", w("what", "Houthi") - 0.05),
  ];
  files.what = scene({
    id: "what",
    style: `${MAP_CSS}
${CTRY_CSS}
    #what-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #wb-hot { fill: none; stroke: rgba(192, 74, 60, 0.42); stroke-width: 44; stroke-linecap: round; stroke-linejoin: round; }
    #wb-lane { opacity: 0.7; }
    #what-fade { position: absolute; left: 0; right: 0; top: 1190px; height: 730px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.55) 60px, rgba(19, 33, 58, 0.9) 110px, #13213a 140px); }`,
    body: `    <svg id="what-svg" viewBox="${W.A.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <path class="map-land" d="${wLand}" data-layout-allow-overflow />
      <path id="wct-saudi" class="ctry" d="${wPath(saudi)}" data-layout-allow-overflow />
      <path class="map-coast" d="${wLand}" data-layout-allow-overflow />
    </svg>
    <!-- Asia to Europe -->
    <div id="wa" class="ov">
      <svg viewBox="0 0 1080 1920">
        <path id="wa-cape" class="rt" d="${viaCape.d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" style="stroke:${GREY}; stroke-width:4; stroke-linecap:butt" />
        <path id="wa-suez" class="rt rt-gold" d="${viaSuez.d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" style="stroke-linecap:butt" />
        <circle id="wa-pulse0" class="ring" cx="${ex}" cy="${ey}" r="10" style="opacity:0" />
        ${dot(W.A, PLACES.suez, "is-cream")}
        ${label(W.A, PLACES.suez, "Suez Canal", { dx: 18, dy: -16 })}
        <circle class="map-dot is-cream" cx="${ex}" cy="${ey}" r="8" />
        <circle class="map-dot is-cream" cx="${ax}" cy="${ay}" r="8" />
        ${dot(W.A, PLACES.cape, "is-cream")}
        ${label(W.A, PLACES.cape, "Cape of Good Hope", { dx: -22, dy: 10, anchor: "end" })}
        <g id="wa-europelab">${label(W.A, [31, 51.5], "Europe", { cls: "is-country", anchor: "middle", size: 30 })}</g>
        <g id="wa-asialab">${label(W.A, [92, 24], "Asia", { cls: "is-country", anchor: "middle", size: 30 })}</g>
      </svg>
      ${ship("wa-c")}
      ${ship("wa-s")}
      ${stream.map((r) => ship(r.id)).join("\n      ")}
    </div>
    <!-- the Red Sea -->
    <div id="wb" class="ov" style="opacity:0">
      <svg viewBox="0 0 1080 1920">
        <defs><radialGradient id="wredglow"><stop offset="0" stop-color="${RED}" stop-opacity="0.5" /><stop offset="0.55" stop-color="${RED}" stop-opacity="0.2" /><stop offset="1" stop-color="${RED}" stop-opacity="0" /></radialGradient></defs>
        <circle id="wb-glow" cx="${bx2}" cy="${by2}" r="160" fill="url(#wredglow)" style="opacity:0" />
        <path id="wb-hot" d="${hot.d}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" />
        <path id="wb-lane" class="rt rt-faint" d="${lane.d}" />
        <circle id="wb-pulse0" class="ring-red" cx="${bx2}" cy="${by2}" r="10" style="opacity:0" />
        <circle id="wb-pulse1" class="ring-red" cx="${bx2}" cy="${by2}" r="10" style="opacity:0" />
        ${label(W.B, PLACES.bab, "Bab el-Mandeb", { dx: -24, dy: 2, anchor: "end" })}
        ${label(W.B, PLACES.suez, "Suez Canal", { dx: 18, dy: 8 })}
        ${label(W.B, [36.6, 21.4], "Red Sea", { cls: "is-sea", anchor: "middle", rot: angleOf(W.B, [43.0, 13.2], [34.2, 27.5]) + 180, size: 30 })}
        <g id="wb-saudilab">${label(W.B, [42.6, 24.6], "Saudi Arabia", { cls: "is-country", anchor: "middle", size: 28 })}</g>
        ${label(W.B, [46.3, 15.3], "Yemen", { cls: "is-country", anchor: "middle", size: 28 })}
      </svg>
      ${[0, 1, 2].map((i) => ship(`wb-s${i}`)).join("\n      ")}
    </div>
    <div id="what-fade"></div>
    <div class="tb">
      <p id="what-l0" class="tb-line">${words(W1t, "what0")}</p>
      <p id="what-l1" class="tb-line">${words(W2t, "what1")}</p>
      <p id="what-l2" class="tb-line">${words(W3t, "what2")}</p>
    </div>`,
    js: js.join("\n    "),
  });
}

// ───────────────────────────── 9 · FOR EGYPT ─────────────────────────────
{
  const E1 = "**For Egypt:** every ship means ==foreign currency.==";
  const E2 = "**November:** the ==most ships== since the crisis began.";
  same("egypt1", E1); same("egypt2", E2);
  same("egypt3", "The comeback", "has started.");
  const tEvery = w("egypt", "every"), tNov = w("egypt", "November"), tEgypt = w("egypt", "Egypt");
  // A small map under the photo: Egypt lights up as the voice names it; ships keep moving north
  // through the Gulf of Suez and the canal.
  const EB = { x0: 200, y0: 720, x1: 880, y1: 1110 };
  const E = view(24.5, 21.5, 37.5, 32.2, EB);
  const ePath = clipTo([E.vb], 120);
  const eLand = ePath(landTopoFeature);
  const canal = route(E, [[34.2, 27.5], ...RED_SEA_N.slice(9)]);
  const eShips = [0, 1, 2, 3].map((i) => ({ id: `eg-s${i}`, s0: (0.02 + 0.24 * i) * canal.len }));
  const EG = { top: 600, h: 760 };
  files.egypt = scene({
    id: "egypt",
    style: `${PLATE_CSS}
${MAP_CSS}
${CTRY_CSS}
    #eg-map { position: absolute; left: 0; top: ${EG.top}px; width: 1080px; height: ${EG.h}px; overflow: hidden; -webkit-mask-image: linear-gradient(to bottom, transparent 0px, #000 150px, #000 ${EG.h - 230}px, transparent ${EG.h}px); mask-image: linear-gradient(to bottom, transparent 0px, #000 150px, #000 ${EG.h - 230}px, transparent ${EG.h}px); }
    #eg-map > svg { position: absolute; left: 0; top: ${-EG.top}px; width: 1080px; height: 1920px; overflow: visible; }
    #eg-map .ship { margin-top: ${-EG.top - 8}px; }
    #egypt-close { position: absolute; left: 72px; right: 72px; bottom: 480px; font-size: 128px; line-height: 0.96; color: var(--color-cream, #f4f1ea); }
    #egypt-close .cx-gold { color: var(--color-gold, #d9a955); }
    `,
    body: `${plate("egypt", "egypt-convoy.jpg", "A convoy of ships in the Suez Canal, from the air", r2(S.egypt.dur + XF.egypt), 720)}
    <div id="eg-map">
      <svg viewBox="${E.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" data-layout-allow-overflow>
        <path class="map-land" d="${eLand}" data-layout-allow-overflow />
        <path id="ect-egypt" class="ctry" d="${ePath(country("Egypt"))}" data-layout-allow-overflow />
        <path class="map-coast" d="${eLand}" data-layout-allow-overflow />
      </svg>
      <svg viewBox="0 0 1080 1920" data-layout-allow-overflow>
        <path class="rt rt-faint" d="${canal.d}" />
        ${dot(E, PLACES.suez)}
        ${label(E, PLACES.suez, "Suez Canal", { dx: 20, dy: -12 })}
        <g id="eg-egyptlab">${label(E, [29.2, 26.0], "Egypt", { cls: "is-country", anchor: "middle", size: 32 })}</g>
      </svg>
      ${eShips.map((sh) => ship(sh.id)).join("\n      ")}
    </div>

    <div class="tb">
      <p id="egypt-l0" class="tb-line">${words(E1, "egypt0")}</p>
      <p id="egypt-l1" class="tb-line">${words(E2, "egypt1")}</p>
    </div>
    <h2 id="egypt-close" class="cx-anton">${words("The comeback **has started.**", "egypt2")}</h2>`,
    js: [
      plateJs("egypt", r2(S.egypt.dur + XF.egypt), 1.06),
      `tl.set(".ctry", { fillOpacity: 0, strokeOpacity: 0 }, 0);`,
      `tl.fromTo("#eg-map", { scale: 1 }, { scale: 1.04, transformOrigin: "50% 50%", duration: ${S.egypt.dur}, ease: "none" }, 0);`,
      lightUp("#ect-egypt", tEgypt - 0.05), litLabel("#eg-egyptlab", tEgypt - 0.05),
      ...eShips.map((sh) => sail(`#${sh.id}`, canal, sh.s0, sh.s0 + 26 * S.egypt.dur, 0, S.egypt.dur)),
      wordsIn("#egypt-l0", 0.1),
      sweep("egypt0-hl1", w("egypt", "revenue") - 0.05), // the take says "revenue" where the script says "means dollars": see CLIPS.md
      fadeOut("#egypt-l0", tNov - 0.05, 0.35),
      wordsIn("#egypt-l1", tNov + 0.22),
      sweep("egypt1-hl1", w("egypt", "most") - 0.1),
      fadeOut("#egypt-l1", T.egyptLast - 0.25, 0.35),
      wordsIn("#egypt-close", T.egyptLast + 0.05),
    ].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
{
  same("sources", BRIEF.sources);
  same("dateLine", BRIEF.dateLine);
  const ecChart = chartBg("ec", view(26.5, 12, 50, 33.5, FULL), { dur: r2(S.endcard.dur + XF.endcard), cls: "is-cream", mask: "linear-gradient(to bottom, #000 0px, #000 1300px, transparent 1560px)" });
  files.endcard = scene({
    id: "endcard",
    bg: false,
    style: `${CHART_CSS}
    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 600px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #ec-logo { width: 520px; height: auto; }
    #ec-slogan { margin-top: 40px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 44px 0 40px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 40px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 96px; right: 96px; bottom: 340px; text-align: center; color: var(--color-grey, #6f6f6f); font-size: 30px; line-height: 1.4; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `    <div id="ec-ground"></div>
${ecChart.body}
    <div id="ec-stack" class="cx-serif">
      <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="ec-slogan">Ceteris · All else is never equal</p>
      <div id="ec-rule"></div>
      <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <div id="ec-small" class="cx-serif">
      <p id="ec-sources">${esc(BRIEF.sources)}</p>
      <p id="ec-date">${esc(BRIEF.dateLine)}</p>
      <p id="ec-credits">Photos: [credits] · Map: Natural Earth</p>
    </div>`,
    js: `${ecChart.js.join("\n    ")}
    ${blurIn("#ec-logo", 0.0)}
    ${fadeIn("#ec-slogan", 0.05, 0.6)}
    tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "sine.inOut" }, 0.15);
    ${fadeIn(["#ec-cta", "#ec-small"], 0.1, 0.6)}`,
  });
}

// ───────────────────────────── TIMELINE STRIP: Late 2023 → Nov 2026, from the map to the end card ─────────────────────────────
const STRIP = { start: S.late.start, dur: r2(S.endcard.start - S.late.start) };
{
  const nodes = [["Late 2023", "late"], ["2024", "y2024"], ["Oct 2025", "oct"], ["2026", "y2026"], ["Jul 2026", "jul"], ["Nov 2026", "nov"]];
  same("timeline", nodes.map(([l]) => l).join(" → "));
  const Y = 1528, X0 = 140, DX = 160;
  const on = nodes.map(([, beat]) => r2(S[beat].start - STRIP.start));
  const js = [fadeIn("#st-svg", 0.0, 0.7)];
  nodes.forEach((_, i) => {
    const t0 = on[i];
    js.push(`tl.fromTo("#st-dot${i}", { attr: { r: 7 }, fill: "#13213A", stroke: "${GREY}" }, { attr: { r: 11 }, fill: "${GOLD}", stroke: "${GOLD}", duration: 0.6, ease: "sine.inOut", immediateRender: false }, ${r2(t0 + 0.2)});`);
    js.push(`tl.fromTo("#st-lab${i}", { fill: "${GREY}" }, { fill: "${GOLD}", duration: 0.6, ease: "sine.inOut", immediateRender: false }, ${r2(t0 + 0.2)});`);
    if (i > 0) js.push(`tl.fromTo("#st-prog", { attr: { x2: ${X0 + (i - 1) * DX} } }, { attr: { x2: ${X0 + i * DX} }, duration: 0.9, ease: "sine.inOut", immediateRender: false }, ${r2(t0 - 0.3)});`);
    if (i + 1 < nodes.length) {
      js.push(`tl.to("#st-dot${i}", { attr: { r: 7 }, fill: "${CREAM}", stroke: "${CREAM}", duration: 0.6, ease: "sine.inOut" }, ${r2(on[i + 1] + 0.2)});`);
      js.push(`tl.to("#st-lab${i}", { fill: "rgba(244,241,234,0.8)", duration: 0.6, ease: "sine.inOut" }, ${r2(on[i + 1] + 0.2)});`);
    }
  });
  js.push(`tl.to("#st-svg", { opacity: 0, duration: 0.6, ease: "sine.in" }, ${r2(STRIP.dur - XF.endcard)});`);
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
    tl.to(["#chrome-tag", "#chrome-logo", "#chrome-top"], { opacity: 0, duration: 0.6, ease: "sine.in" }, ${r2(CHROME_END - XF.endcard)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
const VOICE = Object.keys(LINE).map((id) => [LINE[id], r2(S[id].start + V[id])]);
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track, kind = "graphics") => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(start - (XF[id] || 0))}" data-duration="${r2(dur + (XF[id] || 0))}" data-track-index="${track}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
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
