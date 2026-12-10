// build-reel.mjs: writes every composition of "What is Anduril?".
//
// Every on-screen line is checked against the brief (BRIEF below: say() refuses any line that
// isn't in it, unless SOURCED lists where it comes from) and every beat is timed to the
// ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py). The photos and logos come
// from tools/prepare-assets.py (git-ignored: licensed photos and trademarks, public repository).
//
// The brief's look: Times New Roman only (Tinos, the open font with Times New Roman's letter
// widths, which the house already ships), cream on navy, one accent colour (gold) for numbers, real
// photos only, no glowing "AI" effects. Behind the drawn beats: the world, faint, which lights up
// for the hardware beat's map.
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
const worldTopo = req("world-atlas/countries-110m.json");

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
const LEAD = 0.06, TAIL = 0.1;
// The voice's paragraphs. Line 3 ("It builds with its own money first, then sells.", the model
// beat) is out: the brief's cut to get back to 60 s. Put `model: 3` back to restore it (it then
// needs a scene).
const LINE = { hook: 1, founder: 2, lattice: 4, hardware: 5, money: 6, critics: 7, names: 8, question: 9 };
// Holds after a line, so every number stays on screen for at least 3 s, and the script's
// [long pause] before the open question.
const HOLD = { hardware: 1.2, money: 0.2, names: 1.0, question: 0.6 };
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

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const curly = (x) => x.replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
const cap = (s) => s.replace(/^([^A-Za-z0-9]*)([a-z])/, (m, a, b) => a + b.toUpperCase());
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
const wordsIn = (sel, t0, stagger = 0.035) => `tl.fromTo("${sel} .w", { opacity: 0, y: 8, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.42, ease: "power2.out", stagger: ${stagger} }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.45) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${Math.max(d, 0.3)}, ease: "sine.out" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.35) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${d}, ease: "sine.in" }, ${r2(t0)});`;
const riseIn = (sel, t0, d = 0.5) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.45, ease: "power2.out" }, ${r2(t0)});`;
const growX = (sel, t0, d = 0.6) => `tl.fromTo(${JSON.stringify(sel)}, { scaleX: 0 }, { scaleX: 1, duration: ${d}, ease: "power2.inOut" }, ${r2(t0)});`;
const drawIn = (sel, t0, d = 0.6) => `tl.fromTo(${JSON.stringify(sel)}, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ${d}, ease: "sine.inOut" }, ${r2(t0)});`;

const SERIF = `"Tinos", "Times New Roman", serif`;
const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .w { display: inline-block; }
    .g { color: var(--color-gold, #d9a955); font-weight: 700; }
    .t { font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    .lab { position: absolute; left: 72px; top: 318px; font-family: ${SERIF}; font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.62); }
    .credit { position: absolute; left: 72px; top: 1630px; font-family: ${SERIF}; font-size: 24px; line-height: 1.2; color: rgba(244, 241, 234, 0.66); }`;
// A scene: its words on the navy ground (the faint world shows through); everything leaves
// together in its last 0.3 s, and the next scene's words come in, so the cuts land between beats.
function scene({ id, style = "", body, js, out = true, bg = "" }) {
  const dur = S[id].dur;
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #${id}-all { position: absolute; inset: 0;${bg ? ` background: ${bg};` : ""} }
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
    ${out ? fadeOut(`#${id}-all`, r2(dur - 0.32), 0.3) : ""}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}
const files = {};
const asset = (p) => existsSync(join(ROOT, p));
const CREDIT = {
  oculus: "Photo: Evan-Amos, public domain (Wikimedia Commons)",
  luckey: "Photo: Xuthoria, CC BY-SA 4.0 (Wikimedia Commons; cut out and toned)",
  ghost: "Photo: to come",
};

// ───────────────────────────── the world, faint (behind every drawn beat) ─────────────────────────────
// Equirectangular, 4 px a degree, from 106° W to 164° E and 65° N to 45° S: the US east, Europe
// and Sydney all fit across the frame. The hardware beat lights it and pins it.
const MAP = { x: 0, y: 860, w: 1080, h: 440, lon0: -106, lon1: 164, lat0: 65, lat1: -45 };
const proj = d3geo.geoEquirectangular()
  .fitExtent([[MAP.x, MAP.y], [MAP.x + MAP.w, MAP.y + MAP.h]], { type: "MultiPoint", coordinates: [[MAP.lon0, MAP.lat1], [MAP.lon1, MAP.lat0]] })
  .clipExtent([[MAP.x, MAP.y], [MAP.x + MAP.w, MAP.y + MAP.h]]);
