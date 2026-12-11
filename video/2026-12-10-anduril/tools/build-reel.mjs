// build-reel.mjs: writes every composition of "What is Anduril?" (test cut 2).
//
// Every on-screen line is checked against the brief (BRIEF below: say() refuses any line that
// isn't in it, unless SOURCED lists where it comes from) and every beat is timed to the
// ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py). The photos and logos come
// from tools/prepare-assets.py and tools/prepare-photos.py (git-ignored: licensed photos and
// trademarks, public repository).
//
// The look (test cut 2, after the client's notes on cut 1: "more visual, smoother, more engaging;
// no cheap visuals; no monotone icons; always a visual, photos and logos, no plain screens"):
// - one globe behind the whole reel (Natural Earth, drawn each frame with d3-geo on a canvas). A
//   single camera turns it between the beats, lights the countries as the voice names them, and
//   pins the places; it sinks to a slow horizon behind the beats that have no place;
// - real photos in every beat that has one (the Oculus headset, Luckey, the Lattice screen, the
//   products, the Pentagon, Hobbiton), cut out or toned in the house colours, and the companies'
//   logos;
// - numbers roll in on odometers; bars and columns grow on the spoken figure;
// - scenes dissolve into each other (0.5 s), and every reveal takes at least 0.45 s on a sine or
//   power2 ease. No outline icons, tick boxes, dashed boxes or placeholders.
// Times New Roman only (Tinos, the open font with Times New Roman's letter widths), cream on
// navy, one accent colour (gold) for numbers, no glowing "AI" effects.
//
// Run from this reel's folder. The world needs d3-geo, topojson-client and world-atlas (Natural
// Earth) in a scratch folder, never in the website:
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm i d3-geo@3 topojson-client@3 world-atlas@2
//   NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs
// Re-running overwrites the compositions and assets/js/world.js: make copy and timing changes HERE.

import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const req = createRequire(join(process.env.NODE_PATH_MAPGEN || process.cwd(), "noop.js"));
const d3geo = req("d3-geo");
const topojson = req("topojson-client");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
// The "On screen" column of the timed script, then the words its "Visual" column puts on screen.
const BRIEF = `Why is the Oculus founder building AI underwater drones? · Ghost Shark, Australia's US$1.1bn order · Anduril, valued at $61bn
The founder · Palmer Luckey created Oculus · Sold to Facebook in 2014 (about $2bn) · Out in March 2017 · Luckey: Facebook "fired me" · Facebook (2018): his departure "was not due to his political views" · Anduril co-founded the same year
The model · Develops with its own money, then sells
Lattice · AI software linking sensors, drones and weapons · US Army agreement: up to $20bn (March 2026)
The hardware · Fury fighter drone (US Air Force) · Barracuda cruise missiles · Ghost Shark underwater drones (Australia, US$1.1bn) · Factories: Ohio (about $1bn) and near Baltimore ($3.7bn) · Europe: partnership with Germany's Rheinmetall (June 2025)
The money · Revenue: about $1bn (2024) → $2.2bn (2025) · Valuation: $14bn → $30.5bn → $61bn · If it lists, watch: 1. profits, in its first audited accounts · 2. how much depends on the US government · 3. the share price vs the $61bn private valuation · no IPO filing yet; Luckey: IPO "in the next few years" · talks at about $100bn reported by Reuters, not confirmed · Not investment advice
Critics say: drone crashes and test failures, reported in late 2025 · Anduril's CEO says: traditional rivals are "fighting dirty"
The names · Anduril: Aragorn's sword, "Flame of the West" · Palantir: Tolkien's seeing stones, AI software for the Pentagon · Partners since December 2024 · Luckey's new bank, Erebor, is named after the Lonely Mountain in The Hobbit
Open question · Is AI defence the next tech boom? · And why does it keep borrowing from Tolkien? · Tell us in the comments
Information as of 10 December 2026
Visual: Oculus headset · Ghost Shark · Ohio, Baltimore, Sydney · Rheinmetall · What to watch · Anduril, Palantir, Erebor
Voice: the man who created the Oculus VR headset`;
const flat = (s) => s.replace(/\*\*/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const CORPUS = flat(BRIEF);
// Lines that aren't in the brief's timed script, each with the row of the brief's sources table
// (or its caption) it comes from.
const SOURCED = {
  "Aug 2024": "Valuation $14bn after a $1.5bn round: TechCrunch, 7 August 2024",
  "Jun 2025": "Valuation $30.5bn in June 2025: Reuters, 5 June 2025",
  "May 2026": "$5bn Series H at a $61bn valuation: TechCrunch, 13 May 2026",
  "Sources: TechCrunch, Reuters, WSJ, Semafor, Rheinmetall": "The brief's English caption, sources line",
};
const BANNED = /\b(intelligence|artificial|spy|spies|spying|espionage)\b/i;
const seen = [];
function say(s) {
  if (BANNED.test(s)) throw new Error(`Banned word on screen: ${s}`);
  if (!(s in SOURCED) && !CORPUS.includes(flat(s))) throw new Error(`Not in the brief: ${s}`);
  seen.push(s);
  return s;
}

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO = JSON.parse(readFileSync(join(ROOT, "assets/audio/vo.json"), "utf8"));
const vo = (n) => VO.lines[n - 1];
const norm = (s) => s.replace(/[.,?!:;$%]/g, "").replace(/^[-']+|[-']+$/g, "").toLowerCase();
const at = (n, word, k = 1) => {
  let c = 0;
  for (const x of vo(n).words) if (norm(x.text) === norm(word) && ++c === k) return x.start;
  throw new Error(`word "${word}" (#${k}) not found in voice line ${n}`);
};
const r2 = (v) => +(+v).toFixed(2);
const r3 = (v) => +(+v).toFixed(3);
const LEAD = 0.06, TAIL = 0.1;
// The voice's paragraphs. Line 3 ("It builds with its own money first, then sells.", the model
// beat) is out: the brief's cut to get back to 60 s. Put `model: 3` back to restore it (it then
// needs a scene).
const LINE = { hook: 1, founder: 2, lattice: 4, hardware: 5, money: 6, critics: 7, names: 8, question: 9 };
// Holds after a line, so every number stays on screen for at least 3 s, and the script's
// [long pause] before the open question.
const HOLD = { hardware: 0.5, money: 0.2, names: 1.0, question: 0.6 };
const V = Object.fromEntries(Object.keys(LINE).map((k) => [k, k === "hook" ? 0.05 : LEAD]));
const w = (beat, word, k = 1) => r2(V[beat] + at(LINE[beat], word, k));
const SCENES = [
  ...Object.keys(LINE).map((id) => ({ id, dur: r2(V[id] + vo(LINE[id]).dur + TAIL + (HOLD[id] || 0)) })),
  { id: "endcard", dur: 3.0 },
];
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
let t = 0;
for (const s of SCENES) { s.start = r2(t); t += s.dur; }
const TOTAL = r2(t);
const CHROME_END = S.endcard.start;
const G = (beat, word, k = 1) => r2(S[beat].start + w(beat, word, k)); // a word's time in the reel
// Scenes hand over: the one ending clears from XOUT before its end (0.45 s), the next comes in
// from XIN after its start (XF), so the two beats' text barely overlaps; the globe beneath runs
// on, so the screen is never empty. Each host runs XF past its end.
const XF = 0.5, XOUT = 0.2, XIN = 0.08;

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const curly = (x) => x.replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
// Tinos has no →: draw it, in the text's own colour.
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/→/g, ARROW);
// Kinetic text: one span per word; **words** are numbers, in the accent colour.
function words(markup) {
  let gold = false;
  const out = [];
  for (const word of curly(markup).split(/\s+/).filter(Boolean)) {
    let html = "";
    word.split("**").forEach((part, i) => {
      if (i > 0) gold = !gold;
      if (part) html += gold ? `<span class="g">${glyph(esc(part))}</span>` : glyph(esc(part));
    });
    out.push(`<span class="w">${html}</span>`);
  }
  return out.join(" ");
}
// say() the plain text of a marked-up line, then set it as words
const line = (markup) => (say(markup.replace(/\*\*/g, "")), words(markup));
// Motion is calm: words come in in reading order (a short blur and fade), one line at a time.
const wordsIn = (sel, t0, stagger = 0.035) => `tl.fromTo("${sel} .w", { opacity: 0, y: 10, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.5, ease: "power2.out", stagger: ${stagger} }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.5) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${Math.max(d, 0.45)}, ease: "sine.inOut" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.45) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${Math.max(d, 0.45)}, ease: "sine.inOut" }, ${r2(t0)});`;
const riseIn = (sel, t0, d = 0.55) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: ${Math.max(d, 0.45)}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0, d = 0.55) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: ${Math.max(d, 0.45)}, ease: "power2.out" }, ${r2(t0)});`;
const growY = (sel, t0, d = 0.9) => `tl.fromTo(${JSON.stringify(sel)}, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: ${d}, ease: "power2.inOut" }, ${r2(t0)});`;
const growX = (sel, t0, d = 0.7) => `tl.fromTo(${JSON.stringify(sel)}, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: ${d}, ease: "power2.inOut" }, ${r2(t0)});`;
// A photo's slow push-in across its whole time on screen (the house's only zoom).
const push = (sel, t0, d, from = 1.0, to = 1.06, origin = "50% 50%") => `tl.fromTo(${JSON.stringify(sel)}, { scale: ${from}, transformOrigin: "${origin}" }, { scale: ${to}, duration: ${r2(d)}, ease: "none" }, ${r2(t0)});`;

// An odometer: each digit is a reel of numbers that rolls and lands on its figure, the rightmost
// fastest; the other characters stand still. `size` is the font size in px.
function odometer(id, text, t0, tLand, size) {
  const H = Math.round(size * 1.08);
  let reels = 0;
  const parts = [...text].map((ch) => (/[0-9]/.test(ch) ? { n: reels++, d: +ch } : ch));
  const html = `<span id="${id}" class="odo" style="--h:${H}px; font-size:${size}px">${parts.map((p) => {
    if (typeof p === "string") return `<span class="odo-ch">${esc(p)}</span>`;
    const loops = 1 + p.n;
    const strip = Array.from({ length: loops * 10 + p.d + 1 }, (_, i) => i % 10).join("&#10;");
    return `<span class="odo-reel"><span class="odo-size">${p.d}</span><span id="${id}-r${p.n}" class="odo-strip" data-s="${strip}" data-layout-ignore></span></span>`;
  }).join("")}</span>`;
  const js = parts.filter((p) => typeof p !== "string").map((p) => {
    const end = tLand - 0.1 * (reels - 1 - p.n);
    return `tl.fromTo("#${id}-r${p.n}", { y: 0 }, { y: ${-((1 + p.n) * 10 + p.d) * H}, duration: ${r2(Math.max(end - t0, 0.6))}, ease: "power3.inOut" }, ${r2(t0)});`;
  }).join("\n    ");
  return { html, js };
}
const ODO_CSS = `    .odo { display: inline-flex; align-items: flex-start; height: var(--h); line-height: var(--h); vertical-align: bottom; }
    .odo-ch { display: inline-block; height: var(--h); }
    .odo-reel { position: relative; display: inline-block; height: var(--h); clip-path: inset(0 -40px 0 -40px); }
    .odo-size { visibility: hidden; }
    .odo-strip { position: absolute; left: 0; right: 0; top: 0; text-align: center; }
    .odo-strip::before { content: attr(data-s); white-space: pre; display: block; line-height: var(--h); }`;

const SERIF = `"Tinos", "Times New Roman", serif`;
const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .w { display: inline-block; }
    .g { color: var(--color-gold, #d9a955); font-weight: 700; }
    .t { font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    .k { font-family: ${SERIF}; font-weight: 700; font-size: 28px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.66); }
    .credit { position: absolute; left: 72px; right: 72px; top: 1630px; font-family: ${SERIF}; font-size: 24px; line-height: 1.2; color: rgba(244, 241, 234, 0.66); }
    .band { position: absolute; left: 0; right: 0; overflow: hidden; }
    .band img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
${ODO_CSS}`;
// A scene: dissolves in over the one before (XF), and out under the one after.
function scene({ id, style = "", body, js, fadeIn: fin = true, fadeOut: fout = true, bg = "" }) {
  const dur = S[id].dur;
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #${id}-all { position: absolute; inset: 0;${bg ? ` background: ${bg};` : ""}${fin ? " opacity: 0;" : ""} }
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
    ${fin ? `tl.to("#${id}-all", { opacity: 1, duration: ${XF}, ease: "sine.inOut" }, ${XIN});` : ""}
    ${js}
    ${fout ? `tl.to("#${id}-all", { opacity: 0, duration: 0.45, ease: "sine.inOut" }, ${r2(dur - XOUT)});` : ""}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}
