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
import { writeFileSync, mkdirSync } from "node:fs";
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

// ───────────────────────────── timing (seconds) ─────────────────────────────
const SCENES = [
  { id: "hook", dur: 3.0 },
  { id: "gulf", dur: 7.6 },
  { id: "routes", dur: 9.1 },
  { id: "bars", dur: 4.8 },
  { id: "reroute", dur: 6.9 },
  { id: "egypt", dur: 4.4 },
  { id: "watch", dur: 4.8 },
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
function textLine({ id, markup, start, dur, size = 58, last = false, cls = "" }) {
  const { html, highlights } = words(markup, id);
  const nWords = (html.match(/class="cx-w/g) || []).length;
  const tIn = start + 0.12;
  const done = tIn + nWords * 0.06 + 0.14;
  const js = [
    `tl.fromTo("#${id} .cx-w", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power3.out", stagger: 0.06 }, ${tIn.toFixed(2)});`,
  ];
  for (let i = 1; i <= highlights; i++) {
    js.push(`tl.fromTo("#${id}-hl${i} .cx-hl-fill", { clipPath: "inset(6% 100% 2% 0%)" }, { clipPath: "inset(6% 0% 2% 0%)", duration: 0.4, ease: "power2.inOut" }, ${(done + 0.15 + (i - 1) * 0.3).toFixed(2)});`);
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
    style: `    #hook-headline { font-size: 88px; line-height: 0.98; letter-spacing: 0.004em; }`,
    body: `    <!-- SHOT 1 · LNG tanker at sea (aerial or bow level). Swap for your clip: <video ... muted playsinline>. -->
    <div class="cx-push" id="hook-push">
      <img id="hook-shot" class="clip" data-start="0" data-duration="${S.hook.dur}" src="assets/footage/placeholder-tanker.jpg" alt="" />
    </div>
    <div class="cx-fade-bottom"></div>
    ${credit("hook", "Footage: [credit]")}
    <div class="cx-block">
      <h1 id="hook-headline" class="cx-anton">${head}</h1>
    </div>`,
    js: `// Frame 0 is the cover: the headline is already there. Only the picture moves.
    tl.fromTo("#hook-push", { scale: 1.0 }, { scale: 1.06, duration: ${S.hook.dur}, ease: "none" }, 0);`,
  });
}

// 2-3 · HERE'S WHY → the Gulf. Hard cut to a dark map, then fly in to Hormuz.
{
  same("why", "Here's why.");
  const l1 = textLine({ id: "gulf-l1", markup: "Since February, LNG shipping through Hormuz has been [[disrupted.]]", start: 1.6, dur: 3.0 });
  const l2 = textLine({ id: "gulf-l2", markup: "Qatar is exporting [[about half]] its pre-war volume.", start: 4.6, dur: 3.0, last: true });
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
    <h2 id="gulf-why" class="cx-anton clip" data-start="0" data-duration="1.35"><span id="gulf-why-text">Here’s why.</span></h2>
    <div class="cx-block">
      ${l1.html}
      ${l2.html}
    </div>`,
    js: `// Hard cut: the map is dim and wide, the line is already there.
    tl.fromTo("#gulf-map", { opacity: 0.4 }, { opacity: 1, duration: 0.6, ease: "power2.out" }, 1.0);
    tl.to("#gulf-why-text", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, 1.15);
    // Fly in to the Gulf, then a slow push while the camera holds.
    tl.fromTo("#gulf-map", { attr: { viewBox: "${F.wideDim.str}" } }, { attr: { viewBox: "${F.gulf.str}" }, duration: 1.4, ease: "power2.inOut" }, 0.9);
    tl.to("#gulf-map", { attr: { viewBox: "${rest.str}" }, duration: ${(S.gulf.dur - 2.3).toFixed(2)}, ease: "none" }, 2.3);
    // Hormuz greys out at 5 s (scene 2.0 s), then its label; Qatar after.
    tl.fromTo("#gulf-hormuz", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, 2.0);
    tl.fromTo("#gulf-lab-hormuz", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 2.25);
    tl.fromTo(["#gulf-dot-qatar", "#gulf-lab-qatar"], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 4.5);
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
  const l1 = textLine({ id: "routes-l1", markup: m1, start: 0.15, dur: 3.25 });
  const l2 = textLine({ id: "routes-l2", markup: m2, start: 3.4, dur: 2.7 });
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
      <div id="routes-big" class="clip" data-start="6.1" data-duration="${(S.routes.dur - 6.1).toFixed(2)}">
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
    tl.fromTo("#routes-year", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power2.out" }, 6.2);
    tl.fromTo("#routes-pct", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, 6.32);
    tl.fromTo("#routes-rest", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 6.6);`,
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
  const l1 = textLine({ id: "reroute-l1", markup: m1, start: 0.15, dur: 3.45, size: 56 });
  const l2 = textLine({ id: "reroute-l2", markup: m2, start: 3.6, dur: S.reroute.dur - 3.6, size: 56, last: true });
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
    tl.fromTo(ship, { p: 0 }, { p: share, duration: 3.0, ease: "none", onUpdate: () => place(ship.p) }, 0.3);
    tl.fromTo(sail, { strokeDashoffset: +sail.dataset.len }, { strokeDashoffset: 0, duration: 3.0, ease: "none" }, 0.3);
    // The turn lands with "rerouted".
    tl.fromTo(ship, { p: share }, { p: 1, duration: 2.6, ease: "power1.inOut", immediateRender: false, onUpdate: () => place(ship.p) }, 3.65);
    tl.fromTo(turn, { strokeDashoffset: +turn.dataset.len }, { strokeDashoffset: 0, duration: 2.6, ease: "power1.inOut" }, 3.65);
    tl.to(leg, { opacity: 0.35, duration: 0.6, ease: "power2.out" }, 3.8);
    ${l1.js}
    ${l2.js}`,
  });
}

// 7 · EGYPT — import terminal or power lines; the ~80 cargoes.
{
  const m = "Egypt has lined up about [[80 US cargoes,]] worth [[~$4bn,]] for 2026–27.";
  same("egypt", m);
  const l1 = textLine({ id: "egypt-l1", markup: m, start: 0.15, dur: S.egypt.dur - 0.15, size: 54, last: true });
  files["egypt"] = scene({
    id: "egypt",
    body: `    <!-- SHOT 7 · Egyptian import terminal (FSRU) or power lines. Swap for your clip. -->
    <div class="cx-push" id="egypt-push">
      <img id="egypt-shot" class="clip" data-start="0" data-duration="${S.egypt.dur}" src="assets/footage/placeholder-terminal.jpg" alt="" />
    </div>
    <div class="cx-fade-bottom"></div>
    ${credit("egypt", "Footage: [credit]")}
    <div class="cx-block">
      ${l1.html}
    </div>`,
    js: `tl.fromTo("#egypt-push", { scale: 1.0 }, { scale: 1.05, duration: ${S.egypt.dur}, ease: "none" }, 0);
    ${l1.js}`,
  });
}

// 8 · WHAT TO WATCH — the calendar flips to 1 January 2027.
{
  const kicker = "What to watch:";
  const m = "1 Jan 2027, the EU's ban on [[Russian LNG]] under long-term contracts begins.";
  same("watch", kicker, m);
  const l1 = textLine({ id: "watch-l1", markup: m, start: 0.45, dur: S.watch.dur - 0.45, size: 50, last: true });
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
    tl.fromTo("#watch-kicker", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, 0.2);
    // One page turns over its top edge.
    tl.fromTo("#watch-old", { rotationX: 0 }, { rotationX: 100, duration: 0.6, ease: "power2.in" }, 0.85);
    tl.fromTo("#watch-old", { opacity: 1 }, { opacity: 0, duration: 0.05 }, 1.42);
    tl.fromTo("#watch-shade", { opacity: 0.35 }, { opacity: 0, duration: 0.55, ease: "power2.out", immediateRender: false }, 0.85);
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
      <p id="end-credits">Footage: [credits] · Map: Natural Earth</p>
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
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s`);
console.log(SCENES.map((s) => `${s.id}@${s.start}`).join("  "));
console.log("framings k:", Object.fromEntries(Object.entries(F).map(([n, f]) => [n, +f.k.toFixed(3)])), "land path kB:", (landD.length / 1024).toFixed(0));