const gpath = d3geo.geoPath(proj);
const COUNTRIES = topojson.feature(worldTopo, worldTopo.objects.countries).features;
const LAND = COUNTRIES.filter((f) => f.id !== "010").map((f) => gpath(f)).filter(Boolean).join(" ");
const GERMANY = gpath(COUNTRIES.find((f) => f.id === "276"));
const pt = (lon, lat) => proj([lon, lat]).map(r2);
const PLACES = { ohio: pt(-82.99, 39.96), baltimore: pt(-76.61, 39.29), sydney: pt(151.21, -33.87), germany: pt(6.78, 51.23) };
const ARC = gpath({ type: "LineString", coordinates: [[-76.61, 39.29], [6.78, 51.23]] });
{
  const span = [S.founder.start, S.question.start];
  const lit = [S.hardware.start, r2(S.hardware.start + S.hardware.dur)];
  files.world = `<template>
  <!-- Generated by tools/build-reel.mjs. The world, a shade off the navy, behind the drawn beats;
       lit for the hardware beat's map. Natural Earth via world-atlas (public domain). -->
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #world-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .land { fill: #1a2b49; }
    .land-lit { fill: #2c4169; stroke: rgba(244, 241, 234, 0.22); stroke-width: 1; }
  </style>
  <div id="root" data-composition-id="world" data-width="1080" data-height="1920">
    <svg id="world-svg" viewBox="0 0 1080 1920" data-layout-allow-occlusion>
      <g id="world-g">
        <path class="land" d="${LAND}" />
        <path id="world-lit" class="land-lit" d="${LAND}" />
      </g>
    </svg>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#world-svg", { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, 0);
    tl.fromTo("#world-g", { scale: 1, transformOrigin: "540px 1080px" }, { scale: 1.025, duration: ${r2(span[1] - span[0])}, ease: "none" }, 0);
    tl.set("#world-lit", { opacity: 0 }, 0);
    tl.to("#world-lit", { opacity: 1, duration: 0.6, ease: "sine.inOut" }, ${r2(lit[0] - span[0])});
    tl.to("#world-lit", { opacity: 0, duration: 0.6, ease: "sine.inOut" }, ${r2(lit[1] - span[0] - 0.4)});
    tl.to("#world-svg", { opacity: 0, duration: 0.4, ease: "sine.in" }, ${r2(span[1] - span[0] - 0.4)});
    window.__timelines["world"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── 1 · HOOK ─────────────────────────────
// The Oculus headset, then a hard cut to the Ghost Shark on "now"; the question appears on the cut.
{
  const CUT = r2(w("hook", "headset") + 0.02);
  const q = line("Why is the Oculus founder building AI underwater drones?");
  say("Oculus headset");
  const lab = say("The Oculus VR headset");
  const ghost = asset("assets/footage/ghost-shark.jpg");
  files.hook = scene({
    id: "hook",
    out: false,
    style: `    .shot { position: absolute; inset: 0; overflow: hidden; }
    #hook-a { background: var(--color-navy, #13213a); }
    #hook-oc { position: absolute; left: 90px; top: 520px; width: 900px; height: auto; }
    #hook-oc-lab { position: absolute; left: 72px; right: 72px; top: 1180px; text-align: center; font-style: italic; font-size: 40px; color: rgba(244, 241, 234, 0.8); }
    #hook-b { background: #0d1a30; }
    #hook-gs { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; object-position: 50% 50%; }
    #hook-oc.ph { left: 72px; width: 936px; height: 520px; top: 560px; display: flex; align-items: center; justify-content: center; border: 2px dashed rgba(244, 241, 234, 0.4); font-family: ${SERIF}; font-size: 38px; color: rgba(244, 241, 234, 0.7); }
    #hook-ph { position: absolute; left: 72px; right: 72px; top: 420px; height: 560px; border: 2px dashed rgba(244, 241, 234, 0.4); display: flex; align-items: center; justify-content: center; text-align: center; padding: 40px; font-family: ${SERIF}; font-size: 38px; line-height: 1.3; color: rgba(244, 241, 234, 0.7); }
    #hook-fade { position: absolute; left: 0; right: 0; top: 760px; bottom: 0; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0%, rgba(19, 33, 58, 0.78) 34%, rgba(19, 33, 58, 0.94) 60%, #13213a 100%); }
    #hook-top { position: absolute; left: 0; right: 0; top: 0; height: 420px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.6), rgba(19, 33, 58, 0)); }
    #hook-q { position: absolute; left: 72px; right: 72px; top: 1040px; font-weight: 700; font-size: 82px; line-height: 1.06; }
    #hook-s { position: absolute; left: 72px; right: 72px; top: 1404px; font-size: 38px; line-height: 1.3; color: rgba(244, 241, 234, 0.86); }`,
    body: `      <div id="hook-a" class="shot">
        ${asset("assets/footage/oculus.png") ? `<img id="hook-oc" src="assets/footage/oculus.png" alt="Oculus Rift headset" />` : `<div id="hook-oc" class="ph">Placeholder: Oculus headset photo to come</div>`}
        <p id="hook-oc-lab" class="t">${esc(lab)}</p>
        <p class="credit" data-layout-ignore>${esc(CREDIT.oculus)}</p>
      </div>
      <div id="hook-b" class="shot">
        ${ghost ? `<img id="hook-gs" src="assets/footage/ghost-shark.jpg" alt="Ghost Shark underwater drone" />` : `<div id="hook-ph">Placeholder: Ghost Shark shot to come</div>`}
        <div id="hook-top" data-layout-allow-occlusion></div>
        <div id="hook-fade" data-layout-allow-occlusion></div>
        <h1 id="hook-q" class="t">${q}</h1>
        <div id="hook-s" class="t"><p id="hook-s1">${line("Ghost Shark, Australia's **US$1.1bn** order")}</p><p id="hook-s2">${line("Anduril, valued at **$61bn**")}</p></div>
        <p class="credit" data-layout-ignore>${esc(CREDIT.ghost)}</p>
      </div>`,
    js: [`tl.fromTo("#hook-oc", { scale: 1 }, { scale: 1.05, duration: ${CUT}, ease: "none" }, 0);`,
      fadeIn("#hook-oc", 0, 0.3), fadeIn("#hook-oc-lab", 0.35, 0.4),
      `tl.fromTo("#hook-b", { opacity: 0 }, { opacity: 1, duration: 0.04, ease: "none" }, ${CUT});`,
      `tl.to("#hook-a", { opacity: 0, duration: 0.02, ease: "none" }, ${r2(CUT + 0.06)});`,
      ghost ? `tl.fromTo("#hook-gs", { scale: 1.02 }, { scale: 1.07, duration: ${r2(S.hook.dur - CUT)}, ease: "none" }, ${CUT});` : "",
      wordsIn("#hook-q", CUT + 0.02, 0.04), wordsIn("#hook-s1", CUT + 0.1, 0.02), wordsIn("#hook-s2", CUT + 0.3, 0.02),
      fadeOut(["#hook-q", "#hook-s"], r2(S.hook.dur - 0.3), 0.28)].join("\n    "),
  });
}

