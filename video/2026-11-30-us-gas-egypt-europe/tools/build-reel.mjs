// build-reel.mjs: writes every composition of this reel (index.html + compositions/*.html).
//
// Why a generator: the map scenes share one projected base map (Natural Earth coastline),
// routes and framings, and every on-screen line is checked here against the brief's script
// so no word, number or date can drift.
//
// Run (needs d3-geo, d3-shape, topojson-client, world-atlas; install them in a scratch
// folder, never in the website):
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm i d3-geo d3-shape topojson-client world-atlas
//   NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs       (from this reel's folder)
//
// Re-running overwrites the compositions: make copy and timing changes HERE, then re-run.

import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const req = createRequire(join(process.env.NODE_PATH_MAPGEN || process.cwd(), "noop.js"));
const d3geo = req("d3-geo");
const d3shape = req("d3-shape");
const topojson = req("topojson-client");
const landTopo = req("world-atlas/land-50m.json");

// ───────────────────────────── the script (fixed text) ─────────────────────────────
// Markup: [[...]] gold marker band (2-4 key words) · {{...}} gold text. Nothing else.
const BRIEF = {
  hook: "Some US gas tankers just turned away from Egypt.",
  why: "Here's why.",
  hormuz1: "Since February, LNG shipping through Hormuz has been disrupted.",
  hormuz2: "Qatar is exporting about half its pre-war volume.",
  routes1: "Egypt and Europe turned to the same supplier: the US.",
  routes2: "July: 21 US cargoes to Egypt, a record.",
  routes3: "2026: ~60% of EU LNG imports came from the US.",
  price1: "Gas sold for about $28/MMBtu in Europe and Asia in October.",
  price2: "Some US cargoes have since been rerouted from Egypt to Europe.",
  egypt: "Egypt has lined up about 80 US cargoes, worth ~$4bn, for 2026–27.",
  watch: "What to watch: 1 Jan 2027, the EU's ban on Russian LNG under long-term contracts begins.",
  slogan: "Ceteris · All else is never equal.",
  sources: "Sources: Bloomberg, Reuters/LSEG, S&P Global, IEEFA, Business Today Egypt · Nov 2026",
};
const plain = (m) => m.replace(/\[\[|\]\]|\{\{|\}\}/g, "");
function same(key, ...parts) {
  const got = parts.map(plain).join(" ").replace(/\s+/g, " ").trim();
  if (got !== BRIEF[key]) throw new Error(`Text drift in ${key}:\n  brief: ${BRIEF[key]}\n  reel:  ${got}`);
}

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
// assets/audio/vo.json comes from tools/process-vo.py: each line's clip length and the time
// of every word inside it. Beats start on the word that says them; on-screen lines still get
// their reading time, because they carry more than the voice says.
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
const V = {}; // where each voice line starts, in its scene's own time
V.hook = 0.05;
V.why = 0.08;
V.gulf = r2(V.why + vo(2).dur + 0.1);
V.routes = 0.15;
V.bars = 0.25;
V.reroute = 1.2;
V.egypt = 0.15;
V.watch = 0.1;
const G = {
  s1: r2(V.gulf + at(3, "Since") - 0.05),
  s2: r2(V.gulf + at(3, "and") - 0.05),
  land: r2(V.gulf + 1.0),
  hormuz: r2(V.gulf + at(3, "Hormuz") - 0.1),
  qatar: r2(V.gulf + at(3, "Qatar")),
  hl1: r2(V.gulf + at(3, "disrupted")),
  hl2: r2(V.gulf + at(3, "about")),
};
const R = { l2: 3.3, big: 5.8, hl1: r2(V.routes + at(4, "same")) };
const X = {
  s2: r2(V.reroute + at(6, "and") - 0.05),
  turn: r2(V.reroute + at(6, "rerouted") - 0.15),
  hl2: r2(V.reroute + at(6, "rerouted")),
};
const E = { hl1: r2(V.egypt + at(7, "80")), hl2: r2(V.egypt + at(7, "4")) };
const WT = {
  kicker: r2(V.watch + at(8, "What")),
  line: r2(V.watch + at(8, "Next") - 0.1),
  flip: r2(V.watch + at(8, "January") - 0.1),
  hl: r2(V.watch + at(8, "Russian")),
};
const SCENES = [
  { id: "hook", dur: r2(V.hook + vo(1).dur + 0.05) },
  { id: "gulf", dur: r2(Math.max(V.gulf + vo(3).dur + 0.25, G.s2 + 3.0)) },
  { id: "routes", dur: 8.5 },
  { id: "bars", dur: r2(Math.max(3.8, V.bars + vo(5).dur + 0.5)) },
  { id: "reroute", dur: r2(Math.max(V.reroute + vo(6).dur + 0.4, X.s2 + 3.3, X.turn + 2.7)) },
  { id: "egypt", dur: r2(Math.max(4.4, V.egypt + vo(7).dur + 0.35)) },
  { id: "watch", dur: r2(Math.max(V.watch + vo(8).dur + 0.35, WT.line + 4.4)) },
  { id: "endcard", dur: 3.0 },
];
let t = 0;
for (const s of SCENES) { s.start = +t.toFixed(2); t += s.dur; }
const TOTAL = +t.toFixed(2);
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const CHROME_END = S.endcard.start;

