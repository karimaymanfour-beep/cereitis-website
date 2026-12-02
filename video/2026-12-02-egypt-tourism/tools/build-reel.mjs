// build-reel.mjs: writes every composition of "The region's tourists fell away. Egypt's still grew."
//
// Every on-screen line is checked against the brief (BRIEF below) and every beat is timed to
// the voiceover (assets/audio/vo.json, from tools/process-vo.py).
//
// Run from this reel's folder (needs d3-geo, topojson-client, world-atlas in a scratch folder,
// never in the website):
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm i d3-geo topojson-client world-atlas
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
const land110 = req("world-atlas/land-110m.json");
const countriesTopo = req("world-atlas/countries-50m.json");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
const BRIEF = {
  hook: "22% fewer tourists in the Middle East. Egypt got more.",
  hookStats: "Middle East −22% · Egypt +3%",
  hookSmall: "International arrivals, H1 2026",
  mapTags: "UAE −42% · Bahrain −55% · Kuwait −48% · Jordan −32%",
  mapLabel: "Air passenger arrivals, Q2 2026 vs Q2 2025",
  chartTitle: "Egypt, international arrivals, 2026",
  chartSource: "UN Tourism",
  chartBars: "Q1 +16% · Q2 −7% · H1 +3%",
  arrivals: "12.7m tourists Jan–Aug 2026, +4.1%.",
  arrivalsSmall: "2025: a record ~19m, +21%",
  revenue: "$18.4bn tourism revenue, Jul 2025–Jun 2026, +10.3%",
  revenueSmall: "Jan–Aug 2026: $12bn, +1.7%",
  hotels: "185 hotels under construction.",
  hotelsSmall: "W Hospitality Group, via IDSC",
  watch: "What to watch: the full-year 2026 count. WTTC expects Egypt's travel and tourism sector to grow 3% in 2026.",
  sources: "Sources: UN Tourism, World Bank, CBE, IDSC",
  dateLine: "Data as of 2 December 2026",
};
const plain = (m) => m.replace(/\[\[|\]\]|\{\{|\}\}/g, "");
function same(key, ...parts) {
  const got = parts.map(plain).join(" ").replace(/\s+/g, " ").trim();
  if (got !== BRIEF[key]) throw new Error(`Text drift in ${key}:\n  brief: ${BRIEF[key]}\n  reel:  ${got}`);
}

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO_PATH = join(ROOT, "assets/audio/vo.json");
if (!existsSync(VO_PATH)) throw new Error("assets/audio/vo.json is missing: run tools/process-vo.py first");
const VO = JSON.parse(readFileSync(VO_PATH, "utf8"));
const vo = (n) => VO.lines[n - 1];
const at = (n, word, k = 1) => {
  let c = 0;
  for (const w of vo(n).words) if (w.text.replace(/[.,?!:;]/g, "").toLowerCase() === word.toLowerCase() && ++c === k) return w.start;
  throw new Error(`word "${word}" not found in voice line ${n}`);
};
const r2 = (v) => +v.toFixed(2);
const LEAD = 0.08, TAIL = 0.12;
const V = { hook: 0.05, map: LEAD, chart: LEAD, arrivals: LEAD, revenue: LEAD, hotels: LEAD, watch: LEAD };
const T = {
  // hook
  hookRed: r2(V.hook + at(1, "fewer") - 0.05),
  hookME: r2(V.hook + at(1, "Middle") - 0.05),
  hookEgypt: r2(V.hook + at(1, "got") - 0.03),
  // map: UAE and Bahrain on their names, Kuwait and Jordan right after, then Egypt pulses
  uae: r2(V.map + at(2, "UAE") - 0.05),
  bahrain: r2(V.map + at(2, "Bahrain") - 0.05),
  // chart
  q1: r2(V.chart + at(3, "Up") - 0.05),
  q2: r2(V.chart + at(3, "down") - 0.05),
  h1: r2(V.chart + at(3, "Still") - 0.05),
  // counters land on the spoken figure
  arrLand: r2(V.arrivals + at(4, "million")),
  arrLine: r2(V.arrivals + at(4, "4") - 0.05),
  arrSmall: r2(V.arrivals + at(4, "2025") - 0.1),
  revLand: r2(V.revenue + at(5, "billion")),
  hotLand: r2(V.hotels + at(6, "hotels")),
  // what to watch
  watchLine: r2(V.watch + at(7, "Next")),
  watchWttc: r2(V.watch + at(7, "count") - 0.05),
};
T.kuwait = r2(T.bahrain + 0.55);
T.jordan = r2(T.kuwait + 0.45);
T.pulse = r2(T.jordan + 0.5);
const SCENES = [
  { id: "hook", dur: r2(V.hook + vo(1).dur + TAIL) },
  { id: "map", dur: r2(Math.max(V.map + vo(2).dur + TAIL, T.pulse + 0.7)) },
  { id: "chart", dur: r2(Math.max(V.chart + vo(3).dur + TAIL, T.h1 + 1.2)) },
  { id: "arrivals", dur: r2(Math.max(V.arrivals + vo(4).dur + TAIL, Math.max(T.arrSmall, T.arrLand + 0.4) + 1.55)) },
  { id: "revenue", dur: r2(Math.max(V.revenue + vo(5).dur + TAIL, T.revLand + 0.4 + 1.55)) },
  { id: "hotels", dur: r2(Math.max(V.hotels + vo(6).dur + TAIL, T.hotLand + 0.35 + 1.55)) },
  { id: "watch", dur: r2(Math.max(V.watch + vo(7).dur + TAIL, T.watchWttc + 3.1)) },
  { id: "endcard", dur: 3.0 },
];
let t = 0;
for (const s of SCENES) { s.start = r2(t); t += s.dur; }
const TOTAL = r2(t);
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const CHROME_END = S.endcard.start;