// ───────────────────────────── 2 · THE FOUNDER ─────────────────────────────
// His photo (the only face in the reel), the 2014 → 2017 → 2017 timeline, and the two versions of
// his exit side by side, in the same style.
const LUCKEY = { x: 500, y: 300, w: 560 };
{
  say("The founder");
  const T = { name: w("founder", "Palmer"), sold: w("founder", "2014"), out: w("founder", "2017"), says: w("founder", "says"), fb: w("founder", "Facebook", 2), co: w("founder", "co") };
  const X = [170, 510, 850], Y = 930;
  const nodes = [
    { yr: "2014", txt: line("Sold to Facebook") , sub: "about **$2bn**", at: T.sold },
    { yr: "March 2017", txt: line("Out"), at: T.out },
    { yr: "2017", txt: line("Anduril co-founded the same year"), sub: "valued at **$61bn**", at: T.co },
  ];
  say("Sold to Facebook in 2014 (about $2bn)"); say("Out in March 2017"); say("about $2bn"); say("valued at $61bn");
  files.founder = scene({
    id: "founder",
    style: `    #fo-pic { position: absolute; left: ${LUCKEY.x}px; top: ${LUCKEY.y}px; width: ${LUCKEY.w}px; height: auto; }
    #fo-name { position: absolute; left: 72px; top: 520px; width: 470px; }
    #fo-n1 { font-weight: 700; font-size: 72px; line-height: 1.02; }
    #fo-n2 { margin-top: 14px; font-size: 44px; line-height: 1.15; color: rgba(244, 241, 234, 0.86); }
    #fo-tl { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .tl-line { stroke: rgba(244, 241, 234, 0.35); stroke-width: 3; }
    .tl-dot { fill: var(--color-cream, #f4f1ea); }
    .tln { position: absolute; width: 300px; text-align: center; font-family: ${SERIF}; }
    .tln-yr { font-weight: 700; font-size: 40px; line-height: 1; color: var(--color-gold, #d9a955); }
    .tln-t { margin-top: 10px; font-size: 30px; line-height: 1.2; color: rgba(244, 241, 234, 0.92); }
    .tln-s { margin-top: 4px; font-size: 30px; line-height: 1.2; color: rgba(244, 241, 234, 0.92); }
    .qt { position: absolute; top: 1176px; width: 438px; font-family: ${SERIF}; }
    .qt-who { font-weight: 700; font-size: 28px; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(244, 241, 234, 0.62); }
    .qt-q { margin-top: 10px; font-size: 36px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    #fo-q-rule { position: absolute; left: 539px; top: 1176px; width: 2px; height: 190px; background: rgba(244, 241, 234, 0.3); transform-origin: 50% 0%; }`,
    body: `      <p class="lab" id="fo-lab">The founder</p>
      ${asset("assets/footage/luckey-cut.png") ? `<img id="fo-pic" src="assets/footage/luckey-cut.png" alt="Palmer Luckey" />` : ""}
      <div id="fo-name" class="t"><p id="fo-n1">${words("Palmer Luckey")}</p><p id="fo-n2">${line("created Oculus")}</p></div>
      <svg id="fo-tl" viewBox="0 0 1080 1920" data-layout-allow-occlusion><line id="fo-tl-l" class="tl-line" x1="${X[0]}" y1="${Y}" x2="${X[2]}" y2="${Y}" />${X.map((x, i) => `<circle id="fo-d${i}" class="tl-dot" cx="${x}" cy="${Y}" r="11" />`).join("")}</svg>
${nodes.map((n, i) => `      <div id="fo-n${i}x" class="tln" style="left:${X[i] - 150}px; top:${Y + 30}px"><div class="tln-yr">${esc(n.yr)}</div><div class="tln-t">${n.txt}</div>${n.sub ? `<div class="tln-s">${words(n.sub)}</div>` : ""}</div>`).join("\n")}
      <div id="fo-q1" class="qt" style="left:72px"><p class="qt-who">${esc(say("Luckey"))}</p><p class="qt-q">${line('Facebook "fired me"')}</p></div>
      <div id="fo-q-rule"></div>
      <div id="fo-q2" class="qt" style="left:570px"><p class="qt-who">${esc(say("Facebook (2018)"))}</p><p class="qt-q">${line('his departure "was not due to his political views"')}</p></div>
      <p class="credit" id="fo-credit" data-layout-ignore>${esc(CREDIT.luckey)}</p>`,
    js: [`tl.fromTo("#fo-pic", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "sine.out" }, 0);`,
      `tl.fromTo("#fo-pic", { scale: 1, transformOrigin: "60% 30%" }, { scale: 1.035, duration: ${r2(S.founder.dur)}, ease: "none" }, 0);`,
      fadeIn("#fo-lab", 0.02, 0.4), fadeIn("#fo-credit", 0.3, 0.4),
      wordsIn("#fo-n1", T.name - 0.05), wordsIn("#fo-n2", T.name + 0.45),
      `tl.fromTo("#fo-tl-l", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.9, ease: "power2.inOut" }, ${r2(T.sold - 0.5)});`,
      ...nodes.flatMap((n, i) => [`tl.fromTo("#fo-d${i}", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r2(n.at - 0.08)});`, riseIn(`#fo-n${i}x`, n.at, 0.45)]),
      riseIn("#fo-q1", T.says - 0.1, 0.5),
      `tl.fromTo("#fo-q-rule", { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "sine.inOut" }, ${r2(T.says)});`,
      riseIn("#fo-q2", T.fb - 0.1, 0.5),
      `tl.set(["#fo-d0", "#fo-d1", "#fo-d2"], { scale: 0 }, 0);`].join("\n    "),
  });
}