// ───────────────────────────── map ─────────────────────────────
const W = 3000;
const projection = d3geo.geoMercator().fitWidth(W, {
  type: "MultiPoint",
  coordinates: [[-100, 5], [64, 64]],
});
const P = (lon, lat) => projection([lon, lat]).map((v) => +v.toFixed(1));

// Framings: a lon/lat box fitted into the frame's map area (x 72-1008, y 300-1180).
const FRAME = { x0: 72, y0: 300, x1: 1008, y1: 1180 };
function framing(lon0, lat0, lon1, lat1) {
  const [x0, y1] = projection([lon0, lat0]);
  const [x1, y0] = projection([lon1, lat1]);
  const k = Math.min((FRAME.x1 - FRAME.x0) / (x1 - x0), (FRAME.y1 - FRAME.y0) / (y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const rcx = (FRAME.x0 + FRAME.x1) / 2, rcy = (FRAME.y0 + FRAME.y1) / 2;
  const vb = [cx - rcx / k, cy - rcy / k, 1080 / k, 1920 / k].map((v) => +v.toFixed(2));
  return { k, vb, str: vb.join(" ") };
}
const F = {
  wideDim: framing(-104, 10, 68, 62),
  wide: framing(-98, 17, 36, 58),
  gulf: framing(46.5, 21.8, 59.5, 30.8),
  atlantic: framing(-62, 22, 36, 56),
};
// Push-ins: the same box, 4% tighter.
function tighter(f, by = 0.04) {
  const [x, y, w, h] = f.vb;
  const nw = w * (1 - by), nh = h * (1 - by);
  // keep the map-area centre (y 740 of 1920) fixed
  const fx = 540 / 1080, fy = 740 / 1920;
  return { k: f.k / (1 - by), str: [x + (w - nw) * fx, y + (h - nh) * fy, nw, nh].map((v) => +v.toFixed(2)).join(" ") };
}

// Land, clipped to everything any framing can show (+ margin), coastline only: no borders.
const vis = Object.values(F).map((f) => f.vb);
const cx0 = Math.min(...vis.map((v) => v[0])) - 200, cy0 = Math.min(...vis.map((v) => v[1])) - 200;
const cx1 = Math.max(...vis.map((v) => v[0] + v[2])) + 200, cy1 = Math.max(...vis.map((v) => v[1] + v[3])) + 200;
const landProj = d3geo.geoMercator().scale(projection.scale()).translate(projection.translate()).clipExtent([[cx0, cy0], [cx1, cy1]]);
const land = topojson.feature(landTopo, landTopo.objects.land);
const landD = d3geo.geoPath(landProj).digits(1)(land);

// Places (place names only, no flags).
const PL = {
  gulfCoast: P(-93.7, 29.6),
  egypt: P(31.75, 31.55),
  europe: P(4.05, 51.95),
  qatar: P(51.55, 25.9),
  hormuz: P(56.45, 26.45),
};
const line = d3shape.line().curve(d3shape.curveCatmullRom.alpha(0.5)).digits(1);
const route = (pts) => line(pts.map(([lo, la]) => P(lo, la)));
const START = [[-93.7, 29.6], [-90.5, 26.6], [-85.5, 24.4], [-81.2, 23.95], [-79.7, 25.4], [-78.6, 28.2], [-72, 31.6]];
const ROUTE_EGYPT = route([...START, [-55, 34.6], [-35, 36.1], [-18, 36.4], [-8, 35.95], [-5.6, 35.95], [-1, 36.6], [5, 37.7], [8.5, 37.9], [11.7, 37.25], [15, 35.6], [22, 34.0], [28, 32.4], [31.75, 31.55]]);
const ROUTE_EUROPE = route([...START, [-55, 37.6], [-35, 42.6], [-18, 46.6], [-8, 48.6], [-4.6, 49.5], [-1.5, 50.1], [1.3, 50.85], [3.0, 51.6], [4.05, 51.95]]);
// The rerouted tanker: heading for Egypt, then bending north to Europe.
const TANKER_SAIL = route([[-58, 34.4], [-45, 35.3], [-32, 36.3], [-22, 37.0]]);
const TANKER_TURN = route([[-22, 37.0], [-15.5, 39.6], [-11, 44.4], [-7, 48.3], [-4.6, 49.5], [-1.5, 50.1], [1.3, 50.85], [3.0, 51.6], [4.05, 51.95]]);
const EGYPT_LEG = route([[-22, 37.0], [-12, 36.3], [-5.6, 35.95], [-1, 36.6], [5, 37.7], [8.5, 37.9], [11.7, 37.25], [15, 35.6], [22, 34.0], [28, 32.4], [31.75, 31.55]]);

// ───────────────────────────── shared HTML helpers ─────────────────────────────
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Turn markup into word spans; highlights become .cx-hl with a fill copy for the sweep.
function words(markup, hlPrefix) {
  const out = [];
  let n = 0;
  const re = /\[\[(.+?)\]\]|\{\{(.+?)\}\}|(\S+)/g;
  let m;
  while ((m = re.exec(markup))) {
    if (m[1]) {
      n += 1;
      const id = `${hlPrefix}-hl${n}`;
      out.push(`<span class="cx-w cx-hl" id="${id}"><span>${esc(m[1])}</span><span class="cx-hl-fill" aria-hidden="true" data-layout-allow-occlusion>${esc(m[1])}</span></span>`);
    } else if (m[2]) {
      out.push(...m[2].split(" ").map((w) => `<span class="cx-w cx-gold">${esc(w)}</span>`));
    } else {
      out.push(`<span class="cx-w">${esc(m[3])}</span>`);
    }
  }
  return { html: out.join(" "), highlights: n };
}
// A timed line of serif copy, bottom-anchored. Returns markup + its GSAP script.
function textLine({ id, markup, start, dur, size = 58, last = false, cls = "", hlAt = [] }) {
  const { html, highlights } = words(markup, id);
  const nWords = (html.match(/class="cx-w/g) || []).length;
  const tIn = start + 0.12;
  const done = tIn + nWords * 0.06 + 0.14;
  const js = [
    `tl.fromTo("#${id} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.06 }, ${tIn.toFixed(2)});`,
  ];
  for (let i = 1; i <= highlights; i++) {
    const when = hlAt[i - 1] != null ? Math.max(hlAt[i - 1], done + 0.1) : done + 0.15 + (i - 1) * 0.3;
    js.push(`tl.fromTo("#${id}-hl${i} .cx-hl-fill", { clipPath: "inset(6% 100% 2% 0%)" }, { clipPath: "inset(6% 0% 2% 0%)", duration: 0.4, ease: "power2.inOut" }, ${when.toFixed(2)});`);
  }
  if (!last) js.push(`tl.to("#${id} .cx-w", { opacity: 0, filter: "blur(6px)", duration: 0.14, ease: "power2.in" }, ${(start + dur - 0.16).toFixed(2)});`);
  return {
    html: `<p id="${id}" class="cx-serif cx-line ${cls} clip" data-start="${start}" data-duration="${dur}" style="font-size:${size}px">${html}</p>`,
    js: js.join("\n    "),
  };
}
const HEAD = (id) => `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <link rel="stylesheet" href="assets/reel.css" />`;
const credit = (id, text) => `<div id="${id}-credit" class="cx-credit">${esc(text)}</div>`;
function scene({ id, style = "", body, js }) {
  return `${HEAD(id)}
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

// Map SVG pieces. Every size is given in screen px at a framing's zoom k, so a piece
// looks the same on both sides of a cut even when the next scene starts zoomed.
const u = (px, k) => +(px / k).toFixed(3);
const M = {
  hatch: (p, k) => `<defs>
        <pattern id="${p}-hatch" patternUnits="userSpaceOnUse" width="${u(11, k)}" height="${u(11, k)}" patternTransform="rotate(45)">
          <rect width="${u(11, k)}" height="${u(11, k)}" fill="rgba(138,143,152,0.2)" />
          <line x1="0" y1="0" x2="0" y2="${u(11, k)}" stroke="#8A8F98" stroke-width="${u(3, k)}" />
        </pattern>
      </defs>`,
  land: () => `<path class="map-land" d="${landD}" />`,
  hormuz: (p, k, rPx = 40) => `<g id="${p}-hormuz"><circle cx="${PL.hormuz[0]}" cy="${PL.hormuz[1]}" r="${u(rPx, k)}" fill="url(#${p}-hatch)" stroke="#8A8F98" stroke-width="${u(2, k)}" /></g>`,
  label: (p, key, text, [x, y], [dx, dy, anchor = "start"], k, italic = false) =>
    `<text id="${p}-lab-${key}" class="map-label${italic ? " is-italic" : ""}" x="${+(x + u(dx, k)).toFixed(2)}" y="${+(y + u(dy, k)).toFixed(2)}" text-anchor="${anchor}" font-size="${u(30, k)}" stroke-width="${u(8, k)}">${esc(italic ? text : text.toUpperCase())}</text>`,
  dot: (p, key, [x, y], k, cls = "map-dot", rPx = 9) => `<circle id="${p}-dot-${key}" class="${cls}" cx="${x}" cy="${y}" r="${u(rPx, k)}" />`,
  route: (p, key, d, k, wPx = 6, cls = "map-route") => `<path id="${p}-${key}" class="${cls}" d="${d}" stroke-width="${u(wPx, k)}" />`,
  tanker: (p, k) => `<g id="${p}-tanker"><g class="map-tanker" transform="scale(${u(1, k)})"><path d="M -26 -9 L 18 -9 L 30 0 L 18 9 L -26 9 Z" stroke-width="2" /></g></g>`,
};
const mapSvg = (p, viewBox, parts) => `<svg id="${p}-map" class="map" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      ${parts.join("\n      ")}
    </svg>`;

// ───────────────────────────── scenes ─────────────────────────────
const files = {};

// 1 · HOOK — tanker at sea, slow push-in; headline on screen from frame 0.
{
  const hook = "Some US gas tankers just {{turned away from Egypt.}}";
  same("hook", hook);
  const head = hook.replace(/ \{\{(.+?)\}\}/, '<br /><span class="cx-gold">$1</span>');
  files["hook"] = scene({
    id: "hook",
    style: `    #hook-headline { font-size: 88px; line-height: 0.98; letter-spacing: 0.004em; }
    #hook-push { overflow: visible; } /* the pan moves this wrapper; the scene root still clips */
    #hook-shot { width: 1300px; left: -110px; }`,
    body: `    <!-- SHOT 1 · LNG tanker at sea (aerial or bow level). Swap for your clip: <video ... muted playsinline>. -->
    <div class="cx-push" id="hook-push">
      <img id="hook-shot" class="clip" data-start="0" data-duration="${S.hook.dur}" src="assets/footage/hook-lng-tanker.jpg" alt="LNG tanker at sea" />
    </div>
    <div class="cx-fade-bottom"></div>
    ${credit("hook", "Photo: Reuters")}
    <div class="cx-block">
      <h1 id="hook-headline" class="cx-anton">${head}</h1>
    </div>`,
    js: `// Frame 0 is the cover: the headline is already there. Only the picture moves.
    tl.fromTo("#hook-push", { scale: 1.0, x: 36 }, { scale: 1.06, x: -36, duration: ${S.hook.dur}, ease: "none" }, 0);`,
  });
}

// 2-3 · HERE'S WHY → the Gulf. Hard cut to a dark map, then fly in to Hormuz.
{
  same("why", "Here's why.");
  const l1 = textLine({ id: "gulf-l1", markup: "Since February, LNG shipping through Hormuz has been [[disrupted.]]", start: G.s1, dur: r2(G.s2 - G.s1), hlAt: [G.hl1] });
  const l2 = textLine({ id: "gulf-l2", markup: "Qatar is exporting [[about half]] its pre-war volume.", start: G.s2, dur: r2(S.gulf.dur - G.s2), last: true, hlAt: [G.hl2] });
  same("hormuz1", "Since February, LNG shipping through Hormuz has been [[disrupted.]]");
  same("hormuz2", "Qatar is exporting [[about half]] its pre-war volume.");
  const rest = tighter(F.gulf);
  files["gulf"] = scene({
    id: "gulf",
    style: `    #gulf-why span { display: inline-block; }
    #gulf-why { position: absolute; left: 72px; right: 72px; top: 820px; text-align: center; font-size: 170px; line-height: 1; color: var(--color-cream, #f4f1ea); }`,
    body: `    <!-- SHOTS 2-3 · dark map: "Here's why." then the Gulf, Strait of Hormuz hatched from 5 s. -->
    ${mapSvg("gulf", F.wideDim.str, [
      M.hatch("gulf", F.gulf.k),
      M.land(),
      M.hormuz("gulf", F.gulf.k, 40),
      M.label("gulf", "hormuz", "Strait of Hormuz", PL.hormuz, [0, 84, "middle"], F.gulf.k, true),
      M.dot("gulf", "qatar", PL.qatar, F.gulf.k, "map-dot is-cream"),
      M.label("gulf", "qatar", "Qatar", PL.qatar, [-24, 10, "end"], F.gulf.k),
    ])}
    <div class="map-fade"></div>
    ${credit("gulf", "Map: Natural Earth")}
    <h2 id="gulf-why" class="cx-anton clip" data-start="0" data-duration="${V.gulf}"><span id="gulf-why-text">Here’s why.</span></h2>
    <div class="cx-block">
      ${l1.html}
      ${l2.html}
    </div>`,
    js: `// Hard cut: the map is dim and wide, the line is already there.
    tl.fromTo("#gulf-map", { opacity: 0.4 }, { opacity: 1, duration: 0.6, ease: "power2.out" }, ${r2(V.gulf - 0.45)});
    tl.to("#gulf-why-text", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, ${r2(V.gulf - 0.22)});
    // Fly in to the Gulf, then a slow push while the camera holds.
    tl.fromTo("#gulf-map", { attr: { viewBox: "${F.wideDim.str}" } }, { attr: { viewBox: "${F.gulf.str}" }, duration: 1.4, ease: "power2.inOut" }, ${r2(G.land - 1.4)});
    tl.to("#gulf-map", { attr: { viewBox: "${rest.str}" }, duration: ${r2(S.gulf.dur - G.land)}, ease: "none" }, ${G.land});
    // Hormuz greys out as the voice says "Hormuz", then its label; Qatar on "Qatar".
    tl.fromTo("#gulf-hormuz", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, ${Math.max(G.hormuz, G.land + 0.05).toFixed(2)});
    tl.fromTo("#gulf-lab-hormuz", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, ${(Math.max(G.hormuz, G.land + 0.05) + 0.25).toFixed(2)});
    tl.fromTo(["#gulf-dot-qatar", "#gulf-lab-qatar"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, ${G.qatar});
    ${l1.js}
    ${l2.js}`,
  });
}

// 4 · ROUTES — pull back from the Gulf; two gold lines from the US Gulf Coast.
{
  const m1 = "Egypt and Europe turned to [[the same supplier:]] the US.";
  const m2 = "July: [[21 US cargoes]] to Egypt, a record.";
  same("routes1", m1);
  same("routes2", m2);
  same("routes3", "2026: ~60% of EU LNG imports came from the US.");
  const l1 = textLine({ id: "routes-l1", markup: m1, start: 0.15, dur: r2(R.l2 - 0.15), hlAt: [R.hl1] });
  const l2 = textLine({ id: "routes-l2", markup: m2, start: R.l2, dur: r2(R.big - R.l2) });
  const rest = tighter(F.wide, 0.03);
  files["routes"] = scene({
    id: "routes",
    style: `    #routes-big { position: absolute; left: 0; right: 0; bottom: 0; }
    #routes-big-row { display: flex; align-items: flex-end; gap: 22px; margin-bottom: 14px; }
    #routes-year { font-size: 64px; line-height: 1; padding-bottom: 14px; }
    #routes-pct { font-size: 210px; line-height: 0.84; color: var(--color-gold, #d9a955); }
    #routes-rest { font-size: 56px; line-height: 1.18; }`,
    body: `    <!-- SHOT 4 · routes from the US Gulf Coast to Egypt and to northwest Europe, one colour. -->
    ${mapSvg("routes", F.gulf.str, [
      M.hatch("routes", F.gulf.k),
      M.land(),
      M.hormuz("routes", F.gulf.k, 40),
      // the Gulf scene's labels, carried over the cut, leave as the camera pulls back
      M.label("routes", "hormuz-near", "Strait of Hormuz", PL.hormuz, [0, 84, "middle"], F.gulf.k, true),
      M.dot("routes", "qatar", PL.qatar, F.gulf.k, "map-dot is-cream"),
      M.label("routes", "qatar", "Qatar", PL.qatar, [-24, 10, "end"], F.gulf.k),
      M.route("routes", "route-egypt", ROUTE_EGYPT, F.wide.k, 6),
      M.route("routes", "route-europe", ROUTE_EUROPE, F.wide.k, 6),
      M.dot("routes", "gulfcoast", PL.gulfCoast, F.wide.k),
      M.dot("routes", "egypt", PL.egypt, F.wide.k),
      M.dot("routes", "europe", PL.europe, F.wide.k),
      M.label("routes", "gulfcoast", "US Gulf Coast", PL.gulfCoast, [-16, -100, "start"], F.wide.k),
      M.label("routes", "egypt", "Egypt", PL.egypt, [14, 44, "end"], F.wide.k),
      M.label("routes", "europe", "Europe", PL.europe, [0, -26, "middle"], F.wide.k),
    ])}
    <div class="map-fade"></div>
    ${credit("routes", "Map: Natural Earth")}
    <div class="cx-block">
      ${l1.html}
      ${l2.html}
      <div id="routes-big" class="clip" data-start="${R.big}" data-duration="${r2(S.routes.dur - R.big)}">
        <div id="routes-big-row"><span id="routes-year" class="cx-anton">2026:</span><span id="routes-pct" class="cx-anton">~60%</span></div>
        <p id="routes-rest" class="cx-serif">of EU LNG imports came from the US.</p>
      </div>
    </div>`,
    js: `// Pull back from the Gulf to the whole supply line.
    tl.fromTo("#routes-map", { attr: { viewBox: "${F.gulf.str}" } }, { attr: { viewBox: "${F.wide.str}" }, duration: 1.3, ease: "power2.inOut" }, 0);
    tl.to("#routes-map", { attr: { viewBox: "${rest.str}" }, duration: ${(S.routes.dur - 1.3).toFixed(2)}, ease: "none" }, 1.3);
    // Routes draw on together, then their ends and names.
    const routes = ["#routes-route-egypt", "#routes-route-europe"].map((s) => document.querySelector(s));
    routes.forEach((r) => { const L = r.getTotalLength(); r.style.strokeDasharray = L + " " + L; r.dataset.len = L; });
    routes.forEach((r) => tl.fromTo(r, { strokeDashoffset: +r.dataset.len }, { strokeDashoffset: 0, duration: 1.7, ease: "power2.inOut" }, 1.0));
    tl.fromTo("#routes-dot-gulfcoast", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.95);
    tl.fromTo(["#routes-dot-egypt", "#routes-dot-europe"], { opacity: 0 }, { opacity: 1, duration: 0.25 }, 2.6);
    tl.fromTo("#routes-lab-gulfcoast", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.25);
    tl.fromTo(["#routes-lab-egypt", "#routes-lab-europe"], { opacity: 0 }, { opacity: 1, duration: 0.3 }, 2.7);
    tl.to(["#routes-lab-hormuz-near", "#routes-lab-qatar", "#routes-dot-qatar"], { opacity: 0, duration: 0.3, ease: "power2.in" }, 0.1);

    ${l1.js}
    ${l2.js}
    // The one big number of the reel.
    tl.fromTo("#routes-year", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power2.out" }, ${r2(R.big + 0.1)});
    tl.fromTo("#routes-pct", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, ${r2(R.big + 0.22)});
    tl.fromTo("#routes-rest", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, ${r2(R.big + 0.5)});`,
  });
}

// 5 · BARS — US LNG in October: Europe 6.89 Mt · Egypt 0.68 Mt.
{
  const EU = 6.89, EG = 0.68;
  const maxH = 700, base = 1360;
  const hEU = Math.round(maxH), hEG = Math.round((EG / EU) * maxH);
  files["bars"] = scene({
    id: "bars",
    style: `    #bars-title { position: absolute; left: 72px; right: 72px; top: 372px; font-size: 92px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #bars-title .cx-gold { color: var(--color-gold, #d9a955); }
    .bar { position: absolute; bottom: ${1920 - base}px; width: 300px; }
    #bars-eu { left: 150px; height: ${hEU}px; background: var(--color-gold, #d9a955); }
    #bars-eg { left: 630px; height: ${hEG}px; background: var(--color-cream, #f4f1ea); }
    .bar-value { position: absolute; width: 300px; text-align: center; font-family: "Anton", sans-serif; font-size: 92px; line-height: 1; }
    #bars-eu-val { left: 150px; bottom: ${1920 - base + hEU + 22}px; color: var(--color-gold, #d9a955); }
    #bars-eg-val { left: 630px; bottom: ${1920 - base + hEG + 22}px; color: var(--color-cream, #f4f1ea); }
    .bar-name { position: absolute; top: ${base + 26}px; width: 300px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 40px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-cream, #f4f1ea); }
    #bars-eu-name { left: 150px; }
    #bars-eg-name { left: 630px; }
    #bars-base { position: absolute; left: 72px; right: 72px; top: ${base}px; height: 2px; background: rgba(244, 241, 234, 0.35); }`,
    body: `    <!-- SHOT 5 · two bars, side by side, to scale from zero. Data: Reuters/LSEG. -->
    ${credit("bars", "Data: Reuters/LSEG")}
    <h2 id="bars-title" class="cx-anton">US LNG in <span class="cx-gold">October</span></h2>
    <div id="bars-eu" class="bar"></div>
    <div id="bars-eg" class="bar"></div>
    <div id="bars-base"></div>
    <div id="bars-eu-val" class="bar-value">6.89 Mt</div>
    <div id="bars-eg-val" class="bar-value">0.68 Mt</div>
    <div id="bars-eu-name" class="bar-name">Europe</div>
    <div id="bars-eg-name" class="bar-name">Egypt</div>`,
    js: `tl.fromTo("#bars-title", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, 0.1);
    tl.fromTo(["#bars-base", "#bars-eu-name", "#bars-eg-name"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.25);
    tl.fromTo("#bars-eu", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 1.0, ease: "power3.out" }, 0.45);
    tl.fromTo("#bars-eg", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, 0.75);
    tl.fromTo("#bars-eu-val", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.18, ease: "power3.out" }, 1.35);
    tl.fromTo("#bars-eg-val", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.18, ease: "power3.out" }, 1.5);`,
  });
}

// 6 · REROUTE — a tanker heading for Egypt bends north to Europe.
{
  const m1 = "Gas sold for [[about $28/MMBtu]] in Europe and Asia in October.";
  const m2 = "Some US cargoes have since been [[rerouted]] from Egypt to Europe.";
  same("price1", m1);
  same("price2", m2);
  const l1 = textLine({ id: "reroute-l1", markup: m1, start: 0.15, dur: r2(X.s2 - 0.15), size: 56 });
  const l2 = textLine({ id: "reroute-l2", markup: m2, start: X.s2, dur: r2(S.reroute.dur - X.s2), size: 56, last: true, hlAt: [X.hl2] });
  const rest = tighter(F.atlantic, 0.03);
  files["reroute"] = scene({
    id: "reroute",
    style: ``,
    body: `    <!-- SHOT 6 · map: one tanker marker heading for Egypt turns north towards Europe. -->
    ${mapSvg("reroute", F.atlantic.str, [
      M.land(),
      M.route("reroute", "egypt-leg", EGYPT_LEG, F.atlantic.k, 4, "map-route is-dashed").replace("/>", `stroke-dasharray="${u(10, F.atlantic.k)} ${u(12, F.atlantic.k)}" />`),
      M.route("reroute", "sail", TANKER_SAIL, F.atlantic.k, 7),
      M.route("reroute", "turn", TANKER_TURN, F.atlantic.k, 7),
      M.dot("reroute", "egypt", PL.egypt, F.atlantic.k),
      M.dot("reroute", "europe", PL.europe, F.atlantic.k),
      M.label("reroute", "egypt", "Egypt", PL.egypt, [14, 44, "end"], F.atlantic.k),
      M.label("reroute", "europe", "Europe", PL.europe, [-20, -22, "end"], F.atlantic.k),
      M.tanker("reroute", F.atlantic.k),
    ])}
    <div class="map-fade"></div>
    ${credit("reroute", "Map: Natural Earth")}
    <div class="cx-block">
      ${l1.html}
      ${l2.html}
    </div>`,
    js: `tl.to("#reroute-map", { attr: { viewBox: "${rest.str}" }, duration: ${S.reroute.dur}, ease: "none" }, 0);
    tl.fromTo(["#reroute-dot-egypt", "#reroute-dot-europe", "#reroute-lab-egypt", "#reroute-lab-europe"], { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.1);
    // The tanker's track: sampled once, then placed from timeline progress only (seek-safe).
    const sail = document.querySelector("#reroute-sail"), turn = document.querySelector("#reroute-turn"), leg = document.querySelector("#reroute-egypt-leg");
    const tanker = document.querySelector("#reroute-tanker");
    const sample = (path, n) => { const L = path.getTotalLength(); return Array.from({ length: n + 1 }, (_, i) => { const a = path.getPointAtLength((L * i) / n), b = path.getPointAtLength(Math.min(L, (L * i) / n + 1)), c = path.getPointAtLength(Math.max(0, (L * i) / n - 1)); return [a.x, a.y, (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI]; }); };
    const track = [...sample(sail, 120), ...sample(turn, 240).slice(1)];
    const place = (p) => { const f = Math.min(track.length - 1, Math.max(0, p * (track.length - 1))); const i = Math.floor(f), j = Math.min(track.length - 1, i + 1), u = f - i; const [x0, y0, a0] = track[i], [x1, y1, a1] = track[j]; let da = a1 - a0; if (da > 180) da -= 360; if (da < -180) da += 360; tanker.setAttribute("transform", "translate(" + (x0 + (x1 - x0) * u) + " " + (y0 + (y1 - y0) * u) + ") rotate(" + (a0 + da * u) + ")"); };
    [sail, turn].forEach((r) => { const L = r.getTotalLength(); r.style.strokeDasharray = L + " " + L; r.dataset.len = L; });
    const share = 121 / track.length; // the eastbound leg's share of the whole track
    const ship = { p: 0 };
    place(0);
    tl.fromTo(["#reroute-tanker", "#reroute-egypt-leg"], { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.2);
    tl.fromTo(ship, { p: 0 }, { p: share, duration: ${r2(X.turn - 0.35)}, ease: "none", onUpdate: () => place(ship.p) }, 0.3);
    tl.fromTo(sail, { strokeDashoffset: +sail.dataset.len }, { strokeDashoffset: 0, duration: ${r2(X.turn - 0.35)}, ease: "none" }, 0.3);
    // The turn starts on the voice's "rerouted".
    tl.fromTo(ship, { p: share }, { p: 1, duration: 2.6, ease: "power1.inOut", immediateRender: false, onUpdate: () => place(ship.p) }, ${X.turn});
    tl.fromTo(turn, { strokeDashoffset: +turn.dataset.len }, { strokeDashoffset: 0, duration: 2.6, ease: "power1.inOut" }, ${X.turn});
    tl.to(leg, { opacity: 0.35, duration: 0.6, ease: "power2.out" }, ${r2(X.turn + 0.15)});
    ${l1.js}
    ${l2.js}`,
  });
}

// 7 · EGYPT — import terminal or power lines; the ~80 cargoes.
{
  const m = "Egypt has lined up about [[80 US cargoes,]] worth [[~$4bn,]] for 2026–27.";
  same("egypt", m);
  const l1 = textLine({ id: "egypt-l1", markup: m, start: 0.15, dur: r2(S.egypt.dur - 0.15), size: 54, last: true, hlAt: [E.hl1, E.hl2] });
  files["egypt"] = scene({
    id: "egypt",
    style: `    /* An 800 px source: shown as a wide block, not stretched to fill 9:16. */
    #egypt-shot { top: 360px; height: 830px; object-fit: cover; }
    #egypt-fade-top { position: absolute; left: 0; right: 0; top: 320px; height: 190px; background: linear-gradient(to bottom, #13213a 0%, #13213a 28%, rgba(19, 33, 58, 0.55) 55%, rgba(19, 33, 58, 0) 100%); }
    #egypt-fade-bottom { position: absolute; left: 0; right: 0; top: 990px; height: 250px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0%, rgba(19, 33, 58, 0.45) 34%, rgba(19, 33, 58, 0.85) 62%, #13213a 84%, #13213a 100%); }`,
    body: `    <!-- SHOT 7 · Egyptian import terminal (FSRU) or power lines. Swap for your clip. -->
    <div class="cx-push" id="egypt-push">
      <img id="egypt-shot" class="clip" data-start="0" data-duration="${S.egypt.dur}" src="assets/footage/egypt-lng-terminal.jpg" alt="LNG import terminal" />
    </div>
    <div id="egypt-fade-top"></div>
    <div id="egypt-fade-bottom"></div>
    ${credit("egypt", "Photo: Energy Intelligence")}
    <div class="cx-block">
      ${l1.html}
    </div>`,
    js: `tl.fromTo("#egypt-push", { scale: 1.0, transformOrigin: "50% 40%" }, { scale: 1.04, duration: ${S.egypt.dur}, ease: "none" }, 0);
    ${l1.js}`,
  });
}

// 8 · WHAT TO WATCH — the calendar flips to 1 January 2027.
{
  const kicker = "What to watch:";
  const m = "1 Jan 2027, the EU's ban on [[Russian LNG]] under long-term contracts begins.";
  same("watch", kicker, m);
  const l1 = textLine({ id: "watch-l1", markup: m, start: WT.line, dur: r2(S.watch.dur - WT.line), size: 50, last: true, hlAt: [WT.hl] });
  const page = (id, month, day) => `<div id="${id}" class="cal-page" data-layout-allow-occlusion>
        <div class="cal-head" data-layout-allow-overlap>${month}</div>
        <div class="cal-day" data-layout-allow-overlap>${day}</div>
      </div>`;
  files["watch"] = scene({
    id: "watch",
    style: `    #watch-cal { position: absolute; left: 50%; top: 430px; width: 440px; height: 500px; margin-left: -220px; perspective: 1600px; }
    .cal-page { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); border-radius: 6px; overflow: hidden; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.28); }
    .cal-head { height: 112px; background: var(--color-gold, #d9a955); color: var(--color-navy, #13213a); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 38px; letter-spacing: 0.16em; text-transform: uppercase; display: flex; align-items: center; justify-content: center; }
    .cal-day { font-family: "Anton", sans-serif; font-size: 300px; line-height: 388px; text-align: center; color: var(--color-navy, #13213a); }
    #watch-old { transform-origin: 50% 0%; backface-visibility: hidden; }
    #watch-shade { position: absolute; inset: 0; background: #13213a; opacity: 0; border-radius: 6px; pointer-events: none; }
    #watch-kicker { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 34px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--color-gold, #d9a955); margin-bottom: 18px; }
    #watch-copy { position: absolute; left: 0; right: 0; bottom: 0; }
    #watch-copy .cx-line { position: static; }`,
    body: `    <!-- SHOT 8 · calendar flips to 1 January 2027. -->
    <div id="watch-cal">
      ${page("watch-new", "January 2027", "1")}
      <div id="watch-shade" data-layout-allow-occlusion></div>
      ${page("watch-old", "December 2026", "31")}
    </div>
    <div class="cx-block">
      <div id="watch-copy">
        <div id="watch-kicker">${esc(kicker)}</div>
        ${l1.html}
      </div>
    </div>`,
    js: `tl.fromTo("#watch-cal", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, 0);
    tl.fromTo("#watch-kicker", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, ${WT.kicker});
    // One page turns over its top edge.
    // The page turns as the voice says "January".
    tl.fromTo("#watch-old", { rotationX: 0 }, { rotationX: 100, duration: 0.6, ease: "power2.in" }, ${WT.flip});
    tl.fromTo("#watch-old", { opacity: 1 }, { opacity: 0, duration: 0.05 }, ${r2(WT.flip + 0.57)});
    tl.fromTo("#watch-shade", { opacity: 0.35 }, { opacity: 0, duration: 0.55, ease: "power2.out", immediateRender: false }, ${WT.flip});
    ${l1.js}`,
  });
}

// 9 · END CARD — the Seal, the sign-off, sources.
{
  same("slogan", BRIEF.slogan);
  same("sources", BRIEF.sources);
  files["endcard"] = scene({
    id: "endcard",
    style: `    #end-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #end-stack { position: absolute; left: 72px; right: 72px; top: 600px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #end-logo { width: 520px; height: auto; }
    #end-slogan { margin-top: 44px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #end-rule { width: 88px; height: 3px; margin: 52px 0 48px; background: var(--color-brass, #b8873b); }
    #end-cta { font-size: 40px; line-height: 1.3; }
    #end-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #end-small { position: absolute; left: 96px; right: 96px; bottom: 340px; text-align: center; color: var(--color-grey, #6f6f6f); font-size: 28px; line-height: 1.4; }`,
    body: `    <div id="end-ground"></div>
    <div id="end-stack" class="cx-serif">
      <img id="end-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="end-slogan">${esc(BRIEF.slogan)}</p>
      <div id="end-rule"></div>
      <p id="end-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <div id="end-small" class="cx-serif">
      <p id="end-sources">${esc(BRIEF.sources)}</p>
      <p id="end-credits">Photos: Reuters, Energy Intelligence · Map: Natural Earth · Music: Radiohead</p>
    </div>`,
    js: `tl.fromTo("#end-ground", { backgroundColor: "#13213A" }, { backgroundColor: "#F4F1EA", duration: 0.4, ease: "power2.inOut" }, 0);
    tl.fromTo("#end-logo", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power4.out" }, 0.25);
    tl.fromTo("#end-slogan", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.35);
    tl.fromTo("#end-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, 0.45);
    tl.fromTo(["#end-cta", "#end-small"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.3);`,
  });
}

// CHROME — EXPLAINER tag and the Seal over every shot until the end card.
files["chrome"] = `<template>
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
    tl.to(["#chrome-tag", "#chrome-logo", "#chrome-top"], { opacity: 0, duration: 0.2, ease: "power2.in" }, ${(CHROME_END - 0.25).toFixed(2)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
// Voice lines on one lane, each placed in its scene.
const VOICE = [
  [1, S.hook.start + V.hook],
  [2, S.gulf.start + V.why],
  [3, S.gulf.start + V.gulf],
  [4, S.routes.start + V.routes],
  [5, S.bars.start + V.bars],
  [6, S.reroute.start + V.reroute],
  [7, S.egypt.start + V.egypt],
  [8, S.watch.start + V.watch],
];
const host = (id, start, dur, track = 1) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "Egypt and Europe are bidding for the same US gas". -->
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
    <title>Egypt and Europe are bidding for the same US gas</title>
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
${SCENES.map((s) => `      ${s.id.padEnd(8)} ${s.start.toFixed(1).padStart(5)} - ${(s.start + s.dur).toFixed(1).padStart(5)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${SCENES.map((s) => host(s.id, s.start, s.dur)).join("\n")}
${host("chrome", 0, CHROME_END, 2)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${r2(t0)}" data-duration="${vo(n).dur}" data-track-index="3" data-volume="1"></audio>`).join("\n")}
      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="1"></audio>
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
// For tools/make-music-bed.py: when the voice plays, so the music ducks under it.
writeFileSync(join(ROOT, "assets/audio/voice-timeline.json"), JSON.stringify({ total: TOTAL, voice: VOICE.map(([n, t0]) => [r2(t0), r2(t0 + vo(n).dur)]) }, null, 1));
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s`);
console.log(SCENES.map((s) => `${s.id}@${s.start}`).join("  "));
console.log("framings k:", Object.fromEntries(Object.entries(F).map(([n, f]) => [n, +f.k.toFixed(3)])), "land path kB:", (landD.length / 1024).toFixed(0));