// ───────────────────────────── map: coastline only, five countries named ─────────────────────────────
const W = 3000;
const projection = d3geo.geoMercator().fitWidth(W, { type: "MultiPoint", coordinates: [[10, 5], [70, 45]] });
const P = (lon, lat) => projection([lon, lat]).map((v) => +v.toFixed(1));
const FRAME = { x0: 72, y0: 330, x1: 1008, y1: 1170 };
function framing(lon0, lat0, lon1, lat1, R = FRAME) {
  const [x0, y1] = projection([lon0, lat0]);
  const [x1, y0] = projection([lon1, lat1]);
  const k = Math.min((R.x1 - R.x0) / (x1 - x0), (R.y1 - R.y0) / (y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const vb = [cx - (R.x0 + R.x1) / 2 / k, cy - (R.y0 + R.y1) / 2 / k, 1080 / k, 1920 / k];
  return { k, vb, str: vb.map((v) => +v.toFixed(2)).join(" ") };
}
const F = framing(23.5, 16, 58.5, 36.5); // the map beat: Egypt to the Gulf
const FH = framing(12, 11, 61, 38.5); // the hook: Libya to Oman
const toScreen = ([x, y]) => [r2((x - F.vb[0]) * F.k), r2((y - F.vb[1]) * F.k)];
const toScreenH = ([x, y]) => [r2((x - FH.vb[0]) * FH.k), r2((y - FH.vb[1]) * FH.k)];
const EXT = [[Math.min(F.vb[0], FH.vb[0]) - 100, Math.min(F.vb[1], FH.vb[1]) - 100], [Math.max(F.vb[0] + F.vb[2], FH.vb[0] + FH.vb[2]) + 100, Math.max(F.vb[1] + F.vb[3], FH.vb[1] + FH.vb[3]) + 100]];
const clipProj = d3geo.geoMercator().scale(projection.scale()).translate(projection.translate()).clipExtent(EXT);
const path = d3geo.geoPath(clipProj).digits(1);
const landD = path(topojson.feature(landTopo, landTopo.objects.land));
const countries = topojson.feature(countriesTopo, countriesTopo.objects.countries).features;
const country = (name) => {
  const f = countries.find((c) => c.properties.name === name);
  if (!f) throw new Error(`no country ${name}`);
  return path(f);
};
// Tags: [id, Natural Earth name, label, figure, anchor lon/lat, tag offset from the anchor in px]
const TAGS = [
  ["uae", "United Arab Emirates", "UAE", "−42%", [54.3, 23.9], [-150, 120]],
  ["bahrain", "Bahrain", "Bahrain", "−55%", [50.55, 26.05], [70, -150]],
  ["kuwait", "Kuwait", "Kuwait", "−48%", [47.65, 29.35], [10, -190]],
  ["jordan", "Jordan", "Jordan", "−32%", [36.6, 31.0], [-60, -170]],
];
same("mapTags", TAGS.map(([, , l, f]) => `${l} ${f}`).join(" · "));
const EGYPT_LABEL_AT = toScreen(P(29.6, 26.4));
// UN Tourism's Middle East region, the area the −22% covers, Egypt included. Palestine is in
// the group and Israel is not (UN Tourism counts it in Europe): both stay neutral, so the map
// draws no line between them.
const ME = ["Bahrain", "Iraq", "Jordan", "Kuwait", "Lebanon", "Libya", "Oman", "Qatar", "Saudi Arabia", "Syria", "United Arab Emirates", "Yemen", "Egypt"];
const RED = "#B5483B", MUTED = "#213354", GOLD = "#D9A955", GREY = "#8A8F98";
const slug = (n) => n.toLowerCase().replace(/[^a-z]+/g, "-");
const TAG_ID = Object.fromEntries(TAGS.map(([id, ne]) => [ne, id]));
const meEastToWest = ME.map((n) => ({ n, lon: d3geo.geoCentroid(countries.find((c) => c.properties.name === n))[0] })).sort((a, b) => b.lon - a.lon).map((c) => c.n);

// ───────────────────────────── shared helpers ─────────────────────────────
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function words(markup, hlPrefix) {
  const out = [];
  let n = 0, m;
  const re = /\[\[(.+?)\]\]|\{\{(.+?)\}\}|(\S+)/g;
  while ((m = re.exec(markup))) {
    if (m[1]) {
      n += 1;
      out.push(`<span class="cx-w cx-hl" id="${hlPrefix}-hl${n}"><span>${esc(m[1])}</span><span class="cx-hl-fill" aria-hidden="true" data-layout-allow-occlusion>${esc(m[1])}</span></span>`);
    } else if (m[2]) out.push(...m[2].split(" ").map((w) => `<span class="cx-w cx-gold">${esc(w)}</span>`));
    else out.push(`<span class="cx-w">${esc(m[3])}</span>`);
  }
  return { html: out.join(" "), highlights: n };
}
// Words arrive one by one (blur to sharp, 60 ms apart); highlights sweep when asked.
function wordsIn(sel, nWords, t0) {
  return { js: `tl.fromTo("${sel} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.06 }, ${r2(t0)});`, done: t0 + nWords * 0.06 + 0.14 };
}
const sweep = (sel, t0) => `tl.fromTo("${sel} .cx-hl-fill", { clipPath: "inset(6% 100% 2% 0%)" }, { clipPath: "inset(6% 0% 2% 0%)", duration: 0.4, ease: "power2.inOut" }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.3) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, ${r2(t0)});`;
const credit = (id, text) => `<div id="${id}-credit" class="cx-credit">${esc(text)}</div>`;
function scene({ id, style = "", body, js }) {
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <link rel="stylesheet" href="assets/reel.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: var(--color-navy, #13213a); }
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
// A full-bleed shot (placeholder until the licensed stock arrives) with a slow push-in.
const shot = (id, file, alt, dur) => `    <div class="cx-push" id="${id}-push">
      <img id="${id}-shot" class="clip" data-start="0" data-duration="${dur}" src="assets/footage/${file}" alt="${esc(alt)}" />
    </div>
    <div class="cx-fade-bottom is-tall"></div>`;
const topShade = (id) => `<div id="${id}-topshade" style="position:absolute; left:0; right:0; top:0; height:560px; background:linear-gradient(to bottom, rgba(19,33,58,0.85) 0%, rgba(19,33,58,0.74) 32%, rgba(19,33,58,0.6) 52%, rgba(19,33,58,0.28) 74%, rgba(19,33,58,0) 100%)"></div>`;
const push = (id, dur, to = 1.05) => `tl.fromTo("#${id}-push", { scale: 1.0 }, { scale: ${to}, duration: ${dur}, ease: "none" }, 0);`;
// A counter that ticks up and stops on the exact figure. The final text is in the HTML.
const counter = (sel, from, to, fmt, t0, t1, ease = "power2.out") =>
  `{ const el = document.querySelector("${sel}"); const c = { v: ${from} }; const show = () => { el.textContent = (${fmt})(c.v); };
      tl.fromTo(c, { v: ${from} }, { v: ${to}, duration: ${r2(t1 - t0)}, ease: "${ease}", onUpdate: show, onComplete: () => { el.textContent = (${fmt})(${to}); } }, ${r2(t0)});
      tl.set(c, { v: ${from}, onComplete: show }, 0); }`;

const files = {};

// 1 · HOOK — the region turns red on "fewer tourists"; Egypt turns gold on "got more".
{
  same("hook", "22% fewer tourists in the Middle East.", "Egypt got more.");
  same("hookStats", "Middle East −22% · Egypt +3%");
  const [mx, my] = toScreenH(P(44.8, 23.2));
  const [ex, ey] = toScreenH(P(29.8, 24.2));
  const [etx, ety] = toScreenH(P(27.4, 13.6));
  files.hook = scene({
    id: "hook",
    style: `    #hook-cam { position: absolute; inset: 0; }
    .hook-country { fill: ${MUTED}; stroke: ${MUTED}; stroke-width: 1.6px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .hook-tag { position: absolute; transform: translate(-50%, -50%); padding: 12px 22px 14px; background: rgba(19, 33, 58, 0.92); border-left: 5px solid ${RED}; white-space: nowrap; }
    #hook-tag-egypt { border-left-color: var(--color-gold, #d9a955); }
    .hook-tag-name { display: block; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.9); }
    .hook-tag-fig { display: block; font-family: "Anton", sans-serif; font-size: 112px; line-height: 0.95; color: var(--color-cream, #f4f1ea); }
    #hook-tag-egypt .hook-tag-name, #hook-tag-egypt .hook-tag-fig { color: var(--color-gold, #d9a955); }
    #hook-leader { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #hook-leader line { stroke: rgba(217, 169, 85, 0.85); stroke-width: 2; }
    #hook-small { position: absolute; left: 72px; right: 72px; bottom: 556px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 32px; color: rgba(244, 241, 234, 0.85); }
    #hook-a { font-size: 58px; line-height: 1.02; }
    #hook-b { font-size: 132px; line-height: 0.95; color: var(--color-gold, #d9a955); }`,
    body: `    <!-- HOOK · UN Tourism's Middle East region; no internal border lines are drawn. -->
    <div id="hook-cam">
      <svg id="hook-svg" class="map" viewBox="${FH.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <path class="map-land" d="${landD}" />
        ${ME.map((n) => `<path id="hook-c-${slug(n)}" class="hook-country" d="${country(n)}" />`).join("\n        ")}
        <path class="map-coast" d="${landD}" />
      </svg>
      <svg id="hook-leader" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg"><line id="hook-leader-egypt" x1="${ex}" y1="${ey}" x2="${etx}" y2="${ety}" /></svg>
      <div id="hook-tag-me" class="hook-tag" style="left:${mx}px; top:${my}px"><span class="hook-tag-name">Middle East</span><span class="hook-tag-fig">−22%</span></div>
      <div id="hook-tag-egypt" class="hook-tag" style="left:${etx}px; top:${ety}px"><span class="hook-tag-name">Egypt</span><span class="hook-tag-fig">+3%</span></div>
    </div>
    <div class="map-fade"></div>
    ${credit("hook", "Data: UN Tourism · Map: Natural Earth")}
    <div id="hook-small">${esc(BRIEF.hookSmall)}</div>
    <div class="cx-block">
      <h1 class="cx-anton"><span id="hook-a">22% fewer tourists in the Middle East.</span><br /><span id="hook-b">Egypt got more.</span></h1>
    </div>`,
    js: `// Frame 0 is the cover: a neutral map, the line already there.
    tl.fromTo("#hook-cam", { scale: 1.0, transformOrigin: "50% 40%" }, { scale: 1.04, duration: ${S.hook.dur}, ease: "power1.out" }, 0);
    // "fewer tourists": the Middle East turns red, east to west. Egypt too: it is inside the −22%.
    tl.fromTo(${JSON.stringify(meEastToWest.map((n) => `#hook-c-${slug(n)}`))}, { fill: "${MUTED}", stroke: "${MUTED}" }, { fill: "${RED}", stroke: "${RED}", duration: 0.35, ease: "power2.out", stagger: 0.05 }, ${T.hookRed});
    ${blurIn("#hook-tag-me", T.hookME)}
    ${fadeIn("#hook-small", T.hookME + 0.15)}
    // "got more": Egypt turns gold and its figure lands.
    tl.fromTo("#hook-c-egypt", { fill: "${RED}", stroke: "${RED}" }, { fill: "${GOLD}", stroke: "${GOLD}", duration: 0.35, ease: "power2.out", immediateRender: false }, ${T.hookEgypt});
    ${fadeIn("#hook-leader-egypt", T.hookEgypt + 0.05, 0.2)}
    ${blurIn("#hook-tag-egypt", T.hookEgypt + 0.08)}`,
  });
}

// 2 · MAP — UAE, Bahrain, Kuwait, Jordan fade to grey with their figures; Egypt stays gold.
{
  same("mapLabel", BRIEF.mapLabel);
  const tags = TAGS.map(([id, ne, label, fig, ll, [dx, dy]]) => {
    const [ax, ay] = toScreen(P(...ll));
    return { id, ne, label, fig, ax, ay, tx: r2(ax + dx), ty: r2(ay + dy) };
  });
  files.map = scene({
    id: "map",
    style: `    #map-cam { position: absolute; inset: 0; }
    .map-country { fill: ${RED}; stroke: ${RED}; stroke-width: 1.6px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    #map-c-egypt { fill: ${GOLD}; stroke: ${GOLD}; }
    .map-tag { position: absolute; transform: translate(-50%, -50%); padding: 10px 18px 12px; background: rgba(19, 33, 58, 0.92); border-left: 4px solid #8a8f98; white-space: nowrap; }
    .map-tag-name { display: block; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.12em; text-transform: uppercase; color: #c9ccd2; }
    .map-tag-fig { display: block; font-family: "Anton", sans-serif; font-size: 64px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #map-egypt-label { position: absolute; transform: translate(-50%, -50%); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; letter-spacing: 0.16em; color: #13213a; }
    #map-leaders { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #map-leaders line { stroke: rgba(201, 204, 210, 0.75); stroke-width: 2; }
    #map-label { font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }`,
    body: `    <!-- MAP · neutral base, no internal border lines; picks up from the hook, then names four countries. -->
    <div id="map-cam">
      <svg id="map-svg" class="map" viewBox="${FH.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <path class="map-land" d="${landD}" />
        ${ME.filter((n) => n !== "Egypt").map((n) => `<path id="map-c-${TAG_ID[n] || slug(n)}" class="map-country map-me" d="${country(n)}" />`).join("\n        ")}
        <path id="map-c-egypt" class="map-country" d="${country("Egypt")}" />
        <path class="map-coast" d="${landD}" />
      </svg>
      <svg id="map-leaders" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
        ${tags.map((g) => `<line id="map-leader-${g.id}" x1="${g.ax}" y1="${g.ay}" x2="${g.tx}" y2="${g.ty}" />`).join("\n        ")}
      </svg>
      <div id="map-egypt-label" style="left:${EGYPT_LABEL_AT[0]}px; top:${EGYPT_LABEL_AT[1]}px">EGYPT</div>
      ${tags.map((g) => `<div id="map-tag-${g.id}" class="map-tag" style="left:${g.tx}px; top:${g.ty}px"><span class="map-tag-name">${esc(g.label)}</span><span class="map-tag-fig">${esc(g.fig)}</span></div>`).join("\n      ")}
    </div>
    <div class="map-fade"></div>
    ${credit("map", "Data: World Bank (OAG) · Map: Natural Earth")}
    <div class="cx-block"><p id="map-label">${esc(BRIEF.mapLabel)}</p></div>`,
    js: `// From the hook's last frame: the camera moves in on the Gulf as the region's red fades back.
    tl.fromTo("#map-svg", { attr: { viewBox: "${FH.str}" } }, { attr: { viewBox: "${F.str}" }, duration: 1.2, ease: "power2.inOut" }, 0.1);
    tl.fromTo(".map-me", { fill: "${RED}", stroke: "${RED}" }, { fill: "${MUTED}", stroke: "${MUTED}", duration: 0.7, ease: "power2.inOut" }, 0.2);
    tl.fromTo("#map-cam", { scale: 1.0, transformOrigin: "50% 38%" }, { scale: 1.03, duration: ${r2(S.map.dur - 1.3)}, ease: "none" }, 1.3);
    ${fadeIn("#map-label", 0.1)}
    ${fadeIn("#map-egypt-label", 1.2)}
    ${tags.map((g) => `// ${g.label}: fades to grey, its figure arrives
    tl.fromTo("#map-c-${g.id}", { fill: "${MUTED}", stroke: "${MUTED}" }, { fill: "${GREY}", stroke: "${GREY}", duration: 0.45, ease: "power2.out", immediateRender: false }, ${T[g.id]});
    tl.fromTo("#map-leader-${g.id}", { opacity: 0 }, { opacity: 1, duration: 0.25 }, ${r2(T[g.id] + 0.1)});
    tl.fromTo("#map-tag-${g.id}", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.22, ease: "power3.out" }, ${r2(T[g.id] + 0.15)});`).join("\n    ")}
    // Egypt pulses once at the end of the beat.
    tl.fromTo("#map-c-egypt", { fill: "${GOLD}", stroke: "${GOLD}" }, { fill: "#F0CF8C", stroke: "#F0CF8C", duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, ${T.pulse});`,
  });
}

// 3 · CHART — Egypt's 2026 quarters, with a visible zero line. H1 gets an outline.
{
  same("chartTitle", BRIEF.chartTitle);
  same("chartBars", "Q1 +16% · Q2 −7% · H1 +3%");
  const ZERO = 1130, PX = 28, BW = 220, X0 = 130, GAP = 80;
  const bars = [["q1", "Q1", 16, "+16%"], ["q2", "Q2", -7, "−7%"], ["h1", "H1", 3, "+3%"]].map(([id, cat, v, lab], i) => ({ id, cat, v, lab, x: X0 + i * (BW + GAP), h: Math.abs(v) * PX }));
  files.chart = scene({
    id: "chart",
    style: `    #chart-title { position: absolute; left: 72px; right: 72px; top: 352px; font-size: 68px; line-height: 1.02; color: var(--color-cream, #f4f1ea); }
    #chart-source { position: absolute; left: 72px; top: 516px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 32px; color: rgba(244, 241, 234, 0.8); }
    #chart-zero { position: absolute; left: 72px; right: 72px; top: ${ZERO - 2}px; height: 4px; background: var(--color-cream, #f4f1ea); }
    #chart-zero-label { position: absolute; right: 72px; top: ${ZERO + 10}px; font-family: "Tinos", "Times New Roman", serif; font-size: 28px; color: rgba(244, 241, 234, 0.7); }
    .bar { position: absolute; width: ${BW}px; }
    .bar.is-solid { background: var(--color-gold, #d9a955); }
    .bar.is-half { background: rgba(217, 169, 85, 0.32); border: 4px solid var(--color-gold, #d9a955); }
    .bar-val { position: absolute; width: ${BW}px; text-align: center; font-family: "Anton", sans-serif; font-size: 76px; line-height: 1; color: var(--color-gold, #d9a955); }
    .bar-cat { position: absolute; width: ${BW}px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 36px; letter-spacing: 0.12em; color: var(--color-cream, #f4f1ea); }`,
    body: `    <h2 id="chart-title" class="cx-anton"><span class="cx-gold">Egypt,</span> international arrivals, 2026</h2>
    <div id="chart-source">Source: ${esc(BRIEF.chartSource)}</div>
    ${bars.map((b) => {
      const up = b.v > 0;
      const barStyle = up ? `left:${b.x}px; top:${ZERO - b.h}px; height:${b.h}px` : `left:${b.x}px; top:${ZERO}px; height:${b.h}px`;
      const valStyle = up ? `left:${b.x}px; top:${ZERO - b.h - 92}px` : `left:${b.x}px; top:${ZERO + b.h + 16}px`;
      const catStyle = up ? `left:${b.x}px; top:${ZERO + 18}px` : `left:${b.x}px; top:${ZERO - 58}px`;
      return `<div id="chart-bar-${b.id}" class="bar ${b.id === "h1" ? "is-half" : "is-solid"}" style="${barStyle}"></div>
    <div id="chart-val-${b.id}" class="bar-val" style="${valStyle}">${esc(b.lab)}</div>
    <div id="chart-cat-${b.id}" class="bar-cat" style="${catStyle}">${b.cat}</div>`;
    }).join("\n    ")}
    <div id="chart-zero"></div>
    <div id="chart-zero-label">0%</div>`,
    js: `${blurIn("#chart-title", 0.05)}
    ${fadeIn(["#chart-source", "#chart-zero", "#chart-zero-label", "#chart-cat-q1", "#chart-cat-q2", "#chart-cat-h1"], 0.2)}
    tl.fromTo("#chart-bar-q1", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.7, ease: "power3.out" }, ${T.q1});
    ${blurIn("#chart-val-q1", T.q1 + 0.5)}
    tl.fromTo("#chart-bar-q2", { scaleY: 0, transformOrigin: "50% 0%" }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, ${T.q2});
    ${blurIn("#chart-val-q2", T.q2 + 0.45)}
    tl.fromTo("#chart-bar-h1", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, ${T.h1});
    ${blurIn("#chart-val-h1", T.h1 + 0.45)}`,
  });
}

// 4-6 · COUNTERS over footage: arrivals, revenue, hotels.
const counterScene = ({ id, file, alt, creditText, num, numFrom, numTo, fmt, unit, line, small, tStart, tLand, tLine, tSmall, dur, visual, ease, numHtml, numJs, extraHtml = "", extraJs = "", lineHl = [] }) => scene({
  id,
  style: `    .ctr-num { font-family: "Anton", sans-serif; font-size: 210px; line-height: 0.86; color: var(--color-gold, #d9a955); }
    .ctr-unit { font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 76px; line-height: 1; color: var(--color-cream, #f4f1ea); margin-top: 6px; }
    .ctr-line { font-family: "Tinos", "Times New Roman", serif; font-size: 50px; line-height: 1.18; color: var(--color-cream, #f4f1ea); margin-top: 18px; }
    .ctr-small { font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 34px; line-height: 1.2; color: rgba(244, 241, 234, 0.85); margin-top: 18px; }${visual ? "\n" + visual.style : ""}`,
  body: `${visual ? visual.body : shot(id, file, alt, dur)}
    ${credit(id, creditText)}
    <div class="cx-block">
      ${numHtml || `<div id="${id}-num" class="ctr-num">${esc(num)}</div>`}
      ${extraHtml}
      ${unit ? `<div id="${id}-unit" class="ctr-unit">${esc(unit)}</div>` : ""}
      ${line ? `<div id="${id}-line" class="ctr-line">${words(line, `${id}-line`).html}</div>` : ""}
      <div id="${id}-small" class="ctr-small">${esc(small)}</div>
    </div>`,
  js: `${visual ? visual.js : push(id, dur)}
    ${fadeIn(`#${id}-num`, tStart, 0.2)}
    ${numJs || counter(`#${id}-num`, numFrom, numTo, fmt, tStart, tLand, ease)}
    ${extraJs}
    ${unit ? fadeIn(`#${id}-unit`, tStart + 0.1) : ""}
    ${line ? fadeIn(`#${id}-line`, tLine) : ""}
    ${lineHl.map((t, i) => sweep(`#${id}-line-hl${i + 1}`, t)).join("\n    ")}
    ${fadeIn(`#${id}-small`, tSmall)}`,
});
// 4 · ARRIVALS — flights from around the world land in Egypt as the counter stops on 12.7m.
// The origins are illustrative: the brief gives no breakdown by market.
const GLOBE = { cx: 540, cy: 745, r: 395 };
const ortho = d3geo.geoOrthographic().scale(GLOBE.r).translate([GLOBE.cx, GLOBE.cy]).rotate([-30, -28]).clipAngle(90).precision(0.2);
const gpath = d3geo.geoPath(ortho).digits(1);
const DEST = { cairo: [31.24, 30.04], hurghada: [33.81, 27.26], sharm: [34.33, 27.91] };
const ORIGINS = [
  ["newyork", [-74.0, 40.7], "cairo"], ["saopaulo", [-46.6, -23.55], "cairo"], ["tokyo", [139.7, 35.7], "cairo"],
  ["beijing", [116.4, 39.9], "cairo"], ["london", [-0.12, 51.5], "sharm"], ["madrid", [-3.7, 40.42], "cairo"],
  ["johannesburg", [28.05, -26.2], "cairo"], ["moscow", [37.62, 55.75], "sharm"], ["mumbai", [72.88, 19.08], "cairo"],
  ["berlin", [13.4, 52.52], "hurghada"], ["warsaw", [21.0, 52.23], "hurghada"], ["rome", [12.5, 41.9], "cairo"],
  ["dubai", [55.27, 25.2], "cairo"], ["riyadh", [46.72, 24.71], "cairo"],
];
const centre = [30, 28];
const visible = (ll) => d3geo.geoDistance(centre, ll) < Math.PI / 2 - 0.05;
// A flight arc: from where the route first shows on the globe (the city, or the horizon for
// a city on the far side) to Egypt, bowing upward over its chord like a flight-map arc.
const unit = d3geo.geoOrthographic().scale(1).translate([0, 0]).rotate([-30, -28]);
const toG = (ll) => { const [x, y] = unit(ll); return [GLOBE.cx + x * GLOBE.r, GLOBE.cy + y * GLOBE.r]; };
function flightArc(o, dest) {
  const along = d3geo.geoInterpolate(o, dest);
  let t0 = 0;
  while (t0 < 1 && !visible(along(t0))) t0 += 0.005;
  const [sx, sy] = toG(along(t0)), [ex, ey] = toG(dest);
  const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy);
  if (len < 4) return "";
  let nx = -dy / len, ny = dx / len;
  if (Math.abs(ny) > 0.2 ? ny > 0 : nx < 0) { nx = -nx; ny = -ny; }
  const bow = 0.22 * len;
  const cx = (sx + ex) / 2 + nx * bow, cy = (sy + ey) / 2 + ny * bow;
  return `M${r2(sx)},${r2(sy)} Q${r2(cx)},${r2(cy)} ${r2(ex)},${r2(ey)}`;
}
const arcs = ORIGINS.map(([id, o, d]) => ({ id, o, d: flightArc(o, DEST[d]), dot: visible(o) ? ortho(o).map(r2) : null })).filter((a) => a.d);
const globe = {
  style: `    .globe-ocean { fill: #1b2b4a; stroke: rgba(244, 241, 234, 0.22); stroke-width: 1.5; }
    .globe-grat { fill: none; stroke: rgba(244, 241, 234, 0.07); stroke-width: 1; }
    .globe-land { fill: #2b3e62; stroke: rgba(244, 241, 234, 0.22); stroke-width: 0.8; stroke-linejoin: round; }
    .globe-egypt { fill: ${GOLD}; stroke: ${GOLD}; stroke-width: 1; }
    .globe-arc { fill: none; stroke: #f4f1ea; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .globe-origin { fill: #f4f1ea; }
    .globe-dest { fill: #13213a; stroke: #f4f1ea; stroke-width: 2.5; }`,
  body: `    <!-- ARRIVALS · a globe centred on Egypt; flight paths are illustrative, not a market breakdown. -->
    <div id="arrivals-cam" style="position:absolute; inset:0">
      <svg id="arrivals-globe" class="map" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
        <circle class="globe-ocean" cx="${GLOBE.cx}" cy="${GLOBE.cy}" r="${GLOBE.r}" />
        <path class="globe-grat" d="${gpath(d3geo.geoGraticule10())}" />
        <path class="globe-land" d="${gpath(topojson.feature(land110, land110.objects.land))}" />
        <path class="globe-egypt" d="${gpath(countries.find((c) => c.properties.name === "Egypt"))}" />
        <g id="arrivals-arcs">
          ${arcs.map((a) => `<path id="arrivals-arc-${a.id}" class="globe-arc" d="${a.d}" />`).join("\n          ")}
        </g>
        ${arcs.filter((a) => a.dot).map((a) => `<circle id="arrivals-o-${a.id}" class="globe-origin" cx="${a.dot[0]}" cy="${a.dot[1]}" r="5" />`).join("\n        ")}
        ${Object.entries(DEST).map(([k, ll]) => `<circle id="arrivals-d-${k}" class="globe-dest" cx="${r2(ortho(ll)[0])}" cy="${r2(ortho(ll)[1])}" r="6" />`).join("\n        ")}
      </svg>
    </div>
    <div class="map-fade"></div>`,
  js: `tl.fromTo("#arrivals-cam", { scale: 1.0, transformOrigin: "50% 40%" }, { scale: 1.04, duration: ${S.arrivals.dur}, ease: "none" }, 0);
    ${fadeIn(arcs.filter((a) => a.dot).map((a) => `#arrivals-o-${a.id}`), 0.05, 0.25)}
    // Every path draws at the same speed and lands as the counter stops: the long ones leave first.
    { const LAND = ${T.arrLand};
      const paths = [...document.querySelectorAll("#arrivals-arcs path")];
      paths.forEach((p, i) => {
        const L = p.getTotalLength();
        p.style.strokeDasharray = L + " " + L;
        const d = Math.min(LAND - 0.2, 0.9 + L / 800);
        const end = LAND - 0.04 * (paths.length - 1 - i);
        tl.fromTo(p, { strokeDashoffset: L, opacity: 0.95 }, { strokeDashoffset: 0, duration: d, ease: "power1.inOut" }, Math.max(0.2, end - d));
        tl.to(p, { opacity: 0.32, duration: 0.6, ease: "power2.out" }, end + 0.15);
      }); }
    tl.fromTo(${JSON.stringify(Object.keys(DEST).map((k) => `#arrivals-d-${k}`))}, { opacity: 0 }, { opacity: 1, duration: 0.25 }, ${r2(T.arrLand - 0.3)});`,
};
same("arrivals", "12.7m", "tourists", "Jan–Aug 2026, +4.1%.");
same("arrivalsSmall", BRIEF.arrivalsSmall);
files.arrivals = counterScene({
  id: "arrivals", visual: globe, ease: "power1.inOut", creditText: "Map: Natural Earth · Routes illustrative",
  num: "12.7m", numFrom: 0, numTo: 12.7, fmt: "(v) => v.toFixed(1) + 'm'", unit: "tourists", line: "Jan–Aug 2026, +4.1%.", small: BRIEF.arrivalsSmall,
  tStart: 0.25, tLand: T.arrLand, tLine: Math.max(T.arrLine, T.arrLand + 0.2), tSmall: Math.max(T.arrSmall, T.arrLand + 0.4), dur: S.arrivals.dur,
});
// 5 · REVENUE — an odometer rolls to $18.4bn on "billion"; a bar fills as it counts, then its
// last slice lights up: this year's growth (+10.3% on $16.7bn is $1.7bn, 1.7/18.4 of the bar).
// No cash or banknotes, as the brief asks.
const ODO_H = 182; // one digit's line box at 210 px Anton
const GROWTH = 1.7 / 18.4;
function odometer(id, text, t0, tLand) {
  let reels = 0;
  const parts = [...text].map((ch) => {
    if (!/[0-9]/.test(ch)) return `<span class="odo-ch">${esc(ch)}</span>`;
    const n = reels++;
    return { n, d: +ch };
  });
  const nReels = reels;
  const html = `<div id="${id}-num" class="ctr-num odo">${parts.map((p) => {
    if (typeof p === "string") return p;
    const loops = 1 + p.n; // the rightmost reel spins most
    const strip = Array.from({ length: loops * 10 + p.d + 1 }, (_, i) => `<div>${i % 10}</div>`).join("");
    return `<span class="odo-reel"><span class="odo-size">${p.d}</span><span id="${id}-reel-${p.n}" class="odo-strip" data-index="${loops * 10 + p.d}" data-layout-ignore>${strip}</span></span>`;
  }).join("")}</div>`;
  const js = Array.from({ length: nReels }, (_, n) => {
    const end = tLand - 0.12 * (nReels - 1 - n);
    return `tl.fromTo("#${id}-reel-${n}", { y: 0 }, { y: -(+document.querySelector("#${id}-reel-${n}").dataset.index) * ${ODO_H}, duration: ${r2(end - t0)}, ease: "power3.inOut" }, ${r2(t0)});`;
  }).join("\n    ");
  return { html, js };
}
const revOdo = odometer("revenue", "$18.4bn", 0.25, T.revLand);
same("revenue", "$18.4bn", "tourism revenue, Jul 2025–Jun 2026, +10.3%");
same("revenueSmall", BRIEF.revenueSmall);
files.revenue = counterScene({
  id: "revenue", creditText: "Photo: Reuters",
  num: "$18.4bn", unit: "", line: "tourism revenue, Jul 2025–Jun 2026, [[+10.3%]]", small: BRIEF.revenueSmall,
  tStart: 0.25, tLand: T.revLand, tLine: 0.45, tSmall: T.revLand + 0.4, dur: S.revenue.dur,
  numHtml: revOdo.html, numJs: revOdo.js,
  extraHtml: `<div id="revenue-bar" class="rev-bar"><div id="revenue-bar-fill" class="rev-bar-fill"></div><div id="revenue-bar-growth" class="rev-bar-growth"></div></div>`,
  extraJs: `tl.fromTo("#revenue-bar-fill", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: ${r2(T.revLand - 0.35)}, ease: "power1.inOut" }, 0.25);
    ${fadeIn("#revenue-bar", 0.2, 0.2)}
    tl.fromTo("#revenue-bar-growth", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, ${r2(T.revLand + 0.05)});`,
  lineHl: [T.revLand + 0.1],
  visual: {
    style: `    .odo { display: flex; align-items: flex-start; height: ${ODO_H}px; line-height: ${ODO_H}px; }
    .odo-ch { display: inline-block; height: ${ODO_H}px; }
    .odo-reel { position: relative; display: inline-block; height: ${ODO_H}px; clip-path: inset(0 -60px 0 -60px); }
    .odo-size { visibility: hidden; }
    .odo-strip { position: absolute; left: -30px; right: -30px; top: 0; text-align: center; }
    .odo-strip > div { height: ${ODO_H}px; line-height: ${ODO_H}px; }
    #revenue-shot { height: 1368px; object-fit: cover; }
    #revenue-fade { position: absolute; left: 0; right: 0; top: 860px; height: 660px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0%, rgba(19, 33, 58, 0.35) 25%, rgba(19, 33, 58, 0.75) 48%, #13213a 72%, #13213a 100%); }
    .rev-bar { position: relative; height: 18px; margin-top: 24px; margin-bottom: 4px; background: rgba(244, 241, 234, 0.14); }
    .rev-bar-fill { position: absolute; left: 0; top: 0; bottom: 0; width: ${r2((1 - GROWTH) * 100)}%; background: var(--color-gold, #d9a955); }
    .rev-bar-growth { position: absolute; top: 0; bottom: 0; left: ${r2((1 - GROWTH) * 100)}%; width: ${r2(GROWTH * 100)}%; background: #f0cf8c; }`,
    // The Central Bank of Egypt, framed short of the national emblem (sources as text only).
    body: `    <div class="cx-push" id="revenue-push">
      <img id="revenue-shot" class="clip" data-start="0" data-duration="${S.revenue.dur}" src="assets/footage/revenue-central-bank.jpg" alt="The Central Bank of Egypt" />
    </div>
    <div id="revenue-fade"></div>
    ${topShade("revenue")}`,
    js: push("revenue", S.revenue.dur),
  },
});
// 6 · HOTELS — tower cranes go up across Egypt as the counter climbs to 185, coast first
// ("On the coast, the cranes are still up"). The sites are illustrative tourism hubs: the
// brief does not say where the 185 hotels are.
const FE = framing(24.4, 21.7, 37.1, 31.9, { x0: 110, y0: 440, x1: 970, y1: 1150 }); // below the logo and credit
const toScreenE = ([x, y]) => [r2((x - FE.vb[0]) * FE.k), r2((y - FE.vb[1]) * FE.k)];
const CRANES = [
  ["alamein", [28.95, 30.83]], ["hurghada", [33.81, 27.26]], ["sharm", [34.33, 27.91]], ["matruh", [27.24, 31.35]],
  ["hekma", [27.9, 31.2]], ["dahab", [34.51, 28.5]],
  ["marsaalam", [34.9, 25.07]], ["sokhna", [32.35, 29.6]], ["alexandria", [29.92, 31.2]], ["safaga", [33.93, 26.6]],
  ["portsaid", [32.3, 31.26]], ["cairo", [31.24, 30.04]], ["newcapital", [31.75, 30.0]], ["luxor", [32.64, 25.69]],
  ["aswan", [32.9, 24.09]], ["nuweiba", [34.66, 29.03]],
];
const crane = (id, [x, y]) => `<g transform="translate(${x} ${y})">
          <rect id="hotels-mast-${id}" class="crane" x="-2.5" y="-56" width="5" height="56" />
          <g id="hotels-jib-${id}" class="crane"><rect x="-14" y="-60" width="52" height="4" /><rect x="-14" y="-60" width="8" height="9" /><rect x="29" y="-56" width="1.5" height="13" /><rect x="27" y="-44" width="5.5" height="3" /></g>
        </g>`;
const craneMap = {
  style: `    .egypt-site { fill: #2c4066; stroke: ${GOLD}; stroke-width: 2px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .crane { fill: ${GOLD}; }`,
  body: `    <!-- HOTELS · Egypt with cranes; the sites are illustrative, not the 185 projects' locations. -->
    <div id="hotels-cam" style="position:absolute; inset:0">
      <svg id="hotels-map" class="map" viewBox="${FE.str}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <path class="map-land" d="${landD}" />
        <path class="egypt-site" d="${country("Egypt")}" />
        <path class="map-coast" d="${landD}" />
      </svg>
      <svg id="hotels-cranes" class="map" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
        ${CRANES.map(([id, ll]) => crane(id, toScreenE(P(...ll)))).join("\n        ")}
      </svg>
    </div>
    <div class="map-fade"></div>`,
  js: `tl.fromTo("#hotels-cam", { scale: 1.0, transformOrigin: "50% 40%" }, { scale: 1.04, duration: ${S.hotels.dur}, ease: "none" }, 0);
    ${CRANES.map(([id], i) => {
      const t0 = r2(0.3 + i * ((T.hotLand - 0.75) / (CRANES.length - 1)));
      return `tl.fromTo("#hotels-mast-${id}", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.28, ease: "power3.out" }, ${t0});
    tl.fromTo("#hotels-jib-${id}", { scaleX: 0, transformOrigin: "14px 50%" }, { scaleX: 1, duration: 0.25, ease: "power3.out" }, ${r2(t0 + 0.2)});`;
    }).join("\n    ")}`,
};
same("hotels", "185", "hotels under construction.");
same("hotelsSmall", BRIEF.hotelsSmall);
files.hotels = counterScene({
  id: "hotels", visual: craneMap, ease: "power1.inOut", creditText: "Map: Natural Earth · Locations illustrative",
  num: "185", numFrom: 0, numTo: 185, fmt: "(v) => String(Math.round(v))", unit: "hotels under construction.", line: "", small: BRIEF.hotelsSmall,
  tStart: 0.3, tLand: T.hotLand, tLine: 0, tSmall: T.hotLand + 0.35, dur: S.hotels.dur,
});

// 7 · WHAT TO WATCH — the Nile at golden hour.
{
  const kicker = "What to watch:";
  const head = "the full-year 2026 count.";
  const wttc = "WTTC expects Egypt's travel and tourism sector to grow 3% in 2026.";
  same("watch", kicker, head, wttc);
  const w = words(wttc, "watch-wttc");
  const wIn = wordsIn("#watch-wttc", (w.html.match(/class="cx-w/g) || []).length, T.watchWttc);
  files.watch = scene({
    id: "watch",
    style: `    #watch-kicker { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--color-gold, #d9a955); }
    #watch-head { font-size: 74px; line-height: 1; margin-top: 12px; color: var(--color-cream, #f4f1ea); }
    #watch-wttc { font-size: 46px; line-height: 1.2; margin-top: 22px; color: var(--color-cream, #f4f1ea); }`,
    body: `${shot("watch", "watch-gem-ramses.jpg", "Ramses II in the Grand Egyptian Museum", S.watch.dur)}
    ${topShade("watch")}
    ${credit("watch", "Photo: Al Ahram")}
    <div class="cx-block">
      <div id="watch-kicker">${esc(kicker)}</div>
      <div id="watch-head" class="cx-anton">${esc(head)}</div>
      <p id="watch-wttc" class="cx-serif">${w.html}</p>
    </div>`,
    js: `${push("watch", S.watch.dur, 1.04)}
    ${fadeIn("#watch-kicker", T.watchLine)}
    ${blurIn("#watch-head", T.watchLine + 0.25)}
    ${wIn.js}`,
  });
}

// 8 · END CARD — the Seal, sign-off, sources, date line.
{
  same("sources", BRIEF.sources);
  same("dateLine", BRIEF.dateLine);
  files.endcard = scene({
    id: "endcard",
    style: `    #end-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #end-stack { position: absolute; left: 72px; right: 72px; top: 600px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #end-logo { width: 520px; height: auto; }
    #end-slogan { margin-top: 44px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #end-rule { width: 88px; height: 3px; margin: 52px 0 48px; background: var(--color-brass, #b8873b); }
    #end-cta { font-size: 40px; line-height: 1.3; }
    #end-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #end-small { position: absolute; left: 96px; right: 96px; bottom: 340px; text-align: center; color: var(--color-grey, #6f6f6f); font-size: 30px; line-height: 1.4; }
    #end-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `    <div id="end-ground"></div>
    <div id="end-stack" class="cx-serif">
      <img id="end-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="end-slogan">Ceteris · All else is never equal</p>
      <div id="end-rule"></div>
      <p id="end-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <div id="end-small" class="cx-serif">
      <p id="end-sources">${esc(BRIEF.sources)}</p>
      <p id="end-date">${esc(BRIEF.dateLine)}</p>
      <p id="end-credits">Photos: Reuters, Al Ahram · Map: Natural Earth</p>
    </div>`,
    js: `tl.fromTo("#end-ground", { backgroundColor: "#13213A" }, { backgroundColor: "#F4F1EA", duration: 0.4, ease: "power2.inOut" }, 0);
    ${blurIn("#end-logo", 0.25)}
    ${fadeIn("#end-slogan", 0.35)}
    tl.fromTo("#end-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, 0.45);
    ${fadeIn(["#end-cta", "#end-small"], 0.3)}`,
  });
}

// CHROME — EXPLAINER tag and the Seal over every beat until the end card.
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
const VOICE = [[1, S.hook.start + V.hook], [2, S.map.start + V.map], [3, S.chart.start + V.chart], [4, S.arrivals.start + V.arrivals], [5, S.revenue.start + V.revenue], [6, S.hotels.start + V.hotels], [7, S.watch.start + V.watch]];
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track = 1) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "The region's tourists fell away. Egypt's still grew." -->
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
    <title>The region's tourists fell away. Egypt's still grew.</title>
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
${SCENES.map((s) => `      ${s.id.padEnd(9)} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${SCENES.map((s) => host(s.id, s.start, s.dur)).join("\n")}
${host("chrome", 0, CHROME_END, 2)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${r2(t0)}" data-duration="${vo(n).dur}" data-track-index="3" data-volume="1"></audio>`).join("\n")}
${MUSIC ? `      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="1"></audio>` : "      <!-- no music yet: tools/make-music-bed.py writes assets/audio/music-bed.wav -->"}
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
console.log("map anchors (px):", TAGS.map(([id, , , , ll]) => `${id} ${toScreen(P(...ll)).join(",")}`).join(" · "), "· egypt label", EGYPT_LABEL_AT.join(","));