// ───────────────────────────── 4 · LATTICE ─────────────────────────────
// Lattice drawn as what the brief says it is: software linking three things. Flat lines, no glow.
{
  say("Lattice");
  const T = { core: w("lattice", "Lattice"), sens: w("lattice", "sensors"), dr: w("lattice", "drones"), wp: w("lattice", "weapons"), army: w("lattice", "The") };
  const HUB = [540, 1040], NODES = [["sensors", 180, 820, T.sens], ["drones", 540, 760, T.dr], ["weapons", 900, 820, T.wp]];
  files.lattice = scene({
    id: "lattice",
    style: `    #la-h { position: absolute; left: 72px; top: 372px; font-weight: 700; font-size: 104px; line-height: 1; }
    #la-sub { position: absolute; left: 72px; right: 72px; top: 506px; font-size: 48px; line-height: 1.2; }
    #la-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .la-link { stroke: rgba(244, 241, 234, 0.55); stroke-width: 3; fill: none; }
    .la-node { fill: var(--color-navy, #13213a); stroke: var(--color-cream, #f4f1ea); stroke-width: 3; }
    .la-hub { fill: var(--color-navy, #13213a); stroke: var(--color-cream, #f4f1ea); stroke-width: 3; }
    .la-nl { position: absolute; width: 260px; text-align: center; font-family: ${SERIF}; font-size: 38px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #la-hl { position: absolute; left: ${HUB[0] - 130}px; top: ${HUB[1] - 24}px; width: 260px; text-align: center; font-family: ${SERIF}; font-weight: 700; font-size: 44px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #la-deal { position: absolute; left: 72px; right: 72px; top: 1150px; }
    #la-d1 { font-size: 40px; line-height: 1.2; color: rgba(244, 241, 234, 0.86); }
    #la-d2 { margin-top: 6px; font-size: 40px; line-height: 1.1; }
    #la-big { font-weight: 700; font-size: 128px; line-height: 1; color: var(--color-gold, #d9a955); }`,
    body: `      <h1 id="la-h" class="t">${words("Lattice")}</h1>
      <p id="la-sub" class="t">${line("AI software linking sensors, drones and weapons")}</p>
      <svg id="la-svg" viewBox="0 0 1080 1920" data-layout-allow-occlusion>
${NODES.map(([, x, y], i) => `        <line id="la-l${i}" class="la-link" x1="${x}" y1="${y + 26}" x2="${HUB[0]}" y2="${HUB[1] - 52}" pathLength="1" stroke-dasharray="1 1" />`).join("\n")}
${NODES.map(([, x, y], i) => `        <circle id="la-c${i}" class="la-node" cx="${x}" cy="${y}" r="24" />`).join("\n")}
        <rect id="la-hub" class="la-hub" x="${HUB[0] - 150}" y="${HUB[1] - 52}" width="300" height="104" rx="6" />
      </svg>
${NODES.map(([lab, x, y], i) => `      <p id="la-n${i}" class="la-nl" style="left:${x - 130}px; top:${y - 84}px">${esc(say(lab))}</p>`).join("\n")}
      <p id="la-hl">Lattice</p>
      <div id="la-deal" class="t"><p id="la-d1">${line("US Army agreement:")}</p><p id="la-d2"><span id="la-up1" class="w">up to</span> <span id="la-big" class="w">$20bn</span> <span id="la-up" class="w">(March 2026)</span></p></div>`,
    js: [wordsIn("#la-h", T.core - 0.1), wordsIn("#la-sub", T.core + 0.35, 0.03),
      `tl.fromTo(["#la-hub", "#la-hl"], { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "sine.out" }, ${r2(T.core + 0.2)});`,
      ...NODES.flatMap(([, , , at], i) => [
        `tl.fromTo("#la-c${i}", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r2(at - 0.1)});`,
        fadeIn(`#la-n${i}`, at - 0.05, 0.35), drawIn(`#la-l${i}`, at + 0.05, 0.5)]),
      riseIn("#la-d1", T.army - 0.3, 0.45), fadeIn("#la-up1", T.army - 0.2, 0.35), blurIn("#la-big", T.army - 0.1), fadeIn("#la-up", T.army + 0.2, 0.4)].join("\n    "),
  });
  say("up to $20bn"); say("(March 2026)");
}