const files = {};
const asset = (p) => existsSync(join(ROOT, p));

// Photos and logos: each credited in its corner and on the end card. A photo that isn't on disk
// is left out (its beat still has the globe and its logos); prepare-assets.py and
// prepare-photos.py make them.
const PHOTO = {
  oculus: { src: "assets/footage/oculus.png", corner: "Photo: Evan-Amos, public domain (Wikimedia Commons)", end: "Oculus headset, Evan-Amos (public domain)" },
  luckey: { src: "assets/footage/luckey-cut.png", corner: "Photo: Xuthoria, CC BY-SA 4.0 (Wikimedia Commons; cut out and toned)", end: "Palmer Luckey, Xuthoria (CC BY-SA 4.0; cut out and toned)" },
  ghost: { src: "assets/footage/ghost-shark.jpg", corner: "Photo: to come", end: "Ghost Shark: to come" },
  lattice: { src: "assets/footage/lattice.jpg", corner: "Photo: Daniel Hernandez, US Air Force, public domain (cropped and toned)", end: "Lattice on screen, Daniel Hernandez, US Air Force (public domain; cropped and toned)" },
  sentry: { src: "assets/footage/sentry.jpg", corner: "Sentry tower, Toyonbro, CC0", end: "Sentry tower, Toyonbro (CC0; cropped and toned)" },
  ghostx: { src: "assets/footage/ghostx.jpg", corner: "Ghost-X, Pfc. Nathan Arellano Tlaczani, US Army, public domain", end: "Ghost-X, Pfc. Nathan Arellano Tlaczani, US Army (public domain; cropped and toned)" },
  roadrunner: { src: "assets/footage/roadrunner.jpg", corner: "Roadrunner, Mztourist, CC BY 4.0", end: "Roadrunner, Mztourist (CC BY 4.0; cropped and toned)" },
  fury: { src: "assets/footage/fury.jpg", corner: "Photo: US Air Force (Secretary of the Air Force Public Affairs), public domain (toned)", end: "YFQ-44A Fury, US Air Force (public domain; toned)" },
  pentagon: { src: "assets/footage/pentagon.jpg", corner: "Photo: David B. Gleason, CC BY-SA 2.0 (Wikimedia Commons; cropped and toned)", end: "The Pentagon, David B. Gleason (CC BY-SA 2.0; cropped and toned)" },
  eye: { src: "assets/footage/eye.mp4", corner: "GIF: the Eye of Sauron, The Lord of the Rings films (New Line Cinema), via GIPHY", end: "" },
  tolkien: { src: "assets/footage/tolkien.jpg", corner: "Photo: Hobbiton, the films' set in New Zealand · tara hunt, CC BY-SA 2.0 (cropped and toned)", end: "Hobbiton, New Zealand, tara hunt (CC BY-SA 2.0; cropped and toned)" },
};
const has = (k) => asset(PHOTO[k].src);
const used = new Set();
const img = (k, id, alt) => (has(k) ? (used.add(k), `<img id="${id}" src="${PHOTO[k].src}" alt="${esc(alt)}" />`) : "");
const LOGO = (name) => (asset(`assets/logos/${name}.svg`) ? `assets/logos/${name}.svg` : asset(`assets/logos/${name}.png`) ? `assets/logos/${name}.png` : "");
const logosUsed = new Set();
const logo = (name, id, alt, cls = "") => { const p = LOGO(name); if (!p) return ""; logosUsed.add(alt); return `<img id="${id}" class="${cls}" src="${p}" alt="${esc(alt)}" />`; };
// Flags, drawn from their official constructions in their own colours (small, beside the line
// that names the country; the one place in the reel where other colours appear).
function starPts(n, R, r, cx = 0, cy = 0) {
  return Array.from({ length: 2 * n }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n, d = i % 2 ? r : R;
    return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}
function flag(name, id, alt) {
  let body, vb;
  if (name === "us") {
    // 19:10; 13 stripes; the canton 2/5 of the fly over 7 stripes; 50 stars in 9 rows
    vb = "0 0 1235 650";
    const s = 650 / 13;
    body = Array.from({ length: 13 }, (_, i) => `<rect y="${(i * s).toFixed(1)}" width="1235" height="${s.toFixed(1)}" fill="${i % 2 ? "#FFFFFF" : "#B22234"}"/>`).join("")
      + `<rect width="494" height="${(7 * s).toFixed(1)}" fill="#3C3B6E"/>`;
    const stars = [];
    for (let row = 0; row < 9; row++) for (let col = 0; col < (row % 2 ? 5 : 6); col++) stars.push(`<polygon points="${starPts(5, 20, 8, 41.2 * (2 * col + 1 + (row % 2)), 35 * (row + 1))}" fill="#FFFFFF"/>`);
    body += stars.join("");
  } else if (name === "au") {
    // 2:1; the Union Flag in the canton, the Commonwealth Star below it, the Southern Cross
    vb = "0 0 10080 5040";
    const s7 = (cx, cy, R) => `<polygon points="${starPts(7, R, (R * 4) / 9, cx, cy)}" fill="#FFFFFF"/>`;
    body = `<rect width="10080" height="5040" fill="#012169"/>`
      + `<svg width="5040" height="2520" viewBox="0 0 60 30"><clipPath id="${id}-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>`
      + `<path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#${id}-t)" stroke="#C8102E" stroke-width="4"/>`
      + `<path d="M30,0 v30 M0,15 h60" stroke="#FFFFFF" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>`
      + s7(2520, 3780, 756) + s7(7560, 4200, 360) + s7(6300, 2205, 360) + s7(7560, 840, 360) + s7(8680, 1869, 360)
      + `<polygon points="${starPts(5, 210, 84, 8064, 2730)}" fill="#FFFFFF"/>`;
  } else throw new Error(`no flag drawn for ${name}`);
  return `<svg id="${id}" class="flag" viewBox="${vb}" preserveAspectRatio="none" role="img" aria-label="${esc(alt)}">${body}</svg>`;
}

// ───────────────────────────── THE GLOBE (behind the whole reel) ─────────────────────────────
// Natural Earth 1:50m via world-atlas, islands under 1,200 km² left out so the views read
// without specks. Written to assets/js/world.js and loaded in the root with d3-geo.
{
  const world = req("world-atlas/countries-50m.json");
  const MIN = 1200 / 6371 / 6371;
  const keep = (g) => {
    if (g.type === "Polygon") return d3geo.geoArea(g) > MIN ? g : null;
    const polys = g.coordinates.filter((p) => d3geo.geoArea({ type: "Polygon", coordinates: p }) > MIN);
    return polys.length ? { type: "MultiPolygon", coordinates: polys } : null;
  };
  const rd = (c) => (Array.isArray(c[0]) ? c.map(rd) : [+c[0].toFixed(2), +c[1].toFixed(2)]);
  const C = topojson.feature(world, world.objects.countries).features;
  const out = { land: keep(topojson.merge(world, world.objects.countries.geometries)) };
  for (const [k, id] of [["usa", "840"], ["aus", "036"], ["deu", "276"]]) out[k] = keep(C.find((f) => f.id === id).geometry);
  for (const k of Object.keys(out)) out[k] = { type: out[k].type, coordinates: rd(out[k].coordinates) };
  mkdirSync(join(ROOT, "assets/js"), { recursive: true });
  writeFileSync(join(ROOT, "assets/js/world.js"), `// Natural Earth 1:50m (public domain) via world-atlas: land (islands under 1,200 km² left out)\n// and the three countries the reel lights. Written by tools/build-reel.mjs.\nwindow.WORLD = ${JSON.stringify(out)};\n`);
  const D3 = join(process.env.NODE_PATH_MAPGEN || process.cwd(), "node_modules");
  for (const f of ["d3-array/dist/d3-array.min.js", "d3-geo/dist/d3-geo.min.js"]) if (existsSync(join(D3, f))) copyFileSync(join(D3, f), join(ROOT, "assets/js", f.split("/").pop()));
}
const PLACE = { sydney: [151.21, -33.87], ohio: [-82.99, 39.96], baltimore: [-76.61, 39.29], germany: [6.78, 51.23] };
const CUT = r2(w("hook", "headset") + 0.02); // the hook's hard cut, on "headset"
// The camera: [time, centre longitude, centre latitude, radius px, centre x, centre y, opacity,
// via]. Between two keys it moves on a cubic curve. A key marked via (1) is passed through
// without stopping (each value keeps moving the way it was going, monotone, no overshoot); any
// other key is a landing, where the camera comes to rest. Two keys a millisecond apart are a
// cut. Longitudes are unwrapped so each move turns the short way. The turns are spread over at
// least 1.9 s and the fast ones zoom out as they go (less movement on screen), and the globe is
// drawn with motion blur whenever it moves more than a few pixels a frame.
const HW = { but: G("hardware", "but"), fighter: G("hardware", "fighter"), cruise: G("hardware", "cruise"), built: G("hardware", "built"), ohio: G("hardware", "Ohio"), balt: G("hardware", "Baltimore") };
const ATL = [HW.built - 0.15, 325, 40, 640, 540, 1400, 1]; // the Atlantic: the US factories and Germany
const PAC = [S.hardware.start + 0.7, 160, -22, 560, 540, 1200, 1]; // Australia, Sydney, above the captions
const CAM = [
  [0, -104, 24, 1300, 540, 2520, 0.7],
  [CUT - 0.001, -100, 24, 1300, 540, 2520, 0.7],
  [CUT, 138, -25, 600, 540, 1210, 1],
  [S.founder.start, 146, -26, 640, 540, 1210, 1, 1],
  [S.founder.start + 4.0, 244, 32, 1000, 540, 1760, 0.55],
  [S.lattice.start, 252, 32, 1000, 540, 1760, 0.55, 1],
  [S.lattice.start + 2.0, 262, 8, 900, 540, 1780, 0.65],
  // to Australia: starts once the $20bn has landed, while the US is still lit
  [S.hardware.start - 1.65, 263, 8, 900, 540, 1780, 0.65],
  PAC,
  [HW.but - 0.05, 162, -22, 560, 540, 1200, 1],
  // one sweep east: over the US on "fighter drones", to the Atlantic on "cruise missiles"
  ATL,
  [S.money.start - 0.2, 327, 40, 640, 540, 1400, 1, 1],
  [S.money.start + 2.4, 335, 22, 1350, 540, 2660, 0.5],
  [S.question.start, 380, 22, 1350, 540, 2660, 0.45, 1],
  [S.endcard.start + XF, 384, 22, 1350, 540, 2660, 0.3],
].map((k) => k.map(r3));
// Opacity keys [[time, value], ...] for the lit countries, pins, the arc and the labels.
const k01 = (pairs) => [[0, 0], ...pairs].map(([a, b]) => [r3(a), b]);
const LIT = {
  aus: k01([[CUT - 0.001, 0], [CUT, 0.85], [S.founder.start + 0.3, 0.85], [S.founder.start + 1.2, 0], [S.hardware.start - 0.1, 0], [S.hardware.start + 0.6, 0.85], [HW.but + 0.4, 0.85], [HW.but + 1.1, 0]]),
  usa: k01([[G("lattice", "The") - 0.1, 0], [G("lattice", "The") + 0.6, 0.8], [S.hardware.start + 0.2, 0.8], [S.hardware.start + 0.9, 0], [HW.fighter - 0.3, 0], [HW.fighter + 0.4, 0.8], [HW.built - 0.35, 0.8], [HW.built + 0.25, 0]]),
  deu: k01([[HW.cruise - 0.6, 0], [HW.cruise, 0.9], [S.money.start + 0.3, 0.9], [S.money.start + 1.1, 0]]),
};
const PINS = [
  { id: "sydney", ll: PLACE.sydney, pulse: true, a: k01([[CUT + 0.2, 0], [CUT + 0.65, 1], [S.founder.start + 0.2, 1], [S.founder.start + 0.7, 0], [S.hardware.start + 0.3, 0], [S.hardware.start + 0.75, 1], [HW.but + 0.35, 1], [HW.but + 0.85, 0]]) },
  { id: "germany", ll: PLACE.germany, pulse: true, a: k01([[HW.cruise - 0.1, 0], [HW.cruise + 0.35, 1], [S.money.start + 0.2, 1], [S.money.start + 0.7, 0]]) },
  { id: "ohio", ll: PLACE.ohio, pulse: false, a: k01([[HW.ohio - 0.25, 0], [HW.ohio + 0.2, 1], [S.money.start + 0.2, 1], [S.money.start + 0.7, 0]]) },
  { id: "baltimore", ll: PLACE.baltimore, pulse: false, a: k01([[HW.balt - 0.25, 0], [HW.balt + 0.2, 1], [S.money.start + 0.2, 1], [S.money.start + 0.7, 0]]) },
];
const ARCS = [{ from: PLACE.baltimore, to: PLACE.germany, p: k01([[HW.cruise - 0.6, 0], [HW.cruise + 0.45, 1]]), a: k01([[HW.cruise - 0.6, 0], [HW.cruise - 0.55, 1], [S.money.start + 0.2, 1], [S.money.start + 0.7, 0]]) }];
{
  say("Sydney");
  // where a place sits on screen in the Atlantic view, so its label can be set beside it
  const atl = (ll) => d3geo.geoOrthographic().clipAngle(90).rotate([-ATL[1], -ATL[2]]).scale(ATL[3]).translate([ATL[4], ATL[5]])(ll);
  const [gx, gy] = atl(PLACE.germany), [ox, oy] = atl(PLACE.ohio), [, by] = atl(PLACE.baltimore);
  const LABS = [
    { id: "syd", ll: PLACE.sydney, dx: 26, dy: -16, html: `<p class="k">Sydney</p>`, a: PINS[0].a },
    { id: "deu", ll: PLACE.germany, dx: Math.round(500 - gx), dy: Math.round(-250), html: `<div class="gl-row">${logo("rheinmetall", "gl-rh", "Rheinmetall", "gl-logo")}<div><p class="k">Europe</p><p>${line("partnership with Germany's")}</p><p>${line("Rheinmetall (**June 2025**)")}</p></div></div>`, a: k01([[HW.cruise + 0.05, 0], [HW.cruise + 0.55, 1], [S.money.start + 0.1, 1], [S.money.start + 0.6, 0]]) },
    { id: "fac", ll: PLACE.ohio, dx: Math.round(72 - ox), dy: Math.round(Math.min(oy, by) - 200 - oy), html: `<p class="k">${esc(say("Factories"))}</p><p>${line("Ohio (about **$1bn**)")}</p><p>${line("near Baltimore (**$3.7bn**)")}</p>`, a: k01([[HW.built - 0.15, 0], [HW.built + 0.35, 1], [S.money.start + 0.1, 1], [S.money.start + 0.6, 0]]) },
  ];
  files.globe = `<template>
  <!-- Generated by tools/build-reel.mjs. The globe behind the whole reel: Natural Earth (public
       domain), drawn each frame with d3-geo. One camera turns it between the beats (CAM), lights
       the countries the voice names (LIT) and pins the places (PINS, ARCS, labels). -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    #gl-cv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .gl-lab { position: absolute; left: 0; top: 0; opacity: 0; }
    .gl-in { position: absolute; left: 0; top: 0; font-family: ${SERIF}; font-size: 32px; line-height: 1.24; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .gl-in .k { font-family: ${SERIF}; font-weight: 700; font-size: 28px; line-height: 1.3; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.8); }
    .gl-in .g { color: var(--color-gold, #d9a955); font-weight: 700; }
    .gl-in .w { display: inline-block; }
    .gl-row { display: flex; align-items: center; gap: 22px; }
    .gl-logo { height: 116px; width: auto; }
  </style>
  <div id="root" data-composition-id="globe" data-width="1080" data-height="1920">
    <canvas id="gl-cv" width="1080" height="1920" data-layout-allow-overflow></canvas>
${LABS.map((l) => `    <div id="gl-l-${l.id}" class="gl-lab" data-layout-ignore><div class="gl-in" style="left:${l.dx}px; top:${l.dy}px">${l.html}</div></div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const CAM = ${JSON.stringify(CAM)};
    const LIT = ${JSON.stringify(LIT)};
    const PINS = ${JSON.stringify(PINS)};
    const ARCS = ${JSON.stringify(ARCS)};
    const LABS = ${JSON.stringify(LABS.map(({ id, ll, a }) => ({ id, ll, a })))};
    const W = window.WORLD;
    const cv = document.getElementById("gl-cv");
    const ctx = cv.getContext("2d");
    const P = d3.geoOrthographic().clipAngle(90).precision(0.35);
    const GRAT = d3.geoGraticule10();
    const SPHERE = { type: "Sphere" };
    // Cubic Hermite between keys. A key's slope is 0 (it lands) unless it is marked via (k[7]):
    // then the harmonic mean of the two slopes around it, 0 where they disagree (monotone).
    function slope(keys, i, k) {
      const a = keys[i - 1], b = keys[i], c = keys[i + 1];
      if (!a || !c || !b[7]) return 0;
      const d0 = (b[k] - a[k]) / (b[0] - a[0]), d1 = (c[k] - b[k]) / (c[0] - b[0]);
      return d0 * d1 <= 0 ? 0 : 2 / (1 / d0 + 1 / d1);
    }
    function pw(keys, t, k) {
      if (t <= keys[0][0]) return keys[0][k];
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i], b = keys[i + 1];
        if (t < b[0]) {
          const h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
          return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * slope(keys, i, k) * h + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * slope(keys, i + 1, k) * h;
        }
      }
      return keys[keys.length - 1][k];
    }
    const labEls = LABS.map((l) => document.getElementById("gl-l-" + l.id));
    function globe(c, t) {
      const lon = pw(CAM, t, 1), lat = pw(CAM, t, 2), r = pw(CAM, t, 3), cx = pw(CAM, t, 4), cy = pw(CAM, t, 5), ga = pw(CAM, t, 6);
      const centre = [lon, lat];
      const path = d3.geoPath(P, c);
      P.rotate([-lon, -lat]).scale(r).translate([cx, cy]);
      c.clearRect(0, 0, 1080, 1920);
      c.globalAlpha = ga;
      c.beginPath(); path(SPHERE); c.fillStyle = "#182a4b"; c.fill();
      c.beginPath(); path(GRAT); c.strokeStyle = "rgba(244, 241, 234, 0.07)"; c.lineWidth = 1; c.stroke();
      c.beginPath(); path(W.land); c.fillStyle = "#2c4064"; c.fill();
      c.strokeStyle = "rgba(244, 241, 234, 0.2)"; c.lineWidth = 1; c.lineJoin = "round"; c.stroke();
      for (const k of Object.keys(LIT)) {
        const a = pw(LIT[k], t, 1);
        if (a < 0.004) continue;
        c.globalAlpha = ga * a;
        c.beginPath(); path(W[k]); c.fillStyle = "${GOLD}"; c.fill();
        c.strokeStyle = "rgba(244, 241, 234, 0.5)"; c.lineWidth = 1; c.stroke();
      }
      c.globalAlpha = ga;
      c.beginPath(); path(SPHERE); c.strokeStyle = "rgba(244, 241, 234, 0.24)"; c.lineWidth = 1.5; c.stroke();
      for (const A of ARCS) {
        const p = pw(A.p, t, 1), a = pw(A.a, t, 1);
        if (p < 0.002 || a < 0.004) continue;
        const I = d3.geoInterpolate(A.from, A.to), pts = [];
        for (let i = 0; i <= 80; i++) pts.push(I((i / 80) * p));
        c.globalAlpha = ga * a;
        c.beginPath(); path({ type: "LineString", coordinates: pts });
        c.strokeStyle = "${GOLD}"; c.lineWidth = 4; c.lineCap = "round"; c.stroke();
      }
      for (const p of PINS) {
        const a = pw(p.a, t, 1);
        if (a < 0.004 || d3.geoDistance(p.ll, centre) > Math.PI / 2 - 0.03) continue;
        const [x, y] = P(p.ll);
        c.globalAlpha = ga * a;
        if (p.pulse) for (const ph of [0, 0.5]) {
          const u = (t * 0.55 + ph) % 1;
          c.beginPath(); c.arc(x, y, 10 + u * 34, 0, 2 * Math.PI);
          c.strokeStyle = "rgba(244, 241, 234, " + (0.6 * (1 - u)).toFixed(3) + ")"; c.lineWidth = 2; c.stroke();
        }
        c.beginPath(); c.arc(x, y, 9, 0, 2 * Math.PI);
        c.fillStyle = "${CREAM}"; c.fill(); c.lineWidth = 3; c.strokeStyle = "${NAVY}"; c.stroke();
      }
      c.globalAlpha = 1;
    }
    // Motion blur: a half-frame shutter (1/60 s) around t. When the globe's centre moves more
    // than 2.5 px across it, the frame is the average of up to 10 drawings spread over the
    // shutter. The shutter never reaches across a cut.
    const SHUT = 1 / 60;
    const CUTS = CAM.filter((k, i) => i > 0 && k[0] - CAM[i - 1][0] < 0.01).map((k) => k[0]);
    const off = document.createElement("canvas");
    off.width = 1080; off.height = 1920;
    const octx = off.getContext("2d");
    function smear(t0, t1) {
      const r = (pw(CAM, t0, 3) + pw(CAM, t1, 3)) / 2;
      const ang = d3.geoDistance([pw(CAM, t0, 1), pw(CAM, t0, 2)], [pw(CAM, t1, 1), pw(CAM, t1, 2)]);
      return ang * r + Math.abs(pw(CAM, t1, 3) - pw(CAM, t0, 3)) + Math.abs(pw(CAM, t1, 5) - pw(CAM, t0, 5));
    }
    function draw(t) {
      let lo = t - SHUT / 2, hi = t + SHUT / 2;
      for (const c of CUTS) { if (c > lo && c <= t) lo = c; if (c > t && c < hi) hi = c - 1e-4; }
      const n = Math.min(10, Math.ceil(smear(lo, hi) / 2.5));
      if (n <= 1) globe(ctx, t);
      else {
        ctx.clearRect(0, 0, 1080, 1920);
        for (let i = 0; i < n; i++) {
          globe(octx, lo + ((hi - lo) * i) / (n - 1));
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(off, 0, 0);
        }
        ctx.globalAlpha = 1;
      }
      P.rotate([-pw(CAM, t, 1), -pw(CAM, t, 2)]).scale(pw(CAM, t, 3)).translate([pw(CAM, t, 4), pw(CAM, t, 5)]);
      const centre = [pw(CAM, t, 1), pw(CAM, t, 2)];
      LABS.forEach((l, i) => {
        const el = labEls[i], a = pw(l.a, t, 1);
        const front = d3.geoDistance(l.ll, centre) < Math.PI / 2 - 0.05;
        const xy = P(l.ll);
        el.style.transform = "translate(" + xy[0].toFixed(1) + "px, " + xy[1].toFixed(1) + "px)";
        el.style.opacity = front ? a.toFixed(3) : "0";
      });
    }
    const cam = { t: 0 };
    tl.fromTo(cam, { t: 0 }, { t: ${r2(S.endcard.start + XF)}, duration: ${r2(S.endcard.start + XF)}, ease: "none", immediateRender: false, onUpdate: () => draw(cam.t) }, 0);
    draw(0);
    window.__timelines["globe"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── 1 · HOOK ─────────────────────────────
// The Oculus headset (shot A), then a hard cut on "headset" to the Ghost Shark's waters: the
// globe turns to Australia, lit, with Sydney pinned (the Ghost Shark shot goes on top when it
// arrives). The question appears on the cut.
{
  const q = line("Why is the Oculus founder building AI underwater drones?");
  say("Oculus headset");
  const lab = say("The Oculus VR headset");
  const ocLogo = LOGO("oculus");
  files.hook = scene({
    id: "hook",
    fadeIn: false,
    style: `    .shot { position: absolute; inset: 0; overflow: hidden; }
    #hk-word { position: absolute; left: 0; right: 0; top: 470px; text-align: center; font-family: ${SERIF}; font-weight: 700; font-size: 196px; line-height: 1; letter-spacing: 0.06em; color: rgba(244, 241, 234, 0.07); }
    #hk-wlw { position: absolute; left: 90px; width: 900px; top: 520px; opacity: 0.08; }
    #hk-wordlogo { display: block; width: 100%; height: auto; }
    #hk-floor { position: absolute; left: 190px; width: 700px; top: 1080px; height: 90px; border-radius: 50%; background: radial-gradient(closest-side, rgba(5, 10, 20, 0.55), rgba(5, 10, 20, 0)); }
    #hk-oc { position: absolute; left: 70px; top: 520px; width: 940px; height: auto; }
    #hk-lab { position: absolute; left: 72px; right: 72px; top: 1236px; text-align: center; font-style: italic; font-size: 42px; color: rgba(244, 241, 234, 0.82); }
    #hk-gs { position: absolute; left: 0; top: 0; width: 1080px; height: 1180px; object-fit: cover; -webkit-mask-image: linear-gradient(to bottom, #000 72%, transparent 100%); mask-image: linear-gradient(to bottom, #000 72%, transparent 100%); }
    #hk-top { position: absolute; left: 0; right: 0; top: 0; height: 640px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.85), rgba(19, 33, 58, 0)); }
    #hk-fade { position: absolute; left: 0; right: 0; top: 1300px; bottom: 0; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.9) 30%, #13213a 60%); }
    #hk-q { position: absolute; left: 72px; right: 72px; top: 300px; font-weight: 700; font-size: 86px; line-height: 1.05; }
    #hk-s { position: absolute; left: 72px; right: 72px; top: 1420px; font-size: 40px; line-height: 1.25; color: rgba(244, 241, 234, 0.9); }
    .hk-row { display: flex; align-items: center; gap: 22px; height: 66px; }
    .hk-row .flag { flex: none; height: 40px; width: 80px; box-shadow: 0 0 0 1px rgba(244, 241, 234, 0.35); }
    #hk-and { height: 30px; width: auto; }`,
    body: `      <div id="hk-a" class="shot">
        ${ocLogo ? `<div id="hk-wlw">${logo("oculus", "hk-wordlogo", "Oculus")}</div>` : `<p id="hk-word">OCULUS</p>`}
        <div id="hk-floor"></div>
        ${img("oculus", "hk-oc", "Oculus Rift headset")}
        <p id="hk-lab" class="t">${esc(lab)}</p>
        <p class="credit" data-layout-ignore>${esc(PHOTO.oculus.corner)}</p>
      </div>
      <div id="hk-b" class="shot">
        ${img("ghost", "hk-gs", "Ghost Shark underwater drone")}
        <div id="hk-top" data-layout-allow-occlusion></div>
        <div id="hk-fade" data-layout-allow-occlusion></div>
        <h1 id="hk-q" class="t">${q}</h1>
        <div id="hk-s" class="t">
          <div id="hk-s1" class="hk-row">${flag("au", "hk-au", "Flag of Australia")}<p>${line("Ghost Shark, Australia's **US$1.1bn** order")}</p></div>
          <div id="hk-s2" class="hk-row">${logo("anduril", "hk-and", "Anduril")}<p>${words("valued at **$61bn**")}</p></div>
        </div>
        <p class="credit" data-layout-ignore>${esc(has("ghost") ? PHOTO.ghost.corner : "Map: Natural Earth")}</p>
      </div>`,
    js: [push("#hk-oc", 0, CUT, 1.0, 1.07, "50% 60%"), fadeIn("#hk-oc", 0, 0.45), fadeIn(["#hk-word", "#hk-wordlogo", "#hk-floor"], 0, 0.6), fadeIn("#hk-lab", 0.4, 0.5),
      `tl.set("#hk-b", { opacity: 0 }, 0);`,
      `tl.to("#hk-b", { opacity: 1, duration: 0.03, ease: "none" }, ${CUT});`,
      `tl.to("#hk-a", { opacity: 0, duration: 0.03, ease: "none" }, ${r2(CUT + 0.04)});`,
      has("ghost") ? push("#hk-gs", CUT, S.hook.dur + XF - CUT, 1.02, 1.08) : "",
      wordsIn("#hk-q", CUT + 0.02, 0.045), riseIn("#hk-s1", CUT + 0.3), riseIn("#hk-s2", CUT + 0.55)].join("\n    "),
  });
  say("Anduril, valued at $61bn");
}

// ───────────────────────────── 2 · THE FOUNDER ─────────────────────────────
// His photo (the only face in the reel) and a 2014 → March 2017 → 2017 rail. Under the rail, the
// sale (Oculus to Facebook, about $2bn), then Anduril and its $61bn; beside the photo, his name,
// then his exit in both versions, which stay up for the rest of the beat.
{
  say("The founder");
  const T = { name: w("founder", "Palmer"), oc: w("founder", "Oculus"), sold: w("founder", "2014"), y17: w("founder", "2017"), out: w("founder", "out"), says: w("founder", "says"), fb: w("founder", "Facebook", 2), months: w("founder", "Months"), co: w("founder", "co"), b61: w("founder", "billion") };
  const X = [190, 540, 890], Y = 960;
  const STEP = [T.sold - 0.9, T.y17 - 0.1, T.months - 0.05];
  const yrs = ["2014", "March 2017", "2017"];
  say("Out in March 2017");
  // Facebook has been Meta since October 2021: its logo now is Meta's (the client's note on cut 2).
  // The line under it still says Facebook, as the brief does.
  const fbLogo = LOGO("meta"), ocLogo = LOGO("oculus");
  const odo2 = odometer("fo-2bn", "$2bn", T.sold - 0.4, T.sold + 0.5, 96);
  const odo61 = odometer("fo-61", "$61bn", T.co - 0.2, T.b61 - 0.2, 120);
  say("about $2bn"); say("valued at $61bn");
  files.founder = scene({
    id: "founder",
    style: `    #fo-pic { position: absolute; left: 500px; top: 236px; width: 560px; height: auto; }
    #fo-lab { position: absolute; left: 72px; top: 330px; }
    #fo-name { position: absolute; left: 72px; top: 470px; width: 420px; }
    #fo-n1 { font-weight: 700; font-size: 80px; line-height: 1.0; }
    #fo-n2 { margin-top: 16px; font-size: 44px; line-height: 1.15; color: rgba(244, 241, 234, 0.88); }
    #fo-exit { position: absolute; left: 72px; top: 410px; width: 420px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #fo-out { font-weight: 700; font-size: 48px; line-height: 1.05; }
    .qt { position: relative; margin-top: 34px; padding-left: 26px; }
    .qt-rule { position: absolute; left: 0; top: 4px; bottom: 4px; width: 3px; background: var(--color-brass, #b8873b); }
    .qt-who { font-weight: 700; font-size: 28px; line-height: 1; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(244, 241, 234, 0.7); }
    .qt-q { margin-top: 12px; font-size: 38px; line-height: 1.2; }
    #fo-rail { position: absolute; left: ${X[0]}px; width: ${X[2] - X[0]}px; top: ${Y - 2}px; height: 4px; background: rgba(244, 241, 234, 0.3); }
    .fo-dot { position: absolute; top: ${Y - 13}px; width: 26px; height: 26px; margin-left: -13px; border-radius: 50%; background: var(--color-cream, #f4f1ea); box-shadow: 0 0 0 5px #13213a; }
    .fo-yr { position: absolute; top: ${Y + 30}px; width: 300px; margin-left: -150px; text-align: center; font-family: ${SERIF}; font-weight: 700; font-size: 44px; line-height: 1; color: var(--color-gold, #d9a955); }
    .fo-p { position: absolute; left: 72px; right: 72px; top: 1086px; text-align: center; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #fo-p1 .row { display: flex; align-items: center; justify-content: center; gap: 34px; height: 90px; }
    #fo-p1 .lg { height: 56px; width: auto; }
    #fo-p1 .wd { font-weight: 700; font-size: 60px; line-height: 1; }
    #fo-p1 .arr { font-size: 52px; color: rgba(244, 241, 234, 0.7); }
    .fo-p .sub { margin-top: 20px; font-size: 40px; line-height: 1.2; }
    .fo-p .big { margin-top: 6px; font-weight: 700; color: var(--color-gold, #d9a955); }
    .fo-p .pre { font-size: 44px; font-weight: 400; color: rgba(244, 241, 234, 0.85); margin-right: 14px; vertical-align: 30px; }
    #fo-and { height: 74px; width: auto; }`,
    body: `      ${img("luckey", "fo-pic", "Palmer Luckey")}
      <p id="fo-lab" class="k">The founder</p>
      <div id="fo-name" class="t"><p id="fo-n1">${words("Palmer Luckey")}</p><p id="fo-n2">${line("created Oculus")}</p></div>
      <div id="fo-exit">
        <p id="fo-out">${words("Out in **March 2017**")}</p>
        <div id="fo-q1" class="qt"><div class="qt-rule"></div><p class="qt-who">${esc(say("Luckey"))}</p><p class="qt-q">${line('Facebook "fired me"')}</p></div>
        <div id="fo-q2" class="qt"><div class="qt-rule"></div><p class="qt-who">${esc(say("Facebook (2018)"))}</p><p class="qt-q">${line('his departure "was not due to his political views"')}</p></div>
      </div>
      <div id="fo-rail"></div>
${X.map((x, i) => `      <div id="fo-d${i}" class="fo-dot" style="left:${x}px"></div><p id="fo-y${i}" class="fo-yr" style="left:${x}px">${esc(yrs[i])}</p>`).join("\n")}
      <div id="fo-p1" class="fo-p">
        <div class="row">${ocLogo ? logo("oculus", "fo-oc", "Oculus", "lg") : `<span class="wd">Oculus</span>`}<span class="arr">${ARROW}</span>${fbLogo ? logo("meta", "fo-meta", "Meta (Facebook)", "lg") : `<span class="wd">Facebook</span>`}</div>
        <p class="sub">${line("Sold to Facebook in **2014**")}</p>
        <p class="big"><span class="pre">about</span>${odo2.html}</p>
      </div>
      <div id="fo-p3" class="fo-p">
        ${logo("anduril", "fo-and", "Anduril") || `<p class="wd" style="font-weight:700;font-size:72px">Anduril</p>`}
        <p class="sub">${line("co-founded the same year")}</p>
        <p class="big"><span class="pre">valued at</span>${odo61.html}</p>
      </div>
      <p class="credit" id="fo-credit" data-layout-ignore>${esc(PHOTO.luckey.corner)}</p>`,
    js: [fadeIn("#fo-pic", 0.05, 0.7), push("#fo-pic", 0, S.founder.dur + XF, 1.0, 1.04, "60% 30%"),
      fadeIn("#fo-lab", 0.1, 0.5), fadeIn("#fo-credit", 0.3, 0.5),
      wordsIn("#fo-n1", T.name - 0.1), wordsIn("#fo-n2", T.name + 0.45),
      fadeOut("#fo-name", T.out - 0.55, 0.45),
      `tl.set(["#fo-out", "#fo-q1", "#fo-q2"], { opacity: 0 }, 0);`,
      riseIn("#fo-out", T.out - 0.05, 0.5), riseIn("#fo-q1", T.says - 0.15, 0.55), riseIn("#fo-q2", T.fb - 0.15, 0.55),
      growX("#fo-rail", STEP[0] - 0.2, 1.4),
      `tl.set([".fo-dot", ".fo-yr"], { opacity: 0 }, 0);`,
      ...STEP.flatMap((s, i) => [fadeIn(`#fo-d${i}`, s, 0.45), riseIn(`#fo-y${i}`, s + 0.05, 0.5)]),
      // the year being told is gold, the others step back
      `tl.to(["#fo-y0", "#fo-d0"], { opacity: 0.45, duration: 0.5, ease: "sine.inOut" }, ${r2(STEP[1])});`,
      `tl.to(["#fo-y1", "#fo-d1"], { opacity: 0.45, duration: 0.5, ease: "sine.inOut" }, ${r2(STEP[2])});`,
      `tl.set("#fo-p3", { opacity: 0 }, 0);`,
      fadeIn("#fo-p1", STEP[0], 0.55), odo2.js,
      fadeOut("#fo-p1", STEP[2] - 0.35, 0.45), fadeIn("#fo-p3", STEP[2] + 0.1, 0.5), odo61.js].join("\n    "),
  });
}

// ───────────────────────────── 4 · LATTICE ─────────────────────────────
// The real Lattice screen (US Air Force photo) at the top; below, three photos for what it links
// (a sensor tower, a drone, a weapon), joined by one gold line as each word is said. On "The US
// Army" the deal takes the title's place, rolled in on an odometer, and the photos give way to the
// globe, where the United States lights up.
{
  say("Lattice");
  const T = { core: w("lattice", "Lattice"), link: w("lattice", "linking"), sens: w("lattice", "sensors"), dr: w("lattice", "drones"), wp: w("lattice", "weapons"), army: w("lattice", "The"), b20: w("lattice", "billion") };
  const TILES = [["sentry", "sensors", "Anduril sentry tower", T.sens], ["ghostx", "drones", "Anduril Ghost-X drone", T.dr], ["roadrunner", "weapons", "Anduril Roadrunner", T.wp]];
  const odo20 = odometer("la-20", "$20bn", T.army + 0.1, T.army + 1.3, 150);
  say("up to $20bn"); say("(March 2026)");
  const TX = [72, 394, 716], TW = 292;
  const tiles = TILES.every(([k]) => has(k));
  // The three tiles are credited with the Lattice photo, in the same corner line.
  const credits = tiles
    ? `Photos: ${[has("lattice") && "Lattice screen, Daniel Hernandez, US Air Force, public domain", ...TILES.map(([k]) => PHOTO[k].corner)].filter(Boolean).join("; ")} (all cropped and toned) · Map: Natural Earth`
    : [has("lattice") && PHOTO.lattice.corner, "Map: Natural Earth"].filter(Boolean).join(" · ");
  files.lattice = scene({
    id: "lattice",
    style: `    #la-band { top: 200px; height: 600px; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 62%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 62%, transparent 100%); }
    #la-h { position: absolute; left: 72px; top: 690px; font-weight: 700; font-size: 116px; line-height: 1; }
    #la-sub { position: absolute; left: 72px; right: 72px; top: 830px; font-size: 46px; line-height: 1.18; }
    #la-bus { position: absolute; left: ${TX[0] + TW / 2}px; width: ${TX[2] - TX[0]}px; top: 1000px; height: 3px; background: var(--color-gold, #d9a955); }
    .la-drop { position: absolute; top: 1000px; width: 3px; height: 30px; margin-left: -1px; background: var(--color-gold, #d9a955); }
    .la-tile { position: absolute; top: 1030px; width: ${TW}px; height: 220px; overflow: hidden; background: #1a2b49; }
    .la-tile img { width: 100%; height: 100%; object-fit: cover; }
    .la-tl.is-word { top: 1060px; font-weight: 700; font-size: 48px; }
    .la-tl { position: absolute; top: 1266px; width: ${TW}px; text-align: center; font-family: ${SERIF}; font-size: 38px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #la-deal { position: absolute; left: 72px; right: 72px; top: 660px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #la-d1 { display: flex; align-items: center; gap: 20px; font-size: 44px; line-height: 1.2; }
    #la-d1 .flag { flex: none; height: 44px; width: 84px; }
    #la-d2 { margin-top: 14px; font-size: 44px; line-height: 1; }
    #la-d2 .up { vertical-align: 46px; margin-right: 16px; color: rgba(244, 241, 234, 0.88); }
    #la-d2 .when { vertical-align: 46px; margin-left: 16px; color: rgba(244, 241, 234, 0.88); }
    #la-d2 .odo { font-weight: 700; color: var(--color-gold, #d9a955); }`,
    body: `      <div id="la-band" class="band">${img("lattice", "la-img", "Lattice software on a screen")}</div>
      <div id="la-top">
        <h1 id="la-h" class="t">${words("Lattice")}</h1>
        <p id="la-sub" class="t">${line("AI software linking sensors, drones and weapons")}</p>
      </div>
      <div id="la-links">
        <div id="la-bus"></div>
${TILES.map(([k, lab, alt], i) => `        <div id="la-dr${i}" class="la-drop" style="left:${TX[i] + TW / 2}px"></div>
        ${tiles ? `<div id="la-t${i}" class="la-tile" style="left:${TX[i]}px">${img(k, `la-i${i}`, alt)}</div>` : ""}
        <p id="la-l${i}" class="la-tl${tiles ? "" : " is-word"}" style="left:${TX[i]}px">${esc(say(lab))}</p>`).join("\n")}
      </div>
      <div id="la-deal">
        <p id="la-d1">${flag("us", "la-us", "Flag of the United States")}<span>${line("US Army agreement:")}</span></p>
        <p id="la-d2"><span class="up">up to</span>${odo20.html}<span class="when">(March 2026)</span></p>
      </div>
      <p class="credit" data-layout-ignore>${esc(credits)}</p>`,
    js: [fadeIn("#la-band", 0.05, 0.8), has("lattice") ? push("#la-img", 0, S.lattice.dur + XF, 1.0, 1.07, "50% 40%") : "",
      wordsIn("#la-h", T.core - 0.25, 0.05), wordsIn("#la-sub", T.core + 0.3, 0.03),
      growX("#la-bus", T.link - 0.1, 1.3),
      `tl.set(".la-drop, .la-tile, .la-tl", { opacity: 0 }, 0);`,
      ...TILES.flatMap(([k, , , at], i) => [`tl.fromTo("#la-dr${i}", { opacity: 0, scaleY: 0, transformOrigin: "50% 0%" }, { opacity: 1, scaleY: 1, duration: 0.45, ease: "sine.inOut" }, ${r2(at - 0.2)});`,
        tiles ? `tl.fromTo("#la-t${i}", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, ${r2(at - 0.15)});` : "",
        tiles ? push(`#la-i${i}`, at - 0.15, S.lattice.dur - at + XF, 1.0, 1.06) : "", fadeIn(`#la-l${i}`, at - 0.05, 0.45)]),
      fadeOut("#la-top", T.army - 0.4, 0.45),
      `tl.set("#la-deal", { opacity: 0 }, 0);`,
      fadeIn("#la-deal", T.army - 0.05, 0.5), odo20.js,
      fadeOut("#la-links", T.army + 1.1, 0.6)].join("\n    "),
  });
}

// ───────────────────────────── 5 · THE HARDWARE ─────────────────────────────
// The three products, one line each, on the voice's words; the Fury itself (US Air Force photo)
// comes in across the top on "fighter drones". Below, the globe turns from Australia (Ghost Shark)
// to the Atlantic: the US lit, the Rheinmetall line to Germany and the two US factories (their
// labels are drawn on the globe, see LABS).
{
  say("The hardware");
  const T = { gs: w("hardware", "Underwater"), fury: w("hardware", "fighter"), cr: w("hardware", "cruise") };
  const rows = [
    ["Ghost Shark", "underwater drones (Australia, **US$1.1bn**)", T.gs],
    ["Fury", "fighter drone (US Air Force)", T.fury],
    ["Barracuda", "cruise missiles", T.cr],
  ];
  rows.forEach(([n, d]) => say(`${n} ${d.replace(/\*\*/g, "")}`));
  const credits = [has("fury") && PHOTO.fury.corner, "Map: Natural Earth"].filter(Boolean).join(" · ");
  files.hardware = scene({
    id: "hardware",
    style: `    #hw-band { top: 240px; height: 500px; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 8%, #000 76%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 8%, #000 76%, transparent 100%); }
    #hw-band img { object-position: 50% 45%; }
    #hw-lab { position: absolute; left: 72px; top: 744px; }
    #hw-shade { position: absolute; left: 0; right: 0; top: 700px; height: 380px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.9) 0%, rgba(19, 33, 58, 0.86) 68%, rgba(19, 33, 58, 0) 100%); }
    .hw-row { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .hw-n { font-weight: 700; font-size: 44px; line-height: 1; }
    .hw-d { margin-left: 14px; font-size: 34px; line-height: 1; color: rgba(244, 241, 234, 0.9); }`,
    body: `      <div id="hw-shade" data-layout-allow-occlusion></div>
      <div id="hw-band" class="band">${img("fury", "hw-img", "YFQ-44A Fury")}</div>
      <p id="hw-lab" class="k">The hardware</p>
${rows.map(([n, d], i) => `      <p id="hw-r${i}" class="hw-row" style="top:${796 + i * 62}px"><span class="hw-n">${words(n)}</span> <span class="hw-d">${words(d)}</span></p>`).join("\n")}
      <p class="credit" data-layout-ignore>${esc(credits)}</p>`,
    js: [fadeIn("#hw-lab", 0.1, 0.5),
      `tl.set("#hw-band", { opacity: 0 }, 0);`,
      has("fury") ? fadeIn("#hw-band", T.fury - 0.45, 0.7) : "", has("fury") ? push("#hw-img", T.fury - 0.45, S.hardware.dur - T.fury + 0.45 + XF, 1.0, 1.05) : "",
      ...rows.map(([, , at], i) => riseIn(`#hw-r${i}`, at - 0.12, 0.55))].join("\n    "),
  });
  say("Factories"); say("Europe");
}

// ───────────────────────────── 6 · THE MONEY ─────────────────────────────
// Two column charts, to scale within each (revenue; valuation), the gold column's figure rolling
// in on an odometer; then "If it lists, watch:" over the Pentagon, its three lines lighting up on
// the voice's three words.
{
  say("The money");
  const T = { rev: w("money", "Revenue"), dbl: w("money", "doubled"), b22: w("money", "billion"), y25: w("money", "2025"), luck: w("money", "Lucky"), watch: w("money", "Watch"), p1: w("money", "profits"), p2: w("money", "dependence"), p3: w("money", "price") };
  T.swap = r2(T.watch - 0.6);
  say("Revenue"); say("Valuation"); say("2024"); say("2025");
  const BASE = 1110, HMAX = 500;
  const REV = [{ n: "2024", v: 1.0, l: "about $1bn", at: T.rev }, { n: "2025", v: 2.2, l: "$2.2bn", gold: true, at: T.dbl }];
  const VAL = [{ n: say("Aug 2024"), v: 14, l: "$14bn", at: T.y25 - 0.4 }, { n: say("Jun 2025"), v: 30.5, l: "$30.5bn", at: T.y25 + 0.1 }, { n: say("May 2026"), v: 61, l: "$61bn", gold: true, at: T.y25 + 0.6 }];
  [...REV, ...VAL].forEach((r) => say(r.l));
  const odo22 = odometer("mo-22", "$2.2bn", T.dbl, T.b22 + 0.1, 64);
  const col = (id, r, x, wd, vmax, i) => {
    const h = r2((r.v / vmax) * HMAX);
    return `        <div id="${id}-c${i}" class="mc-col${r.gold ? " is-hi" : ""}" style="left:${x}px; width:${wd}px; top:${BASE - h}px; height:${h}px"></div>
        <p id="${id}-v${i}" class="mc-v${r.gold ? " is-hi" : ""}" style="left:${x - 60}px; width:${wd + 120}px; top:${BASE - h - (r.gold ? 84 : 58)}px">${id === "mo-rev" && r.gold ? odo22.html : esc(r.l)}</p>
        <p id="${id}-n${i}" class="mc-n" style="left:${x - 40}px; width:${wd + 80}px; top:${BASE + 18}px">${esc(r.n)}</p>`;
  };
  const WATCH = ["profits, in its first audited accounts", "how much depends on the US government", "the share price vs the **$61bn** private valuation"];
  WATCH.forEach((x, i) => say(`${i + 1}. ${x.replace(/\*\*/g, "")}`));
  const SMALL = ['No IPO filing yet; Luckey: IPO "in the next few years"', "Talks at about $100bn reported by Reuters, not confirmed", "Not investment advice"].map(say);
  files.money = scene({
    id: "money",
    style: `    #mo-lab { position: absolute; left: 72px; top: 318px; }
    .mc-t { position: absolute; top: 400px; font-family: ${SERIF}; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.7); }
    #mo-base { position: absolute; left: 72px; right: 72px; top: ${BASE}px; height: 2px; background: rgba(244, 241, 234, 0.4); }
    #mo-sep { position: absolute; left: 539px; top: 400px; width: 2px; height: ${BASE - 400}px; background: rgba(244, 241, 234, 0.16); }
    .mc-col { position: absolute; background: rgba(244, 241, 234, 0.5); }
    .mc-col.is-hi { background: var(--color-gold, #d9a955); }
    .mc-v { position: absolute; text-align: center; font-family: ${SERIF}; font-weight: 700; font-size: 38px; line-height: 1.1; color: var(--color-cream, #f4f1ea); }
    .mc-v.is-hi { font-size: 64px; color: var(--color-gold, #d9a955); }
    .mc-n { position: absolute; text-align: center; font-family: ${SERIF}; font-size: 30px; line-height: 1.1; color: rgba(244, 241, 234, 0.82); }
    #mo-ipo { position: absolute; left: 72px; right: 72px; top: 1216px; font-size: 36px; line-height: 1.3; color: rgba(244, 241, 234, 0.88); }
    #mo-band { top: 190px; height: 660px; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 56%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 56%, transparent 100%); }
    #mo-shade { position: absolute; left: 0; right: 0; top: 520px; height: 320px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.7) 60%, rgba(19, 33, 58, 0.7) 100%); }
    #mw-h { position: absolute; left: 72px; top: 690px; font-weight: 700; font-size: 84px; line-height: 1; }
    .mw-row { position: absolute; left: 72px; right: 72px; display: flex; gap: 26px; align-items: flex-start; font-family: ${SERIF}; }
    .mw-num { flex: none; width: 64px; font-weight: 700; font-size: 84px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    .mw-txt { font-size: 42px; line-height: 1.2; color: var(--color-cream, #f4f1ea); opacity: 0.5; }
    #mo-small { position: absolute; left: 72px; right: 72px; top: 1300px; font-family: ${SERIF}; font-size: 30px; line-height: 1.3; color: rgba(244, 241, 234, 0.8); }`,
    body: `      <p id="mo-lab" class="k">The money</p>
      <div id="mo-a">
        <p id="mo-tr" class="mc-t" style="left:72px">Revenue</p>
        <p id="mo-tv" class="mc-t" style="left:580px">Valuation</p>
        <div id="mo-sep"></div>
${REV.map((r, i) => col("mo-rev", r, [120, 320][i], 150, 2.2, i)).join("\n")}
${VAL.map((r, i) => col("mo-val", r, [600, 742, 884][i], 112, 61, i)).join("\n")}
        <div id="mo-base"></div>
        <p id="mo-ipo" class="t">${words(SMALL[0])}</p>
      </div>
      <div id="mo-b">
        <div id="mo-band" class="band">${img("pentagon", "mo-img", "The Pentagon")}</div>
        <div id="mo-shade" data-layout-allow-occlusion></div>
        <h2 id="mw-h" class="t">${words("If it lists, watch:")}</h2>
${WATCH.map((x, i) => `        <div id="mw-r${i}" class="mw-row" style="top:${830 + i * 150}px"><p class="mw-num">${i + 1}</p><p id="mw-t${i}" class="mw-txt">${words(x)}</p></div>`).join("\n")}
        <div id="mo-small"><p>${esc(SMALL[1])}</p><p>${esc(SMALL[2])}</p></div>
        ${has("pentagon") ? `<p class="credit" data-layout-ignore>${esc(PHOTO.pentagon.corner)}</p>` : ""}
      </div>`,
    js: [fadeIn("#mo-lab", 0.1, 0.5), fadeIn(["#mo-tr", "#mo-tv", "#mo-base", "#mo-sep"], 0.1, 0.5),
      `tl.set(".mc-col, .mc-v, .mc-n", { opacity: 0 }, 0);`,
      ...[...REV.map((r, i) => ["mo-rev", r, i]), ...VAL.map((r, i) => ["mo-val", r, i])].flatMap(([id, r, i]) => [
        `tl.set("#${id}-c${i}", { opacity: 1 }, ${r2(r.at - 0.1)});`, growY(`#${id}-c${i}`, r.at - 0.1, r.gold ? 1.0 : 0.8),
        fadeIn(`#${id}-n${i}`, r.at - 0.1, 0.45), riseIn(`#${id}-v${i}`, r.at + (r.gold ? 0.1 : 0.4), 0.5)]),
      odo22.js,
      wordsIn("#mo-ipo", T.luck - 0.65, 0.03),
      fadeOut("#mo-a", T.swap, 0.5), fadeOut("#mo-lab", T.swap, 0.5),
      `tl.set("#mo-b", { opacity: 0 }, 0);`,
      fadeIn("#mo-b", T.swap + 0.3, 0.6), has("pentagon") ? push("#mo-img", T.swap + 0.3, S.money.dur - T.swap + XF, 1.0, 1.06) : "",
      wordsIn("#mw-h", T.swap + 0.4, 0.04),
      ...WATCH.map((_, i) => riseIn(`#mw-r${i}`, T.swap + 0.6 + i * 0.14, 0.5)),
      fadeIn("#mo-small", T.swap + 1.0, 0.5),
      ...[T.p1, T.p2, T.p3].map((t0) => r2(t0 - 0.1)).flatMap((t0, i) => [`tl.to("#mw-t${i}", { opacity: 1, duration: 0.45, ease: "sine.inOut" }, ${t0});`])].join("\n    "),
  });
}

// ───────────────────────────── 7 · CRITICS ─────────────────────────────
// The two sides in the same layout: the grey "Critics say" strip and the gold strip of the reply,
// each under a large quotation mark, with the company's logo, faint and large, behind (no photo
// here: a picture of any one product beside "crashes and test failures" would point at it). The
// globe turns slowly below.
{
  const T = { cr: w("critics", "Critics"), ceo: w("critics", "CEO") };
  const A = line("Drone crashes and test failures, reported in **late 2025**");
  const B = line('Traditional rivals are "fighting dirty"');
  files.critics = scene({
    id: "critics",
    style: `    #cs-wm { position: absolute; left: 70px; top: 330px; width: 940px; height: auto; opacity: 0; }
    .cs { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; }
    .cs-m { position: absolute; right: -10px; top: -120px; font-family: ${SERIF}; font-weight: 700; font-size: 300px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .cs-k { position: relative; display: inline-block; padding: 10px 18px 8px; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.12em; text-transform: uppercase; }
    #cs-ak { background: ${GREY}; color: var(--color-navy, #13213a); }
    #cs-bk { background: var(--color-gold, #d9a955); color: var(--color-navy, #13213a); }
    .cs-t { position: relative; margin-top: 26px; font-size: 62px; line-height: 1.14; color: var(--color-cream, #f4f1ea); }
    #cs-rule { position: absolute; left: 72px; right: 72px; top: 900px; height: 2px; background: rgba(244, 241, 234, 0.25); }`,
    body: `      ${logo("anduril", "cs-wm", "Anduril")}
      <div id="cs-a" class="cs" style="top:590px"><p class="cs-m" data-layout-ignore>“</p><p id="cs-ak" class="cs-k">${esc(say("Critics say"))}</p><p id="cs-at" class="cs-t">${A}</p></div>
      <div id="cs-rule"></div>
      <div id="cs-b" class="cs" style="top:950px"><p class="cs-m" data-layout-ignore>“</p><p id="cs-bk" class="cs-k">${esc(curly(say("Anduril's CEO says")))}</p><p id="cs-bt" class="cs-t">${B}</p></div>`,
    js: [`tl.to("#cs-wm", { opacity: 0.06, duration: 0.8, ease: "sine.inOut" }, 0.1);`,
      `tl.fromTo("#cs-wm", { x: 0 }, { x: -30, duration: ${r2(S.critics.dur + XF)}, ease: "none" }, 0);`,
      `tl.set(["#cs-a .cs-m", "#cs-b .cs-m"], { opacity: 0 }, 0);`,
      `tl.to("#cs-a .cs-m", { opacity: 0.1, duration: 0.6, ease: "sine.inOut" }, ${r2(T.cr - 0.3)});`,
      fadeIn("#cs-ak", T.cr - 0.15, 0.45), wordsIn("#cs-at", T.cr + 0.05, 0.035),
      growX("#cs-rule", T.ceo - 0.6, 0.7),
      `tl.to("#cs-b .cs-m", { opacity: 0.1, duration: 0.6, ease: "sine.inOut" }, ${r2(T.ceo - 0.3)});`,
      fadeIn("#cs-bk", T.ceo - 0.2, 0.45), wordsIn("#cs-bt", T.ceo, 0.045)].join("\n    "),
  });
}

// ───────────────────────────── 8 · THE NAMES ─────────────────────────────
// Hobbiton at the top (when it's on disk); on "The Lord of the Rings" the Eye of Sauron (the
// client's GIF, from GIPHY) comes in over it and stays to the end. The two logos with their
// Tolkien meanings on the voice's words, the partnership, then Erebor.
{
  say("The names");
  const T = { name: w("names", "name"), ar: w("names", "Aragorn's"), lord: w("names", "Lord"), pa: w("names", "Palantir's"), to: w("names", "Tolkien's") };
  // The GIF (15 frames, 2.55 s, looping) is made into a 30 fps clip of three loops, 1080 px wide.
  const eye = has("eye"), eyeAt = T.lord - 0.35;
  if (eye) used.add("eye");
  const anLogo = logo("anduril", "nm-lg-a", "Anduril", "nm-lg"), paLogo = logo("palantir", "nm-lg-p", "Palantir", "nm-lg");
  const NAMES = [
    ["a", anLogo || `<p class="nm-w">Anduril</p>`, line('Aragorn\'s sword, "Flame of the West"'), T.ar - 0.15],
    ["p", paLogo || `<p class="nm-w">Palantir</p>`, line("Tolkien's seeing stones, AI software for the Pentagon"), T.pa - 0.15],
  ];
  say("Anduril"); say("Palantir"); say("Erebor");
  files.names = scene({
    id: "names",
    style: `    #nm-band { top: 200px; height: 720px; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 66%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 66%, transparent 100%); }
    #nm-eye { top: 200px; height: 720px; opacity: 0; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 66%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 66%, transparent 100%); }
    #nm-eyew { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    #nm-vid { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
    #nm-cr2 { opacity: 0; }
    #nm-shade { position: absolute; left: 0; right: 0; top: 640px; height: 300px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.75) 70%); }
    #nm-lab { position: absolute; left: 72px; top: ${has("tolkien") ? 760 : 318}px; }
    .nm { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; }
    .nm-lg { height: 58px; width: auto; display: block; }
    .nm-w { font-weight: 700; font-size: 72px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .nm-m { margin-top: 18px; font-size: 44px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    #nm-p { position: absolute; left: 72px; right: 72px; top: ${has("tolkien") ? 1180 : 1120}px; font-size: 38px; color: rgba(244, 241, 234, 0.9); }
    #nm-e { position: absolute; left: 72px; right: 72px; top: ${has("tolkien") ? 1248 : 1200}px; font-family: ${SERIF}; }
    #nm-e .nm-w { font-size: 54px; }
    #nm-e .nm-m { margin-top: 8px; font-size: 34px; color: rgba(244, 241, 234, 0.86); }`,
    body: `      <div id="nm-band" class="band">${img("tolkien", "nm-img", "Tolkien")}</div>
      ${eye ? `<div id="nm-eye" class="band"><div id="nm-eyew"><video id="nm-vid" class="clip" src="${PHOTO.eye.src}" data-start="${r2(eyeAt)}" data-duration="${r2(S.names.dur + XF - eyeAt)}" data-hf-media-start-basis="local" muted playsinline></video></div></div>` : ""}
      ${has("tolkien") ? `<div id="nm-shade" data-layout-allow-occlusion></div>` : ""}
      <p id="nm-lab" class="k">The names</p>
${NAMES.map(([k, lg, m], i) => `      <div id="nm-${k}" class="nm" style="top:${has("tolkien") ? 820 + i * 165 : 520 + i * 260}px">${lg}<p id="nm-${k}m" class="nm-m">${m}</p></div>`).join("\n")}
      <p id="nm-p" class="t">${line("Partners since **December 2024**")}</p>
      <div id="nm-e"><p class="nm-w">Erebor</p><p id="nm-em" class="nm-m">${line("Luckey's new bank")} <span class="w">·</span> ${line("the Lonely Mountain in The Hobbit")}</p></div>
      ${has("tolkien") && PHOTO.tolkien.corner ? `<p id="nm-cr1" class="credit" data-layout-ignore>${esc(PHOTO.tolkien.corner)}</p>` : ""}
      ${eye ? `<p id="nm-cr2" class="credit" data-layout-ignore>${esc(PHOTO.eye.corner)}</p>` : ""}`,
    js: [fadeIn("#nm-band", 0.05, 0.8), has("tolkien") ? push("#nm-img", 0, S.names.dur + XF, 1.0, 1.06) : "", fadeIn("#nm-lab", 0.1, 0.5),
      ...NAMES.flatMap(([k, , , at]) => [blurIn(`#nm-${k} .nm-lg, #nm-${k} .nm-w`, at), wordsIn(`#nm-${k}m`, at + 0.25, 0.03)]),
      wordsIn("#nm-p", T.pa + 0.3, 0.04),
      blurIn("#nm-e .nm-w", T.to - 0.3), wordsIn("#nm-em", T.to - 0.1, 0.03),
      eye ? fadeIn("#nm-eye", eyeAt, 0.7) : "", eye ? push("#nm-eyew", eyeAt, S.names.dur + XF - eyeAt, 1.0, 1.05, "50% 30%") : "",
      eye && has("tolkien") ? fadeOut("#nm-cr1", eyeAt, 0.45) : "", eye ? fadeIn("#nm-cr2", eyeAt + 0.2, 0.5) : ""].join("\n    "),
  });
}

// ───────────────────────────── 9 · OPEN QUESTION ─────────────────────────────
// Near black, as the brief asks, with the globe turning faintly behind; the two questions one
// after the other.
{
  const T = { q1: w("question", "Is"), q2: w("question", "And") };
  files.question = scene({
    id: "question",
    bg: "rgba(0, 0, 0, 0.86)",
    style: `    #qu-lab { position: absolute; left: 72px; top: 420px; }
    #qu-1, #qu-2 { position: absolute; left: 72px; right: 72px; font-weight: 700; font-size: 86px; line-height: 1.07; }
    #qu-c { position: absolute; left: 72px; right: 72px; top: 1250px; font-style: italic; font-size: 42px; color: rgba(244, 241, 234, 0.8); }`,
    body: `      <p id="qu-lab" class="k">${esc(say("Open question"))}</p>
      <p id="qu-1" class="t" style="top:520px">${line("Is AI defence the next tech boom?")}</p>
      <p id="qu-2" class="t" style="top:850px">${line("And why does it keep borrowing from Tolkien?")}</p>
      <p id="qu-c" class="t">${line("Tell us in the comments")}</p>`,
    js: [fadeIn("#qu-lab", 0.1, 0.5), wordsIn("#qu-1", T.q1, 0.05), wordsIn("#qu-2", T.q2, 0.05), fadeIn("#qu-c", r2(T.q2 + 0.6), 0.5)].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
{
  const SOURCES = say("Sources: TechCrunch, Reuters, WSJ, Semafor, Rheinmetall"), DATE = say("Information as of 10 December 2026");
  const photos = [...used].map((k) => PHOTO[k].end).filter(Boolean);
  const CREDITS = [`Photos: ${photos.join("; ")}`, ...(used.has("eye") ? ["GIF: the Eye of Sauron, The Lord of the Rings films (New Line Cinema), via GIPHY"] : []), `Map: Natural Earth · Logos: ${[...logosUsed].join(", ")}`];
  files.endcard = scene({
    id: "endcard",
    fadeIn: false,
    fadeOut: false,
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 600px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); font-family: ${SERIF}; }
    #ec-logo { width: 500px; height: auto; }
    #ec-slogan { margin-top: 36px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 40px 0 36px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 42px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 72px; right: 72px; bottom: 262px; text-align: center; color: #5a5446; font-family: ${SERIF}; font-size: 24px; line-height: 1.32; }
    #ec-small p + p { margin-top: 8px; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; font-size: 28px; }`,
    body: `      <div id="ec-ground"></div>
      <div id="ec-stack">
        <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
        <p id="ec-slogan">Ceteris · All else is never equal</p>
        <div id="ec-rule"></div>
        <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
      </div>
      <!-- Sources and credits are reference text, read by pausing (the house end card), so the
           reading-time check is waived here (data-layout-ignore). -->
      <div id="ec-small" data-layout-ignore>
        <p id="ec-sources">${esc(SOURCES)}</p>
        <p id="ec-date">${esc(DATE)}</p>
${CREDITS.map((c, i) => `        <p id="ec-credits${i}">${esc(c)}</p>`).join("\n")}
      </div>`,
    js: [`tl.fromTo("#ec-ground", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power2.inOut" }, 0);`,
      `tl.set(["#ec-logo", "#ec-slogan", "#ec-cta", "#ec-small"], { opacity: 0 }, 0);`,
      blurIn("#ec-logo", 0.2), fadeIn(["#ec-slogan", "#ec-cta"], 0.12, 0.45),
      `tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "sine.inOut" }, 0.5);`,
      fadeIn("#ec-small", 0.45, 0.5)].join("\n    "),
  });
}

// ───────────────────────────── CAPTIONS: the voice, word by word, lower third ─────────────────────────────
// The text is the script as read, in the brief's spelling ("Anduril", "Luckey", "defence"); each
// word's time comes from Whisper's, matched by a sequence alignment. The hook's question and the
// open question are on screen in full, so captions run from line 2 to line 8.
const CAPS = {
  2: "Palmer Luckey sold Oculus to Facebook in 2014. By 2017 he was out. He says he was fired over his politics; Facebook said it wasn't. Months later, he co-founded Anduril, now valued at $61 billion.",
  4: "Its core is Lattice, AI software linking sensors, drones and weapons. The US Army signed a deal worth up to $20 billion.",
  5: "Underwater drones, but also fighter drones and cruise missiles, built in its own factories.",
  6: "Revenue doubled to $2.2 billion in 2025, and Luckey says an IPO is coming in the next few years. Watch three things: profits, dependence on the Pentagon, and the price.",
  7: "Critics point to test failures last year; its CEO says rivals are fighting dirty.",
  8: "Its name comes from Aragorn's sword in The Lord of the Rings. Palantir's comes from Tolkien's seeing stones.",
};
for (const c of Object.values(CAPS)) if (BANNED.test(c)) throw new Error(`banned word in captions: ${c}`);
const nrm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
function vwords(n) {
  const out = [];
  for (const x of vo(n).words) {
    const tx = x.text.trim();
    if (out.length && /^[-'.]/.test(tx)) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + tx, end: x.end };
    else out.push({ text: tx, start: x.start, end: x.end });
  }
  return out;
}
function align(n, text) {
  const A = text.split(/\s+/), B = vwords(n), a = A.map(nrm), b = B.map((x) => nrm(x.text));
  const sim = (p, q) => (p === q ? 3 : p.length >= 3 && q.length >= 3 && p.slice(0, 3) === q.slice(0, 3) ? 1 : -2);
  const Gp = -1, M = a.length, N = b.length;
  const D = Array.from({ length: M + 1 }, (_, i) => Float64Array.from({ length: N + 1 }, (_, j) => (i === 0 ? j * Gp : j === 0 ? i * Gp : 0)));
  for (let i = 1; i <= M; i++) for (let j = 1; j <= N; j++) D[i][j] = Math.max(D[i - 1][j - 1] + sim(a[i - 1], b[j - 1]), D[i - 1][j] + Gp, D[i][j - 1] + Gp);
  const match = new Array(M).fill(-1);
  for (let i = M, j = N; i > 0 && j > 0; ) {
    if (D[i][j] === D[i - 1][j - 1] + sim(a[i - 1], b[j - 1])) { if (sim(a[i - 1], b[j - 1]) > 0) match[i - 1] = j - 1; i--; j--; }
    else if (D[i][j] === D[i - 1][j] + Gp) i--;
    else j--;
  }
  const out = A.map((tx, i) => ({ text: tx, ...(match[i] >= 0 ? { start: B[match[i]].start, end: B[match[i]].end } : {}) }));
  for (let i = 0; i < out.length; ) {
    if (out[i].start !== undefined) { i++; continue; }
    let j = i;
    while (j < out.length && out[j].start === undefined) j++;
    const t0 = i > 0 ? out[i - 1].end : 0, t1 = j < out.length ? out[j].start : vo(n).dur, k = j - i;
    for (let q = 0; q < k; q++) { out[i + q].start = r2(t0 + ((t1 - t0) * q) / k); out[i + q].end = r2(t0 + ((t1 - t0) * (q + 1)) / k); }
    i = j;
  }
  return { words: out, matched: match.filter((m) => m >= 0).length };
}
const BEAT_OF = Object.fromEntries(Object.entries(LINE).map(([b, n]) => [n, b]));
const groups = [];
for (const [n, text] of Object.entries(CAPS)) {
  const { words: ws, matched } = align(+n, text);
  if (matched < ws.length * 0.75) throw new Error(`captions: line ${n} aligned only ${matched}/${ws.length} words`);
  const beat = BEAT_OF[n], off = S[beat].start + V[beat], end = r2(S[beat].start + S[beat].dur - 0.32);
  let cur = [];
  const flush = () => { if (cur.length) groups.push({ beat, end, ws: cur.map((x) => ({ ...x, start: r2(off + x.start), end: r2(off + x.end) })) }); cur = []; };
  ws.forEach((x, i) => {
    cur.push(x);
    const len = cur.map((y) => y.text).join(" ").length;
    if (/^billion/.test(ws[i + 1]?.text || "")) return;
    // two lines at most (about 44 characters each): break at a sentence end, else at a comma once
    // the line is long enough, else at 62 characters
    const next = ws[i + 1] ? len + 1 + ws[i + 1].text.length : 0;
    if ((/[.?!:;]$/.test(x.text) && len >= 12) || (/,$/.test(x.text) && len >= 16) || next > 62) flush();
  });
  flush();
}
groups.forEach((g, i) => {
  g.t0 = r2(g.ws[0].start - 0.12);
  const next = groups[i + 1];
  g.t1 = r2(next && next.ws[0].start - 0.12 - g.ws.at(-1).end < 0.7 ? next.ws[0].start - 0.12 : g.ws.at(-1).end + 0.45);
  g.t1 = Math.min(g.t1, g.end); // a caption clears with its beat
});
{
  const key = (tx) => /\d/.test(tx);
  const js = [`const G = [`, ...groups.map((g) => `      [${r2(g.t0)}, ${r2(g.t1)}, [${g.ws.map((x) => r2(x.start - 0.04)).join(", ")}]],`), `    ];`,
    `G.forEach(([t0, t1, ws], i) => {`,
    `      tl.fromTo("#cg" + i, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "sine.out" }, t0);`,
    `      ws.forEach((t, j) => tl.fromTo("#cg" + i + "-" + j, { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, t));`,
    `      tl.to("#cg" + i, { opacity: 0, duration: 0.2, ease: "sine.in" }, t1 - 0.2);`,
    `    });`];
  files.captions = `<template>
  <!-- Generated by tools/build-reel.mjs. Burned-in captions: the voice, word by word, lower third. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #cap-fade { position: absolute; left: 0; right: 0; top: 1390px; height: 530px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.78) 80px, rgba(19, 33, 58, 0.86) 100%); }
    .cg { position: absolute; left: 72px; right: 72px; bottom: 340px; text-align: center; font-family: ${SERIF}; font-size: 46px; line-height: 1.22; color: var(--color-cream, #f4f1ea); opacity: 0; }
    .cw { opacity: 0; }
    .cw.k { color: var(--color-gold, #d9a955); font-weight: 700; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
    <div id="cap-fade" data-layout-allow-occlusion></div>
${groups.map((g, i) => `    <p id="cg${i}" class="cg">${g.ws.map((x, j) => `<span id="cg${i}-${j}" class="cw${key(x.text) ? " k" : ""}">${esc(curly(x.text))}</span>`).join(" ")}</p>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#cap-fade", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.inOut" }, ${r2(S.founder.start)});
    tl.to("#cap-fade", { opacity: 0, duration: 0.45, ease: "sine.inOut" }, ${r2(S.question.start - 0.4)});
    ${js.join("\n    ")}
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── CHROME: tag and the Seal ─────────────────────────────
files.chrome = `<template>
  <!-- Generated by tools/build-reel.mjs. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #chrome-tag { position: absolute; left: 72px; top: 212px; padding: 12px 20px 10px; background: var(--color-gold, #d9a955); color: var(--color-navy, #13213a); font-family: ${SERIF}; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; }
    #chrome-logo { position: absolute; right: 72px; top: 200px; width: 226px; height: auto; filter: drop-shadow(0 2px 10px rgba(19, 33, 58, 0.45)); }
  </style>
  <div id="root" data-composition-id="chrome" data-width="1080" data-height="1920">
    <div id="chrome-tag">Explainer</div>
    <img id="chrome-logo" src="assets/brand/ceteris-logo-compact-reversed.svg" alt="Ceteris" />
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.to(["#chrome-tag", "#chrome-logo"], { opacity: 0, duration: 0.45, ease: "sine.inOut" }, ${r2(CHROME_END - 0.1)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
const VOICE = Object.keys(LINE).map((id) => [LINE[id], r2(S[id].start + V[id])]);
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track, kind = "graphics", z = 2) => `      <div id="${id}" style="z-index: ${z}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(start)}" data-duration="${r2(dur)}" data-track-index="${track}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "What is Anduril?" -->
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
    <title>What is Anduril?</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <!-- The globe: d3-geo (ISC licence) and Natural Earth (public domain), bundled locally. -->
    <script src="assets/js/d3-array.min.js"></script>
    <script src="assets/js/d3-geo.min.js"></script>
    <script src="assets/js/world.js"></script>
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
    </style>
  </head>
  <body>
    <!--
${SCENES.map((s) => `      ${s.id.padEnd(10)} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${host("globe", 0, r2(S.endcard.start + XF), 1, "graphics", 1)}
${SCENES.map((s, i) => host(s.id, s.start, s.id === "endcard" ? s.dur : r2(s.dur + XF), 2, "graphics", 2 + i)).join("\n")}
${host("captions", 0, CHROME_END, 3, "captions", 20)}
${host("chrome", 0, CHROME_END, 4, "graphics", 21)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${t0}" data-duration="${vo(n).dur}" data-track-index="5" data-volume="1"></audio>`).join("\n")}
${MUSIC ? `      <audio id="music" class="clip" src="assets/audio/music-bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="6" data-volume="1"></audio>` : "      <!-- no music yet: save it as assets/audio/music-bed.wav and re-run the build -->"}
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
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s · ${groups.length} caption groups · ${seen.length} on-screen lines checked · music: ${MUSIC ? "yes" : "none yet"}`);
console.log(`photos: ${[...used].join(", ") || "none"} · missing: ${Object.keys(PHOTO).filter((k) => !has(k)).join(", ") || "none"} · logos: ${[...logosUsed].join(", ")}`);
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