// ───────────────────────────── 5 · THE HARDWARE ─────────────────────────────
// Three products, one row each, on the voice's words; the world behind lights up and takes the
// pins: Sydney (Ghost Shark), the Rheinmetall line to Germany, the two US factories.
{
  say("The hardware");
  const T = { gs: w("hardware", "Underwater"), fury: w("hardware", "fighter"), cr: w("hardware", "cruise") };
  T.de = r2(T.fury + 0.35);
  T.fac = r2(T.cr + 0.35);
  const rows = [
    ["Ghost Shark", "underwater drones (Australia, **US$1.1bn**)", T.gs],
    ["Fury", "fighter drone (US Air Force)", T.fury],
    ["Barracuda", "cruise missiles", T.cr],
  ];
  rows.forEach(([n, d]) => say(`${n} ${d.replace(/\*\*/g, "")}`));
  const [ox, oy] = PLACES.ohio, [bx, by] = PLACES.baltimore, [sx, sy] = PLACES.sydney, [gx, gy] = PLACES.germany;
  say("Factories: Ohio (about $1bn) and near Baltimore ($3.7bn)"); say("Europe: partnership with Germany's Rheinmetall (June 2025)"); say("Sydney");
  files.hardware = scene({
    id: "hardware",
    style: `    .hw-row { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    .hw-n { font-weight: 700; font-size: 58px; line-height: 1; }
    .hw-d { margin-top: 8px; font-size: 36px; line-height: 1.15; color: rgba(244, 241, 234, 0.86); }
    #hw-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .hw-de { fill: rgba(244, 241, 234, 0.5); stroke: rgba(244, 241, 234, 0.85); stroke-width: 1.5; }
    .hw-arc { fill: none; stroke: rgba(244, 241, 234, 0.75); stroke-width: 2.5; stroke-dasharray: 8 8; }
    .hw-pin { fill: var(--color-cream, #f4f1ea); stroke: var(--color-navy, #13213a); stroke-width: 3; }
    .hw-ring { fill: none; stroke: rgba(244, 241, 234, 0.6); stroke-width: 2; }
    .hw-lab { position: absolute; font-family: ${SERIF}; font-size: 30px; line-height: 1.22; color: var(--color-cream, #f4f1ea); white-space: nowrap; }
    .hw-lab .k { font-weight: 700; font-size: 28px; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(244, 241, 234, 0.66); }`,
    body: `      <p class="lab" id="hw-lab0">The hardware</p>
${rows.map(([n, d], i) => `      <div id="hw-r${i}" class="hw-row" style="top:${384 + i * 140}px"><p class="hw-n">${words(n)}</p><p class="hw-d">${words(d)}</p></div>`).join("\n")}
      <svg id="hw-svg" viewBox="0 0 1080 1920" data-layout-allow-occlusion>
        <path id="hw-de" class="hw-de" d="${GERMANY}" />
        <path id="hw-arc" class="hw-arc" d="${ARC}" />
        <circle id="hw-p-s" class="hw-pin" cx="${sx}" cy="${sy}" r="10" />
        <circle id="hw-p-g" class="hw-pin" cx="${gx}" cy="${gy}" r="10" />
        <circle id="hw-p-o" class="hw-pin" cx="${ox}" cy="${oy}" r="10" />
        <circle id="hw-p-b" class="hw-pin" cx="${bx}" cy="${by}" r="10" />
      </svg>
      <p id="hw-l-s" class="hw-lab" style="left:${sx - 150}px; top:${sy - 64}px">Sydney</p>
      <div id="hw-l-g" class="hw-lab" style="left:${gx - 16}px; top:${gy - 150}px"><p class="k">Europe</p><p>${words("partnership with Germany's")}</p><p>${words("Rheinmetall (**June 2025**)")}</p></div>
      <div id="hw-l-f" class="hw-lab" style="left:${ox - 20}px; top:${oy + 30}px"><p class="k">Factories</p><p>${words("Ohio (about **$1bn**)")}</p><p>${words("near Baltimore (**$3.7bn**)")}</p></div>`,
    js: [fadeIn("#hw-lab0", 0.02, 0.4),
      ...rows.map(([, , at], i) => [riseIn(`#hw-r${i}`, at - 0.1, 0.45)].join("")),
      `tl.fromTo("#hw-p-s", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r2(T.gs + 0.2)});`, fadeIn("#hw-l-s", T.gs + 0.3, 0.4),
      fadeIn("#hw-de", T.de - 0.1, 0.5), drawIn("#hw-arc", T.de, 0.8),
      `tl.fromTo("#hw-p-g", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, ${r2(T.de + 0.5)});`, fadeIn("#hw-l-g", T.de + 0.55, 0.4),
      `tl.fromTo(["#hw-p-o", "#hw-p-b"], { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(2)", stagger: 0.12 }, ${r2(T.fac)});`, fadeIn("#hw-l-f", T.fac + 0.1, 0.4),
      `tl.set("#hw-arc", { strokeDasharray: "8 8" }, 0);`].join("\n    "),
  });
}

// ───────────────────────────── 6 · THE MONEY ─────────────────────────────
// Two flat bar charts, then "If it lists, watch:", ticked off on the voice's three words.
{
  say("The money");
  const T = { rev: w("money", "Revenue"), luck: w("money", "Lucky"), watch: w("money", "Watch"), p1: w("money", "profits"), p2: w("money", "dependence"), p3: w("money", "price") };
  T.swap = r2(T.watch - 0.75);
  say("Revenue"); say("Valuation"); say("2024"); say("2025");
  const REV = [{ n: "2024", v: 1.0, l: "about $1bn" }, { n: "2025", v: 2.2, l: "$2.2bn", gold: true }];
  const VAL = [{ n: say("Aug 2024"), v: 14, l: "$14bn" }, { n: say("Jun 2025"), v: 30.5, l: "$30.5bn" }, { n: say("May 2026"), v: 61, l: "$61bn", gold: true }];
  [...REV, ...VAL].forEach((r) => say(r.l));
  const chart = (id, title, rows, top) => {
    const vmax = Math.max(...rows.map((r) => r.v));
    return `      <div id="${id}" class="mc" style="top:${top}px">
        <p class="mc-t">${esc(title)}</p>
${rows.map((r, i) => `        <div class="mc-row"><span id="${id}-n${i}" class="mc-n">${esc(r.n)}</span><span id="${id}-b${i}" class="mc-b${r.gold ? " is-hi" : ""}" style="width:${r2((r.v / vmax) * 470)}px"></span><span id="${id}-v${i}" class="mc-v">${esc(r.l)}</span></div>`).join("\n")}
      </div>`;
  };
  const chartJs = (id, n, t0) => Array.from({ length: n }, (_, i) => [fadeIn(`#${id}-n${i}`, t0 + i * 0.2, 0.3), growX(`#${id}-b${i}`, t0 + i * 0.2 + 0.05, 0.6), fadeIn(`#${id}-v${i}`, t0 + i * 0.2 + 0.45, 0.3)].join("\n    ")).join("\n    ");
  const WATCH = ["profits, in its first audited accounts", "how much depends on the US government", "the share price vs the **$61bn** private valuation"];
  WATCH.forEach((x, i) => say(`${i + 1}. ${x.replace(/\*\*/g, "")}`));
  const TICK = (i) => `<svg class="mw-box" viewBox="0 0 48 48"><rect x="2" y="2" width="44" height="44" rx="3" /><path id="mw-k${i}" class="mw-tick" d="M11 25 L20 34 L37 14" pathLength="1" stroke-dasharray="1 1" /></svg>`;
  const SMALL = ['No IPO filing yet; Luckey: IPO "in the next few years"', "Talks at about $100bn reported by Reuters, not confirmed", "Not investment advice"].map(say);
  files.money = scene({
    id: "money",
    style: `    .mc { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; }
    .mc-t { font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.62); margin-bottom: 22px; }
    .mc-row { display: flex; align-items: center; height: 84px; }
    .mc-n { flex: none; width: 176px; font-size: 34px; color: rgba(244, 241, 234, 0.86); }
    .mc-b { flex: none; height: 46px; background: ${GREY}; transform-origin: 0% 50%; }
    .mc-b.is-hi { background: var(--color-cream, #f4f1ea); }
    .mc-v { margin-left: 20px; font-weight: 700; font-size: 46px; line-height: 1; color: var(--color-gold, #d9a955); white-space: nowrap; }
    #mo-a { position: absolute; inset: 0; }
    #mo-b { position: absolute; inset: 0; }
    #mo-ipo { position: absolute; left: 72px; right: 72px; top: 1066px; font-size: 32px; line-height: 1.3; color: rgba(244, 241, 234, 0.78); }
    #mw-h { position: absolute; left: 72px; top: 372px; font-weight: 700; font-size: 80px; line-height: 1; }
    .mw-row { position: absolute; left: 72px; right: 72px; display: flex; gap: 28px; align-items: flex-start; font-family: ${SERIF}; }
    .mw-box { flex: none; width: 52px; height: 52px; margin-top: 4px; }
    .mw-box rect { fill: none; stroke: rgba(244, 241, 234, 0.6); stroke-width: 3; }
    .mw-tick { fill: none; stroke: var(--color-cream, #f4f1ea); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
    .mw-txt { font-size: 46px; line-height: 1.18; color: rgba(244, 241, 234, 0.6); }
    .mw-num { font-weight: 700; margin-right: 0.3em; }
    #mo-small { position: absolute; left: 72px; right: 72px; top: 1114px; font-family: ${SERIF}; font-size: 32px; line-height: 1.3; color: rgba(244, 241, 234, 0.78); }
    #mo-small p + p { margin-top: 6px; }`,
    body: `      <p class="lab" id="mo-lab">The money</p>
      <div id="mo-a">
${chart("mo-rev", "Revenue", REV, 400)}
${chart("mo-val", "Valuation", VAL, 680)}
      </div>
      <p id="mo-ipo" class="t">${words(SMALL[0])}</p>
      <div id="mo-b">
        <h2 id="mw-h" class="t">${words("If it lists, watch:")}</h2>
${WATCH.map((x, i) => `        <div id="mw-r${i}" class="mw-row" style="top:${500 + i * 160}px">${TICK(i)}<p id="mw-t${i}" class="mw-txt"><span class="mw-num">${i + 1}.</span>${words(x)}</p></div>`).join("\n")}
        <div id="mo-small"><p>${esc(SMALL[1])}</p><p>${esc(SMALL[2])}</p></div>
      </div>`,
    js: [fadeIn("#mo-lab", 0.02, 0.4), `tl.set("#mo-b", { opacity: 0 }, 0);`,
      chartJs("mo-rev", 2, T.rev - 0.05), chartJs("mo-val", 3, T.rev + 0.9),
      wordsIn("#mo-ipo", T.luck - 0.05, 0.03),
      fadeOut("#mo-a", T.swap, 0.35), fadeOut("#mo-lab", T.swap, 0.35),
      `tl.to("#mo-b", { opacity: 1, duration: 0.01 }, ${r2(T.swap + 0.36)});`,
      wordsIn("#mw-h", T.swap + 0.38, 0.04),
      ...WATCH.map((_, i) => riseIn(`#mw-r${i}`, T.swap + 0.6 + i * 0.12, 0.45)),
      fadeIn("#mo-small", T.swap + 0.9, 0.45),
      ...[T.p1, T.p2, T.p3].flatMap((at, i) => [drawIn(`#mw-k${i}`, at - 0.05, 0.35), `tl.to("#mw-t${i}", { color: "${CREAM}", duration: 0.35, ease: "sine.out" }, ${r2(at - 0.05)});`])].join("\n    "),
  });
}

// ───────────────────────────── 7 · CRITICS ─────────────────────────────
// A plain text card: the grey "Critics say" strip, then the reply line in the same layout.
{
  const T = { cr: w("critics", "Critics"), ceo: w("critics", "CEO") };
  const A = line("Drone crashes and test failures, reported in **late 2025**");
  const B = line('Traditional rivals are "fighting dirty"');
  files.critics = scene({
    id: "critics",
    style: `    .cs { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; }
    .cs-k { display: inline-block; padding: 10px 18px 8px; background: ${GREY}; color: var(--color-navy, #13213a); font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.12em; text-transform: uppercase; }
    .cs-t { margin-top: 26px; font-size: 58px; line-height: 1.16; color: var(--color-cream, #f4f1ea); }`,
    body: `      <div id="cs-a" class="cs" style="top:560px"><p id="cs-ak" class="cs-k">${esc(say("Critics say"))}</p><p id="cs-at" class="cs-t">${A}</p></div>
      <div id="cs-b" class="cs" style="top:930px"><p id="cs-bk" class="cs-k">${esc(curly(say("Anduril's CEO says")))}</p><p id="cs-bt" class="cs-t">${B}</p></div>`,
    js: [fadeIn("#cs-ak", T.cr - 0.1, 0.35), wordsIn("#cs-at", T.cr + 0.05, 0.035), fadeIn("#cs-bk", T.ceo - 0.15, 0.35), wordsIn("#cs-bt", T.ceo, 0.04)].join("\n    "),
  });
}

// ───────────────────────────── 8 · THE NAMES ─────────────────────────────
// The two logos side by side, then the three names with their Tolkien meanings. Text only.
{
  say("The names");
  const T = { name: w("names", "name"), ar: w("names", "Aragorn's"), pa: w("names", "Palantir's"), to: w("names", "Tolkien's") };
  const logos = asset("assets/logos/anduril.svg") && asset("assets/logos/palantir.svg");
  const NAMES = [
    ["Anduril", line('Aragorn\'s sword, "Flame of the West"'), T.ar],
    ["Palantir", line("Tolkien's seeing stones, AI software for the Pentagon"), r2(T.pa - 0.2)],
    ["Erebor", line("Luckey's new bank") + ' <span class="w">·</span> ' + line("the Lonely Mountain in The Hobbit"), r2(T.pa + 0.6)],
  ];
  NAMES.forEach(([n]) => say(n));
  files.names = scene({
    id: "names",
    style: `    #nm-logos { position: absolute; left: 72px; right: 72px; top: 386px; display: flex; align-items: center; justify-content: space-between; height: 80px; }
    #nm-logos img { height: 52px; width: auto; }
    #nm-lg-a { height: 46px !important; }
    #nm-sep { width: 2px; height: 70px; background: rgba(244, 241, 234, 0.3); }
    #nm-p { position: absolute; left: 72px; right: 72px; top: 500px; text-align: center; font-size: 34px; color: rgba(244, 241, 234, 0.8); }
    .nm { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; }
    .nm-n { font-weight: 700; font-size: 76px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .nm-m { margin-top: 12px; font-size: 40px; line-height: 1.2; color: rgba(244, 241, 234, 0.84); }`,
    body: `      <p class="lab" id="nm-lab">The names</p>
      <div id="nm-logos">${logos ? `<img id="nm-lg-a" src="assets/logos/anduril.svg" alt="Anduril" /><span id="nm-sep"></span><img id="nm-lg-p" src="assets/logos/palantir.svg" alt="Palantir" />` : ""}</div>
      <p id="nm-p" class="t">${line("Partners since **December 2024**")}</p>
${NAMES.map(([n, m], i) => `      <div id="nm-${i}" class="nm" style="top:${640 + i * 230}px"><p class="nm-n">${words(n)}</p><p id="nm-${i}m" class="nm-m">${m}</p></div>`).join("\n")}`,
    js: [fadeIn("#nm-lab", 0.02, 0.4), blurIn("#nm-logos", 0.08), wordsIn("#nm-p", 0.4, 0.04),
      ...NAMES.flatMap(([, , at], i) => [blurIn(`#nm-${i} .nm-n`, at - 0.12), wordsIn(`#nm-${i}m`, at + 0.1, 0.03)])].join("\n    "),
  });
}

// ───────────────────────────── 9 · OPEN QUESTION ─────────────────────────────
// Black screen, the two questions one after the other.
{
  const T = { q1: w("question", "Is"), q2: w("question", "And") };
  files.question = scene({
    id: "question",
    bg: "#000",
    style: `    #qu-1, #qu-2 { position: absolute; left: 72px; right: 72px; font-weight: 700; font-size: 84px; line-height: 1.08; }
    #qu-c { position: absolute; left: 72px; right: 72px; top: 1240px; font-style: italic; font-size: 40px; color: rgba(244, 241, 234, 0.75); }`,
    body: `      <p class="lab" id="qu-lab">${esc(say("Open question"))}</p>
      <p id="qu-1" class="t" style="top:520px">${line("Is AI defence the next tech boom?")}</p>
      <p id="qu-2" class="t" style="top:850px">${line("And why does it keep borrowing from Tolkien?")}</p>
      <p id="qu-c" class="t">${line("Tell us in the comments")}</p>`,
    js: [`tl.fromTo("#question-all", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.out" }, 0);`,
      fadeIn("#qu-lab", 0.05, 0.4), wordsIn("#qu-1", T.q1, 0.05), wordsIn("#qu-2", T.q2, 0.05), fadeIn("#qu-c", r2(T.q2 + 0.6), 0.5)].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
const CREDITS = [`Photos: Oculus headset, Evan-Amos (public domain); Palmer Luckey, Xuthoria (CC BY-SA 4.0; cut out and toned); Ghost Shark: to come`, "Map: Natural Earth · Logos: Anduril, Palantir"];
{
  const SOURCES = say("Sources: TechCrunch, Reuters, WSJ, Semafor, Rheinmetall"), DATE = say("Information as of 10 December 2026");
  files.endcard = scene({
    id: "endcard",
    out: false,
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 640px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); font-family: ${SERIF}; }
    #ec-logo { width: 500px; height: auto; }
    #ec-slogan { margin-top: 36px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 40px 0 36px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 42px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 72px; right: 72px; bottom: 262px; text-align: center; color: #5a5446; font-family: ${SERIF}; font-size: 28px; line-height: 1.34; }
    #ec-small p + p { margin-top: 8px; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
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
    js: [`tl.fromTo("#ec-ground", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power2.inOut" }, 0);`,
      blurIn("#ec-logo", 0.2), fadeIn(["#ec-slogan", "#ec-cta"], 0.22, 0.45),
      `tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "sine.inOut" }, 0.5);`,
      fadeIn("#ec-small", 0.4, 0.5)].join("\n    "),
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
  const G = -1, M = a.length, N = b.length;
  const D = Array.from({ length: M + 1 }, (_, i) => Float64Array.from({ length: N + 1 }, (_, j) => (i === 0 ? j * G : j === 0 ? i * G : 0)));
  for (let i = 1; i <= M; i++) for (let j = 1; j <= N; j++) D[i][j] = Math.max(D[i - 1][j - 1] + sim(a[i - 1], b[j - 1]), D[i - 1][j] + G, D[i][j - 1] + G);
  const match = new Array(M).fill(-1);
  for (let i = M, j = N; i > 0 && j > 0; ) {
    if (D[i][j] === D[i - 1][j - 1] + sim(a[i - 1], b[j - 1])) { if (sim(a[i - 1], b[j - 1]) > 0) match[i - 1] = j - 1; i--; j--; }
    else if (D[i][j] === D[i - 1][j] + G) i--;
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
    tl.to("#cap-fade", { opacity: 0, duration: 0.4, ease: "sine.in" }, ${r2(S.question.start - 0.4)});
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
    tl.to(["#chrome-tag", "#chrome-logo"], { opacity: 0, duration: 0.35, ease: "sine.in" }, ${r2(CHROME_END - 0.1)});
    window.__timelines["chrome"] = tl;
  </script>
</template>
`;

// ───────────────────────────── root ─────────────────────────────
const VOICE = Object.keys(LINE).map((id) => [LINE[id], r2(S[id].start + V[id])]);
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track, kind = "graphics") => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(start)}" data-duration="${r2(dur)}" data-track-index="${track}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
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
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
      #world { z-index: 1; }
      #captions { z-index: 7; }
      #chrome { z-index: 10; }
    </style>
  </head>
  <body>
    <!--
${SCENES.map((s) => `      ${s.id.padEnd(10)} ${s.start.toFixed(2).padStart(6)} - ${(s.start + s.dur).toFixed(2).padStart(6)} s`).join("\n")}
    -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920" data-fps="30">
      <div id="ground"></div>
${host("world", S.founder.start, r2(S.question.start - S.founder.start), 1)}
${SCENES.map((s) => host(s.id, s.start, s.dur, 2).replace("data-composition-src", `style="z-index: 2" data-composition-src`)).join("\n")}
${host("captions", 0, CHROME_END, 3, "captions")}
${host("chrome", 0, CHROME_END, 4)}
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
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
