// build-reel.mjs: writes every composition of "France 2027: the race for second place".
//
// Every on-screen line is checked against the brief (ONSCREEN below: fromBrief() refuses any
// sentence that isn't in it) and every beat is timed to the ElevenLabs voiceover
// (assets/audio/vo.json, from tools/process-vo.py). The headshots come from
// tools/prepare-heads.py (git-ignored).
//
// Colour code (the brief's): one accent, gold, for the candidate being discussed; everything
// else in neutral grey. No party colours, no flags, no logos.
//
// Run from this reel's folder. The France outline needs d3-geo, topojson-client and world-atlas
// (Natural Earth) in a scratch folder, never in the website:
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
const countriesTopo = req("world-atlas/countries-50m.json");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
// The "On screen" column of the timed script, and the words its "Visual" column puts on screen.
const ONSCREEN = `Who's the man who came out of nowhere?
What's at stake · Macron can't run (two-term limit) · The winner commands the army and holds the nuclear decision (art. 15) · No budget by 1 January, two years running: emergency "special laws" in December 2024 and December 2025 · 2027 budget: rejected by the National Assembly on 4 November, now in the Senate
First, the two he's chasing
Marine Le Pen · Rassemblement national · far right · leads the RN group in the National Assembly · 4th run: 3rd in 2012, runoffs in 2017 (33.9%) and 2022 (41.45%) · So far: 34–39% (Ifop) · Programme: €140bn savings by 2032 · constitutional referendum on immigration and "national preference" · end of birthright citizenship · Convicted on appeal (July 2026), eligible · Top court ruling possible by early April · Critics say: a constitutional rewrite by referendum (art. 11) would bypass Parliament (PS senator Eric Kerrouche) and could open "a major crisis" with the Constitutional Council (legal experts quoted by AFP) · "double discourse" on Russia (Gabriel Attal); the RN took a loan from a Russian bank in 2014 · her savings plan "doesn't add up" (Bruno Retailleau) · RN says: voters should decide by referendum; Russia cannot hope to dictate France's policy "through intimidation" (joint statement, 19 Sept)
Jean-Luc Mélenchon · La France insoumise · far left · 4th run: 4th in 2012 and 2017, 3rd in 2022 (21.95%, 421,420 votes short of the runoff) · So far: 17.5% (Ifop) · Programme (1,069 measures): €1,700 net minimum wage · retirement at 60 after 40 years (via 62 first) · compulsory ecological service · Critics say: LFI uses the Palestinian cause to win votes (from Bruno Retailleau on the right to Olivier Faure, PS) · LFI says: it is calling for international law and UN resolutions to be applied
David Lisnard · Nouvelle Énergie · liberal right · ex-Les Républicains (left March 2026) · mayor of Cannes since 2014 (re-elected 2026) · head of France's mayors' association (AMF) · first run · So far: 2% (June) → 15% (Ifop) · Programme: €80bn savings in year 1 → higher net wages · not every departing civil servant replaced · 40–50 "provinces" by referendum · Critics say: his liberalism is "very illiberal" politically and socially (quoted by LCP)
His obstacle · Centre and right, 4 candidates (so far): Lisnard 15% · Philippe 8–10% · Attal 3–3.5% · Retailleau 3% · For an open primary (online, January): Attal, Retailleau, Lisnard · Against: Philippe · 30 Nov, Senate dinner: no deal
If united behind him (so far): 22% vs Mélenchon 20% · Runoff: Le Pen 53–47 Lisnard (closest) · Le Pen 68–32 Mélenchon
Polls, not votes. · Gap for second: 2.5 pts · The right still hasn't picked its candidate.
Sources: Ifop-Fiducial, LCP, Public Sénat, Sénat, Vie publique, Europe 1, Euronews, AFP, Politis, AP, CS Monitor, Acteurs publics · Data as of 5 December 2026
Ifop-Fiducial, 27–30 Nov 2026. Voting intentions, not results.`;
const VISUAL = `Élysée, army, nuclear · 1 January · no budget · split Assembly hemicycle · far right (Le Pen), left (Mélenchon, Glucksmann), centre (Philippe, Attal), right (Retailleau, silhouette) · early April · 18 April · closest · right-and-centre candidate · 30 Nov: no deal`;
const flat = (s) => s.replace(/\*\*|==|\^\^/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const CORPUS = flat(ONSCREEN + " · " + VISUAL);
function fromBrief(...parts) {
  for (const p of parts) if (!CORPUS.includes(flat(p))) throw new Error(`Not in the brief's on-screen text: ${p}`);
}
const plain = (m) => m.replace(/\*\*|==/g, "");
const cap = (s) => s.replace(/^([^A-Za-zÀ-ÿ0-9]*)([a-zà-ÿ])/, (m, a, b) => a + b.toUpperCase());
// The brief's house rules: no "intelligence" or "spy" anywhere, no prediction in our own voice.
for (const bad of [/intelligen/i, /\bspy\b/i, /will win/i, /favourite/i]) if (bad.test(ONSCREEN)) throw new Error(`banned word: ${bad}`);

// ───────────────────────────── timing: the voice is the clock ─────────────────────────────
const VO = JSON.parse(readFileSync(join(ROOT, "assets/audio/vo.json"), "utf8"));
const vo = (n) => VO.lines[n - 1];
// Words match without punctuation, "$", "%" or the hyphens Whisper leaves on split compounds.
const norm = (s) => s.replace(/[.,?!:;$%]/g, "").replace(/^[-']+|[-']+$/g, "").toLowerCase();
const at = (n, word, k = 1) => {
  let c = 0;
  for (const x of vo(n).words) if (norm(x.text) === norm(word) && ++c === k) return x.start;
  throw new Error(`word "${word}" (#${k}) not found in voice line ${n}`);
};
const r2 = (v) => +(+v).toFixed(2);
const LEAD = 0.06, TAIL = 0.1;
const LINE = { hook: 1, stakes: 2, camps: 3, lepen: 4, melenchon: 5, lisnard: 6, primary: 7, united: 8, close: 9 };
// Silent holds after a line, so what's on screen can be read: the hook's question, the 2027 budget
// line (on screen only, not read), the map of the camps, the RN's reply, the Senate dinner and the
// closing line.
const HOLD = { hook: 0.5, stakes: 2.6, camps: 1.0, lepen: 0.4, primary: 0.8, close: 1.4 };
const V = Object.fromEntries(Object.keys(LINE).map((k) => [k, k === "hook" ? 0.05 : LEAD]));
// w(beat, word): when a word is spoken, in the beat's own time.
const w = (beat, word, k = 1) => r2(V[beat] + at(LINE[beat], word, k));
const SCENES = [
  ...Object.keys(LINE).map((id) => ({ id, dur: r2(V[id] + vo(LINE[id]).dur + TAIL + (HOLD[id] || 0)) })),
  { id: "endcard", dur: 3.2 },
];
const S = Object.fromEntries(SCENES.map((s) => [s.id, s]));
let t = 0;
for (const s of SCENES) { s.start = r2(t); t += s.dur; }
const TOTAL = r2(t);
const CHROME_END = S.endcard.start;

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98", DARK_GOLD = "#9A6E2E";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Tinos and Anton have no →: draw it, in the text's own colour.
const ARROW = `<svg class="glyph glyph-arrow" viewBox="0 0 100 60" aria-label="→"><path d="M0 24 H70 V8 L100 30 L70 52 V36 H0 Z" /></svg>`;
const glyph = (s) => s.replace(/→/g, ARROW);
// Inline markup: **words** gold and bold.
const md = (s) => glyph(esc(s)).replace(/\*\*(.+?)\*\*/g, '<b class="g">$1</b>');
// A gold band sweeps in under ==phrase== while its words wipe from cream to navy.
const hl = (id, text) => `<span class="cx-w hlx" id="${id}"><span class="hlx-band" data-layout-allow-occlusion></span><span class="hlx-txt" data-layout-allow-overflow>${esc(text)}</span></span>`;
function words(markup, pfx) {
  const out = [];
  const re = /==(.+?)==|\*\*(.+?)\*\*|(\S+)/g;
  let m, k = 0;
  while ((m = re.exec(markup))) {
    if (m[1]) out.push(hl(`${pfx}-hl${++k}`, m[1]));
    else if (m[2]) out.push(...m[2].split(" ").map((x) => `<span class="cx-w g">${glyph(esc(x))}</span>`));
    else out.push(`<span class="cx-w">${glyph(esc(m[3]))}</span>`);
  }
  return out.join(" ");
}
// Motion is calm and even: every reveal takes at least 0.45 s on a gentle ease (sine or power2),
// fades cross rather than cut, and nothing snaps.
const sweep = (id, t0) => `tl.fromTo("#${id} .hlx-band", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.6, ease: "sine.inOut" }, ${r2(t0)});
    tl.fromTo("#${id} .hlx-txt", { backgroundPosition: "100% 0%" }, { backgroundPosition: "0% 0%", duration: 0.6, ease: "sine.inOut" }, ${r2(t0)});`;
const wordsIn = (sel, t0) => `tl.fromTo("${sel} .cx-w", { opacity: 0, y: 10, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power2.out", stagger: 0.035 }, ${r2(t0)});`;
const fadeIn = (sel, t0, d = 0.5) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0 }, { opacity: 1, duration: ${Math.max(d, 0.45)}, ease: "sine.out" }, ${r2(t0)});`;
const fadeOut = (sel, t0, d = 0.4) => `tl.to(${JSON.stringify(sel)}, { opacity: 0, duration: ${Math.max(d, 0.35)}, ease: "sine.in" }, ${r2(t0)});`;
const riseIn = (sel, t0, d = 0.6) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: ${d}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 12, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power2.out" }, ${r2(t0)});`;
const toGold = (sel, t0) => `tl.to(${JSON.stringify(sel)}, { color: "${GOLD}", duration: 0.6, ease: "sine.inOut" }, ${r2(t0)});`;

const BASE_CSS = `    .glyph { display: inline-block; fill: currentColor; vertical-align: -0.04em; }
    .glyph-arrow { width: 0.9em; height: 0.54em; vertical-align: 0.05em; }
    .g { color: var(--color-gold, #d9a955); }
    b.g, .cx-w.g { font-weight: 700; }
    .cx-anton .cx-w.g { font-weight: 400; }
    .hlx { position: relative; display: inline-block; white-space: nowrap; }
    .hlx-band { position: absolute; left: -0.12em; right: -0.12em; top: 6%; bottom: 2%; background: var(--color-gold, #d9a955); }
    .hlx-txt { position: relative; display: inline-block; padding: 0 0.12em; margin: 0 -0.12em; color: transparent; background-image: linear-gradient(to right, #13213a 50%, #f4f1ea 50%); background-size: 200% 100%; background-position: 100% 0%; -webkit-background-clip: text; background-clip: text; }
    .t-title { position: absolute; left: 72px; top: 318px; font-family: "Anton", sans-serif; text-transform: uppercase; font-size: 112px; line-height: 0.96; color: var(--color-cream, #f4f1ea); }
    .t-label { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-gold, #d9a955); }
    .t-foot { font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; line-height: 1.22; color: rgba(244, 241, 234, 0.66); }`;
// A scene with xf > 0 starts xf seconds early and dissolves in over the scene before it; its own
// timeline (tl, timed to the voice) then runs from xf, so every cue stays on its word. Starting
// states (what is hidden, where the silhouette sits) go on `init`, which runs from the scene's
// first frame: a set at 0 on tl would only land at xf, so during the dissolve the scene would
// show its finished state and then pop back.
const XF = { stakes: 0.6, camps: 0.6, lepen: 0.6, melenchon: 0.6, lisnard: 0.6, primary: 0.6, united: 0.6, close: 0.6, endcard: 0.7 };
function scene({ id, style = "", body, js, bg = true }) {
  const xf = XF[id] || 0;
  return `<template>
  <!-- Generated by tools/build-reel.mjs from the brief. Edit the generator, then re-run it. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #${id}-xf { position: absolute; inset: 0;${bg ? " background: var(--color-navy, #13213a);" : ""} }
${BASE_CSS}
${HEAD_CSS}
${BG_CSS}
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    <div id="${id}-xf">
${body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline(), init = gsap.timeline();
    ${js}
    const root = gsap.timeline({ paused: true });
    root.add(init, 0);
    ${xf ? `root.fromTo("#${id}-xf", { opacity: 0 }, { opacity: 1, duration: ${xf}, ease: "sine.inOut" }, 0);\n    ` : ""}root.add(tl, ${xf});
    window.__timelines["${id}"] = root;
  </script>
</template>
`;
}
const files = {};

// ───────────────────────────── headshots: one round crop for everyone ─────────────────────────────
// tools/prepare-heads.py makes them alike (same eye line, scale, backdrop and light). The candidate
// being discussed is in colour with a gold ring; anyone else is in grey with a grey ring.
const NAMES = { lepen: "Marine Le Pen", melenchon: "Jean-Luc Mélenchon", lisnard: "David Lisnard", philippe: "Édouard Philippe", attal: "Gabriel Attal", retailleau: "Bruno Retailleau" };
const HEAD_CSS = `    .head { position: absolute; }
    .head-clip { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; background: #1b2c4a; }
    .head-clip img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .head-ring { position: absolute; inset: -10px; border-radius: 50%; border: 3px solid ${GOLD}; }
    .head-ring.is-grey { border-color: rgba(138, 143, 152, 0.75); }`;
const head = (id, who, { cx, cy, d }, { grey = false, ring = "gold" } = {}) => `    <div id="${id}" class="head" style="left:${cx - d / 2}px; top:${cy - d / 2}px; width:${d}px; height:${d}px">
      <div class="head-clip"><img class="head-col" src="assets/footage/head-${who}.jpg" alt="${esc(NAMES[who])}" />${grey ? `<img class="head-gr" src="assets/footage/head-${who}-grey.jpg" alt="${esc(NAMES[who])}, in grey" />` : ""}</div>
      <div class="head-ring${ring === "grey" ? " is-grey" : ""}"></div>
    </div>`;

// ───────────────────────────── the drawn backgrounds: France, faint ─────────────────────────────
// No plain navy: behind every screen, the outline of France (Natural Earth) a shade off the navy,
// with a hairline coast and a slow push-in. Its contrast is low by design.
const FR = (() => {
  const all = topojson.feature(countriesTopo, countriesTopo.objects.countries).features;
  const f = all.find((c) => c.properties.name === "France");
  const polys = (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).filter((p) => {
    const [lo, la] = d3geo.geoCentroid({ type: "Polygon", coordinates: p });
    return lo > -6 && lo < 11 && la > 41 && la < 52; // metropolitan France and Corsica
  });
  return { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: polys } };
})();
const BG_CSS = `    .frbg { position: absolute; inset: 0; transform-origin: 50% 45%; }
    .frbg > svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .frbg-land { fill: #1a2b48; stroke: rgba(244, 241, 234, 0.15); stroke-width: 1.4px; stroke-linejoin: round; }
    .frbg.is-cream .frbg-land { fill: rgba(19, 33, 58, 0.045); stroke: rgba(19, 33, 58, 0.15); }`;
function franceBg(id, box, dur, { cls = "", mask = "", push = 1.05 } = {}) {
  const proj = d3geo.geoMercator().fitExtent([[box.x0, box.y0], [box.x1, box.y1]], FR);
  const d = d3geo.geoPath(proj).digits(1)(FR);
  return {
    body: `    <div id="${id}-bg" class="frbg ${cls}"${mask ? ` style="-webkit-mask-image: ${mask}; mask-image: ${mask}"` : ""} data-layout-allow-overflow><svg viewBox="0 0 1080 1920" data-layout-allow-overflow><path class="frbg-land" d="${d}" /></svg></div>`,
    js: `tl.fromTo("#${id}-bg", { scale: 1 }, { scale: ${push}, duration: ${r2(dur)}, ease: "none" }, 0);`,
  };
}
const MASK_LOW = "linear-gradient(to bottom, #000 0px, #000 1150px, transparent 1420px)";

// The silhouette's three places: big in the hook (and at the reveal), small in the corner under
// the logo, and the card portrait's place. Its element is 420 px; it moves by transform only.
const BIG = { cx: 540, cy: 700, d: 420 };
const CORNER = { cx: 952, cy: 356, d: 112 };
const PIC = { cx: 222, cy: 468, d: 300 };
const move = (to) => ({ x: to.cx - BIG.cx, y: to.cy - BIG.cy, scale: r2(to.d / BIG.d * 10000) / 10000 });
const SIL_CSS = `    .sil { position: absolute; left: ${BIG.cx - BIG.d / 2}px; top: ${BIG.cy - BIG.d / 2}px; width: ${BIG.d}px; height: ${BIG.d}px; transform-origin: 50% 50%; }
    .sil .head-clip img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .sil-ring { position: absolute; left: 0; top: 0; width: ${BIG.d}px; height: ${BIG.d}px; overflow: visible; }
    .sil-ring circle { fill: none; }
    .sil-q { position: absolute; left: 0; right: 0; top: 74px; text-align: center; font-family: "Anton", sans-serif; font-size: 230px; line-height: 1; }`;
const silBody = (id, { photo = false } = {}) => `    <div id="${id}" class="sil">
      <div class="head-clip"><img src="assets/footage/head-silhouette.jpg" alt="A grey silhouette: the man who came out of nowhere" />${photo ? `<img id="${id}-photo" src="assets/footage/head-lisnard.jpg" alt="David Lisnard" style="opacity:0" />` : ""}</div>
      <svg class="sil-ring" viewBox="0 0 ${BIG.d} ${BIG.d}"><circle id="${id}-ring" cx="${BIG.d / 2}" cy="${BIG.d / 2}" r="${BIG.d / 2 + 10}" /></svg>
      <div id="${id}-q" class="sil-q">?</div>
    </div>`;
// The brief's grey silhouette with a navy "?" (5:1 on the grey). The ring is gold while he's the
// subject (the hook, the reveal) and grey while he waits in the corner.
const RING_BIG = 4, RING_CORNER = r2(3 / (CORNER.d / BIG.d)), RING_PIC = r2(3 / (PIC.d / BIG.d));

// ───────────────────────────── 1 · HOOK ─────────────────────────────
{
  fromBrief("Who's the man who came out of nowhere?");
  const bg = franceBg("hook", { x0: 80, y0: 300, x1: 1000, y1: 1220 }, S.hook.dur, { mask: "linear-gradient(to bottom, #000 0px, #000 950px, transparent 1300px)" });
  files.hook = scene({
    id: "hook",
    style: `    #hook-text { position: absolute; left: 72px; right: 72px; bottom: 340px; }
    #hook-kicker { margin-bottom: 18px; }
    #hook-h { font-size: 128px; line-height: 0.95; color: var(--color-cream, #f4f1ea); }
    #hook-h span { display: block; }`,
    body: `${bg.body}
${head("hook-lp", "lepen", { cx: 190, cy: 740, d: 250 }, { grey: true, ring: "grey" })}
${head("hook-jlm", "melenchon", { cx: 890, cy: 740, d: 250 }, { grey: true, ring: "grey" })}
    <div id="hook-text">
      <p id="hook-kicker" class="t-label">France's 2027 polls</p>
      <h1 id="hook-h" class="cx-anton"><span>Who's the man</span><span>who came <b class="g">out</b></span><span class="g">of nowhere?</span></h1>
    </div>`,
    js: `${bg.js}
    // Frame 0 already reads: the cover is the question, the two known faces and the "?".
    tl.fromTo(["#hook-lp", "#hook-jlm"], { scale: 1 }, { scale: 1.03, duration: ${S.hook.dur}, ease: "none" }, 0);
    ${fadeOut(["#hook-lp", "#hook-jlm"], r2(S.hook.dur - 0.8), 0.6)}`,
  });
}

// ───────────────────────────── THE SILHOUETTE: from the hook to the corner, until the reveal ─────────────────────────────
{
  const tMove = r2(S.hook.dur - 0.75), c = move(CORNER);
  files.sil = `<template>
  <!-- Generated by tools/build-reel.mjs. The man who came out of nowhere: a grey silhouette with
       a "?", centre stage in the hook, then in the corner under the logo until the reveal. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
${HEAD_CSS}
${SIL_CSS}
  </style>
  <div id="root" data-composition-id="sil" data-width="1080" data-height="1920">
${silBody("sq")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.set("#sq-ring", { attr: { "stroke-width": ${RING_BIG} }, stroke: "${GOLD}" }, 0);
    tl.set("#sq-q", { color: "${NAVY}" }, 0);
    tl.to("#sq", { x: ${c.x}, y: ${c.y}, scale: ${c.scale}, duration: 1.1, ease: "sine.inOut" }, ${tMove});
    tl.to("#sq-ring", { attr: { "stroke-width": ${RING_CORNER} }, stroke: "${GREY}", duration: 1.1, ease: "sine.inOut" }, ${tMove});
    window.__timelines["sil"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── 2 · WHAT'S AT STAKE ─────────────────────────────
const ICON = {
  // the Élysée: a pediment on columns
  elysee: `<path d="M12 36 L50 16 L88 36 Z" /><path d="M14 41 H86" /><path d="M22 46 V76 M36 46 V76 M50 46 V76 M64 46 V76 M78 46 V76" /><path d="M12 80 H88 M8 87 H92" />`,
  // the army: a shield with two chevrons
  army: `<path d="M50 12 L80 23 V48 C80 67 67 80 50 88 C33 80 20 67 20 48 V23 Z" /><path d="M35 44 L50 54 L65 44" /><path d="M35 58 L50 68 L65 58" />`,
  // nuclear: an atom
  nuclear: `<ellipse cx="50" cy="50" rx="38" ry="13" /><ellipse cx="50" cy="50" rx="38" ry="13" transform="rotate(60 50 50)" /><ellipse cx="50" cy="50" rx="38" ry="13" transform="rotate(120 50 50)" /><circle cx="50" cy="50" r="5" class="fill" />`,
};
{
  const T1 = "Macron ==can't run== (two-term limit)";
  const T2 = "The winner ==commands the army== and holds the ==nuclear decision== (art. 15)";
  const H2 = "No budget by 1 January, two years running:";
  const SUB = 'emergency "special laws" in December 2024 and December 2025';
  const T4 = "**2027 budget:** rejected by the National Assembly on 4 November, now in the Senate";
  fromBrief("What's at stake", plain(T1), plain(T2), H2 + " " + SUB, plain(T4), "Élysée, army, nuclear");
  const tMac = w("stakes", "Macron"), tWin = w("stakes", "winner"), tCom = w("stakes", "commands"), tNuc = w("stakes", "nuclear");
  const tBud = w("stakes", "budget"), tTwo = w("stakes", "Two"), tRow = w("stakes", "row"), tNone = w("stakes", "none"), tJan = w("stakes", "January");
  const icons = [["elysee", "Élysée", 230], ["army", "Army", 540], ["nuclear", "Nuclear", 850]];
  // A hemicycle as a pictogram (seats evenly spaced, all grey: no seat counts implied).
  const seats = (cx, cy, radii, step, r, cls) => {
    const L = [], Rr = [];
    for (const rad of radii) {
      const n = Math.max(4, Math.round((Math.PI * rad) / step));
      for (let i = 0; i <= n; i++) {
        const a = Math.PI - (Math.PI * i) / n, x = r2(cx + rad * Math.cos(a)), y = r2(cy - rad * Math.sin(a));
        (i < n / 2 ? L : Rr).push(`<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" />`);
      }
    }
    return [L.join(""), Rr.join("")];
  };
  const [aL, aR] = seats(300, 1196, [70, 88, 106, 124, 142], 15, 5, "seat");
  const [sL, sR] = seats(790, 1196, [40, 56, 72], 14, 4.2, "seat seat-sen");
  const bg = franceBg("stakes", { x0: 300, y0: 640, x1: 1260, y1: 1600 }, S.stakes.dur + XF.stakes, { mask: MASK_LOW });
  files.stakes = scene({
    id: "stakes",
    style: `    .ic { position: absolute; top: 500px; width: 200px; height: 250px; text-align: center; color: rgba(244, 241, 234, 0.82); }
    .ic svg { display: block; width: 200px; height: 200px; overflow: visible; }
    .ic .ic-c { fill: rgba(244, 241, 234, 0.04); stroke: currentColor; stroke-width: 2.5; }
    .ic .ic-g { fill: none; stroke: currentColor; stroke-width: 3.2; stroke-linejoin: round; stroke-linecap: round; }
    .ic .ic-g .fill { fill: currentColor; }
    .ic-lab { margin-top: 16px; color: currentColor; }
    .ln { position: absolute; left: 72px; right: 72px; top: 850px; font-family: "Tinos", "Times New Roman", serif; font-size: 54px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    #st-l2 { top: 960px; }
    #st-s2 { position: absolute; inset: 0; }
    #st-h2 { position: absolute; left: 72px; right: 72px; top: 462px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 44px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    .cal { position: absolute; top: 540px; width: 290px; height: 316px; border-radius: 6px; overflow: hidden; background: var(--color-cream, #f4f1ea); color: var(--color-navy, #13213a); text-align: center; transform-origin: 50% 0%; }
    .cal-top { height: 58px; background: #8a8f98; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; line-height: 58px; letter-spacing: 0.14em; text-transform: uppercase; }
    .cal-day { margin-top: 10px; font-family: "Anton", sans-serif; font-size: 150px; line-height: 1; }
    .cal-yr { margin-top: 8px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 38px; }
    .stamp { position: absolute; left: 25px; top: 136px; width: 240px; }
    .stamp-in { transform: rotate(-9deg); border: 5px solid ${DARK_GOLD}; padding: 7px 0 5px; font-family: "Anton", sans-serif; font-size: 48px; line-height: 1; letter-spacing: 0.04em; color: ${DARK_GOLD}; background: rgba(244, 241, 234, 0.85); }
    #st-sub { position: absolute; left: 72px; right: 72px; top: 890px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 34px; line-height: 1.2; color: rgba(244, 241, 234, 0.88); }
    #st-hemi { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    .seat { fill: #8a8f98; }
    .seat-sen { fill: ${GOLD}; }
    .hemi-lab { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.12em; text-transform: uppercase; fill: rgba(244, 241, 234, 0.75); }
    #st-arrow { fill: rgba(244, 241, 234, 0.75); }
    #st-l4 { top: 1262px; font-size: 38px; }`,
    body: `${bg.body}
    <h2 id="st-title" class="t-title">What's <span class="g">at stake</span></h2>
    <div id="st-s1">
${icons.map(([k, lab, cx], i) => `      <div id="st-ic${i}" class="ic" style="left:${cx - 100}px"><svg viewBox="0 0 200 200"><circle class="ic-c" cx="100" cy="100" r="96" /><g class="ic-g" transform="translate(45 45) scale(1.1)">${ICON[k]}</g></svg><div class="ic-lab t-label">${esc(lab)}</div></div>`).join("\n")}
      <p id="st-l1" class="ln">${words(T1, "st1")}</p>
      <p id="st-l2" class="ln">${words(T2, "st2")}</p>
    </div>
    <div id="st-s2">
      <p id="st-h2">${words(H2, "sth")}</p>
${[["2025", 200], ["2026", 590]].map(([yr, x], i) => `      <div id="st-cal${i}" class="cal" style="left:${x}px"><div class="cal-top">January</div><div class="cal-day" data-layout-allow-overlap>1</div><div class="cal-yr" data-layout-allow-overlap>${yr}</div><div id="st-stamp${i}" class="stamp" data-layout-allow-overlap><div class="stamp-in">NO BUDGET</div></div></div>`).join("\n")}
      <p id="st-sub">${esc(SUB)}</p>
      <svg id="st-hemi" viewBox="0 0 1080 1920">
        <g id="st-hl">${aL}</g><g id="st-hr">${aR}</g>
        <g id="st-sen">${sL}${sR}</g>
        <path id="st-arrow" d="M492 1166 H572 V1152 L604 1172 L572 1192 V1178 H492 Z" />
        <text class="hemi-lab" x="300" y="1236" text-anchor="middle">National Assembly</text>
        <text class="hemi-lab" x="790" y="1236" text-anchor="middle">Senate</text>
      </svg>
      <p id="st-l4" class="ln">${words(T4, "st4")}</p>
    </div>`,
    js: [
      bg.js,
      blurIn("#st-title", 0.0),
      ...icons.map((_, i) => riseIn(`#st-ic${i}`, 0.25 + i * 0.22, 0.65)),
      // Macron can't run: the Élysée lights; the winner's powers: the army, then nuclear
      toGold("#st-ic0", tMac - 0.1),
      wordsIn("#st-l1", tMac - 0.15), sweep("st1-hl1", w("stakes", "can't") - 0.1),
      `tl.to("#st-l1", { opacity: 0.6, duration: 0.6, ease: "sine.inOut" }, ${r2(tWin - 0.3)});`,
      `tl.to("#st-ic0", { color: "rgba(244, 241, 234, 0.82)", duration: 0.6, ease: "sine.inOut" }, ${r2(tWin - 0.3)});`,
      wordsIn("#st-l2", tWin - 0.12), sweep("st2-hl1", tCom - 0.1), toGold("#st-ic1", tCom - 0.1),
      sweep("st2-hl2", tNuc - 0.1), toGold("#st-ic2", tNuc - 0.1),
      fadeOut("#st-s1", tBud - 0.45, 0.45),
      // the budget: two New Year's Days without one, then the 2027 bill
      `init.set(["#st-stamp0", "#st-stamp1", "#st-sub", "#st-hemi", "#st-l4"], { opacity: 0 }, 0);`,
      `tl.fromTo("#st-cal0", { rotationX: -80, opacity: 0, transformPerspective: 900 }, { rotationX: 0, opacity: 1, duration: 0.8, ease: "power2.out" }, ${r2(tBud - 0.1)});`,
      `tl.fromTo("#st-cal1", { rotationX: -80, opacity: 0, transformPerspective: 900 }, { rotationX: 0, opacity: 1, duration: 0.8, ease: "power2.out" }, ${r2(tBud + 0.3)});`,
      wordsIn("#st-h2", tTwo - 0.15),
      `tl.fromTo("#st-stamp0", { opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" }, ${r2(tRow - 0.05)});`,
      `tl.fromTo("#st-stamp1", { opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" }, ${r2(tNone - 0.05)});`,
      fadeIn("#st-sub", tRow + 0.2, 0.6),
      // the 2027 bill (on screen only): rejected by a split Assembly, now in the Senate
      fadeIn("#st-hemi", tNone - 0.2, 0.6),
      fadeIn("#st-l4", tNone, 0.5), wordsIn("#st-l4", tNone),
      `tl.to("#st-hl", { x: -12, duration: 0.8, ease: "sine.inOut" }, ${r2(tNone + 0.6)});`,
      `tl.to("#st-hr", { x: 12, duration: 0.8, ease: "sine.inOut" }, ${r2(tNone + 0.6)});`,
      `tl.fromTo("#st-arrow", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out", immediateRender: false }, ${r2(tJan - 0.2)});`,
      `tl.fromTo("#st-sen", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "sine.out", immediateRender: false }, ${r2(tJan)});`,
      `init.set(["#st-sen", "#st-arrow"], { opacity: 0 }, 0);`,
    ].join("\n    "),
  });
}

// ───────────────────────────── 3 · THE CAMPS: "First, the two he's chasing." ─────────────────────────────
{
  fromBrief("First, the two he's chasing", "far right (Le Pen), left (Mélenchon, Glucksmann), centre (Philippe, Attal), right (Retailleau, silhouette)");
  // A left-to-right arc, like the Assembly seen from the chair: left, centre, right, far right.
  const C = { x: 540, y: 1290, r: 420 };
  const camps = [
    ["Left", 155, [["Mélenchon", true], ["Glucksmann", false]]],
    ["Centre", 112, [["Philippe", false], ["Attal", false]]],
    ["Right", 68, [["Retailleau", false], ["?", false]]],
    ["Far right", 25, [["Le Pen", true]]],
  ].map(([lab, deg, names]) => {
    const a = (deg * Math.PI) / 180;
    return { lab, names, x: r2(C.x + C.r * Math.cos(a)), y: r2(C.y - C.r * Math.sin(a)) };
  });
  const tTwo = w("camps", "two");
  const bg = franceBg("camps", { x0: 120, y0: 560, x1: 1080, y1: 1520 }, S.camps.dur + XF.camps, { mask: MASK_LOW });
  files.camps = scene({
    id: "camps",
    style: `    #cp-title { font-size: 104px; }
    #cp-arc { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #cp-arc path { fill: none; stroke: rgba(244, 241, 234, 0.32); stroke-width: 3; }
    .cp-dot { fill: #8a8f98; stroke: #13213a; stroke-width: 4; }
    .cp { position: absolute; width: 260px; margin-left: -130px; text-align: center; }
    .cp-lab { margin-bottom: 62px; color: rgba(244, 241, 234, 0.6); }
    .cp-n { font-family: "Tinos", "Times New Roman", serif; font-size: 36px; line-height: 1.25; color: rgba(244, 241, 234, 0.62); }
    .cp-q { display: inline-block; width: 44px; height: 44px; border-radius: 50%; border: 2px solid rgba(138, 143, 152, 0.9); background: #2a3a58; font-family: "Anton", sans-serif; font-size: 28px; line-height: 40px; color: rgba(244, 241, 234, 0.85); }`,
    body: `${bg.body}
    <h2 id="cp-title" class="t-title">First, <span class="g">the two</span><br />he's chasing</h2>
    <svg id="cp-arc" viewBox="0 0 1080 1920">
      <path id="cp-path" d="M${C.x - C.r} ${C.y} A${C.r} ${C.r} 0 0 1 ${C.x + C.r} ${C.y}" pathLength="1" stroke-dasharray="1 1" />
${camps.map((c, i) => `      <circle id="cp-dot${i}" class="cp-dot" cx="${c.x}" cy="${c.y}" r="12" />`).join("\n")}
    </svg>
${camps.map((c, i) => `    <div id="cp-${i}" class="cp" style="left:${c.x}px; top:${r2(c.y - 66)}px"><div class="cp-lab t-label">${esc(c.lab)}</div>${c.names.map(([n, hot], j) => (n === "?" ? `<div class="cp-n"><span class="cp-q">?</span></div>` : `<div id="cp-${i}-${j}" class="cp-n${hot ? " is-hot" : ""}">${esc(n)}</div>`)).join("")}</div>`).join("\n")}`,
    js: [
      bg.js,
      blurIn("#cp-title", 0.0),
      `tl.fromTo("#cp-path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.0, ease: "sine.inOut" }, 0.05);`,
      ...camps.map((_, i) => riseIn(`#cp-${i}`, 0.25 + i * 0.16, 0.6)),
      ...camps.map((_, i) => fadeIn(`#cp-dot${i}`, 0.25 + i * 0.16, 0.5)),
      // the two he's chasing light up: Le Pen and Mélenchon
      `tl.to(".cp-n.is-hot", { color: "${GOLD}", fontWeight: 700, duration: 0.6, ease: "sine.inOut" }, ${r2(tTwo - 0.1)});`,
      `tl.to(["#cp-dot0", "#cp-dot3"], { fill: "${GOLD}", duration: 0.6, ease: "sine.inOut" }, ${r2(tTwo - 0.1)});`,
    ].join("\n    "),
  });
}

// ───────────────────────────── THE CANDIDATE CARD: one layout for all three ─────────────────────────────
// Portrait left; name, party and position, role on the right; the "so far" poll band across;
// below, one panel at a time (record, programme, courts, critics, the party's reply), each on
// its words.
const BAND = { x0: 72, w: 560, max: 40 }; // the poll bar: 0-40%, the same scale on every card
const bandPx = (v) => r2((v / BAND.max) * BAND.w);
const FOOT_IFOP = "Ifop-Fiducial, 27–30 Nov 2026. Voting intentions, not results.";
const CARD_CSS = `    .cd-head { position: absolute; left: 410px; right: 72px; top: 318px; }
    .cd-name { font-size: 92px; line-height: 0.95; color: var(--color-cream, #f4f1ea); }
    .cd-name span { display: block; }
    .cd-party { margin-top: 18px; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 34px; line-height: 1.2; color: rgba(244, 241, 234, 0.9); }
    .cd-role { margin-top: 6px; font-family: "Tinos", "Times New Roman", serif; font-size: 30px; line-height: 1.2; color: rgba(244, 241, 234, 0.75); }
    .cd-band { position: absolute; left: ${BAND.x0}px; right: 72px; top: 672px; height: 140px; }
    .cd-band .t-label { position: absolute; left: 0; top: 2px; }
    .cd-track { position: absolute; left: 0; top: 48px; width: ${BAND.w}px; height: 24px; background: rgba(244, 241, 234, 0.1); }
    .cd-fill { position: absolute; left: 0; top: 0; height: 100%; width: ${BAND.w}px; background: ${GOLD}; transform-origin: 0 50%; }
    .cd-range { position: absolute; top: 0; height: 100%; background: rgba(217, 169, 85, 0.45); }
    .cd-num { position: absolute; right: 0; top: -8px; text-align: right; font-size: 88px; line-height: 1; color: ${GOLD}; }
    .cd-src { font-family: "Tinos", "Times New Roman", serif; font-size: 28px; text-transform: none; color: rgba(244, 241, 234, 0.72); margin-left: 10px; }
    .cd-pre { position: absolute; right: 0; top: -44px; white-space: nowrap; font-family: "Tinos", "Times New Roman", serif; font-size: 30px; color: rgba(244, 241, 234, 0.8); }
    .cd-band .t-foot { position: absolute; left: 0; top: 88px; }
    .pn { position: absolute; left: 72px; right: 72px; top: 846px; height: 470px; }
    .pn > .t-label { margin-bottom: 26px; }
    .pn-strip { display: inline-block; padding: 9px 16px 7px; margin-bottom: 20px; background: #8a8f98; color: var(--color-navy, #13213a); font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 28px; letter-spacing: 0.14em; text-transform: uppercase; }
    .pn-strip.is-reply { background: rgba(244, 241, 234, 0.14); color: var(--color-cream, #f4f1ea); }
    .pg { display: flex; flex-direction: column; gap: 20px; }
    .pg-row { position: relative; padding-left: 34px; font-family: "Tinos", "Times New Roman", serif; font-size: 40px; line-height: 1.18; color: var(--color-cream, #f4f1ea); }
    .pg-row::before { content: ""; position: absolute; left: 0; top: 17px; width: 14px; height: 14px; background: var(--color-brass, #b8873b); }
    .pg-line { font-family: "Tinos", "Times New Roman", serif; font-size: 40px; line-height: 1.18; color: var(--color-cream, #f4f1ea); }
    .pg-hero { display: flex; align-items: center; gap: 26px; margin-bottom: 6px; }
    .pg-big { flex: none; font-family: "Anton", sans-serif; font-size: 112px; line-height: 1; color: ${GOLD}; }
    .pg-lab { font-family: "Tinos", "Times New Roman", serif; font-size: 40px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    .cr { display: flex; flex-direction: column; gap: 16px; }
    .cr-q { font-family: "Tinos", "Times New Roman", serif; font-size: 33px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }
    .cr-by { font-style: italic; color: rgba(244, 241, 234, 0.7); }
    .cr-note { margin-top: 4px; font-family: "Tinos", "Times New Roman", serif; font-size: 29px; line-height: 1.2; color: rgba(244, 241, 234, 0.78); }
    .pn-c { position: absolute; left: 0; right: 0; }
    .tl-svg { position: absolute; left: -72px; top: -846px; width: 1080px; height: 1920px; overflow: visible; }
    .tl-line { stroke: rgba(244, 241, 234, 0.35); stroke-width: 3; }
    .tl-dot { fill: #8a8f98; stroke: #13213a; stroke-width: 4; }
    .tl-dot.is-now { fill: ${GOLD}; }
    .tln { position: absolute; width: 230px; margin-left: -115px; text-align: center; }
    .tln-yr { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 36px; color: var(--color-cream, #f4f1ea); }
    .tln-res { font-family: "Tinos", "Times New Roman", serif; font-size: 30px; line-height: 1.2; color: rgba(244, 241, 234, 0.82); }
    .tln-res b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 44px; color: var(--color-cream, #f4f1ea); }
    .tln.is-now .tln-yr, .tln.is-now .tln-res { color: ${GOLD}; }
    .ct-m { font-family: "Tinos", "Times New Roman", serif; font-size: 28px; fill: rgba(244, 241, 234, 0.62); }
    .ct-d { position: absolute; white-space: nowrap; font-family: "Tinos", "Times New Roman", serif; font-size: 32px; line-height: 1.2; color: rgba(244, 241, 234, 0.86); }
    .tl-note { position: absolute; left: 348px; width: 460px; top: 300px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 32px; color: rgba(244, 241, 234, 0.85); }`;
// A record timeline: four runs, the current one in gold.
function timelinePanel(pid, nodes, note) {
  const X = [150, 400, 650, 900], Y = 1040; // absolute
  return `    <div id="${pid}" class="pn">
      <div class="t-label">Record</div>
      <svg class="tl-svg" viewBox="0 0 1080 1920"><line class="tl-line" x1="${X[0]}" y1="${Y}" x2="${X[3]}" y2="${Y}" />${X.map((x, i) => `<circle id="${pid}-d${i}" class="tl-dot${i === 3 ? " is-now" : ""}" cx="${x}" cy="${Y}" r="13" />`).join("")}</svg>
${nodes.map(([yr, res], i) => `      <div id="${pid}-n${i}" class="tln${i === 3 ? " is-now" : ""}" style="left:${X[i] - 72}px; top:${Y - 846 - 74}px"><div class="tln-yr">${yr}</div><div style="height:42px"></div><div class="tln-res">${res}</div></div>`).join("\n")}
${note ? `      <p id="${pid}-note" class="tl-note">${esc(note)}</p>` : ""}
    </div>`;
}
// A list; with hero, the first row leads with its figure, big (e.g. "€140bn" + "savings by 2032").
const listPanel = (pid, title, rows, hero) => `    <div id="${pid}" class="pn">
      <div class="t-label">${esc(title)}</div>
      <div class="pg">${rows.map((r, i) => (i === 0 && hero ? `<div id="${pid}-r0" class="pg-hero"><span class="pg-big">${esc(hero)}</span><span class="pg-lab">${md(r.replace(/^\*\*.+?\*\*\s*/, ""))}</span></div>` : `<div id="${pid}-r${i}" class="pg-row">${md(r)}</div>`)).join("")}</div>
    </div>`;
// Critics: a grey strip, then each line with who said it; they stay up, and the party's reply,
// where one is on record, comes in under them.
const critic = (id, q, by, note) => `<div id="${id}"><p class="cr-q">${md(cap(q))}${by ? `<span class="cr-by"> (${esc(by)})</span>` : ""}</p>${note ? `<p class="cr-note">${esc(cap(note))}</p>` : ""}</div>`;
const criticsPanel = (pid, list, reply, { top, repTop } = {}) => `    <div id="${pid}" class="pn"${top ? ` style="top: ${top}px"` : ""}>
      <div class="pn-strip">Critics say</div>
      <div class="cr">${list.map((c, ci) => critic(`${pid}-${ci}`, ...c)).join("")}</div>
    </div>
${reply ? `    <div id="${pid}-rep" class="pn" style="top: ${repTop}px"><div class="pn-strip is-reply">${esc(reply[0])}</div><div class="cr">${critic(`${pid}-rq`, reply[1], reply[2])}</div></div>` : ""}`;

function card({ id, who, nameLines, party, role, band, panels, pic, picJs = "", bgBox, extraCss = "", extraJs = [] }) {
  const bg = franceBg(id, bgBox, S[id].dur + XF[id], { mask: MASK_LOW });
  const range = band.hi ? `<div id="${id}-range" class="cd-range" style="left:${bandPx(band.lo)}px; width:${r2(bandPx(band.hi) - bandPx(band.lo))}px"></div>` : "";
  const body = `${bg.body}
${pic}
    <div class="cd-head">
      <div id="${id}-name" class="cd-name cx-anton">${nameLines.map((l) => `<span>${esc(l)}</span>`).join("")}</div>
      <p id="${id}-party" class="cd-party">${esc(party)}</p>
${role ? `      <p id="${id}-role" class="cd-role">${esc(role)}</p>` : ""}
    </div>
    <div id="${id}-band" class="cd-band">
      <div class="t-label">So far</div>
      <div class="cd-track"><div id="${id}-fill" class="cd-fill"></div>${range}</div>
      ${band.pre ? `<div id="${id}-pre" class="cd-pre">${glyph(esc(band.pre))}</div>` : ""}
      <div class="cd-num cx-anton"><span id="${id}-num">${esc(band.num)}</span><span class="cd-src">(Ifop)</span></div>
      <p class="t-foot">${esc(band.foot)}</p>
    </div>
${panels.map((p) => p.html).join("\n")}`;
  // panels: one at a time, each fading out as the next comes in (unless it keeps its place)
  const js = [bg.js, picJs];
  panels.forEach((p, i) => {
    js.push(`init.set("#${p.id}", { opacity: 0 }, 0);`, riseIn(`#${p.id}`, p.t, 0.6));
    if (i + 1 < panels.length && !p.keep) js.push(fadeOut(`#${p.id}`, panels[i + 1].t - 0.45, 0.4));
    js.push(...p.js);
  });
  // the band: the bar fills to the low figure, then the range to the high one
  js.push(`init.set("#${id}-band", { opacity: 0 }, 0);`, riseIn(`#${id}-band`, band.t - 0.2, 0.6));
  js.push(`tl.fromTo("#${id}-fill", { scaleX: ${+(bandPx(band.from ?? 0) / BAND.w).toFixed(4)} }, { scaleX: ${+(bandPx(band.lo) / BAND.w).toFixed(4)}, duration: ${band.dur || 1.2}, ease: "sine.inOut" }, ${r2(band.t)});`);
  if (band.hi) js.push(fadeIn(`#${id}-range`, band.t + 1.0, 0.6));
  js.push(...extraJs);
  return scene({ id, style: CARD_CSS + "\n" + extraCss, body, js: js.filter(Boolean).join("\n    ") });
}
const BG_CARD = { x0: 420, y0: 740, x1: 1380, y1: 1700 };

// ───────────────────────────── 4 · MARINE LE PEN ─────────────────────────────
{
  const id = "lepen", wd = (x, k) => w(id, x, k);
  const party = "Rassemblement national · far right", role = "leads the RN group in the National Assembly";
  fromBrief("Marine Le Pen · " + party, role);
  fromBrief("So far: 34–39% (Ifop)", FOOT_IFOP, "4th run: 3rd in 2012, runoffs in 2017 (33.9%) and 2022 (41.45%)");
  const prog = ["**€140bn** savings by 2032", "end of birthright citizenship", 'constitutional referendum on immigration and "national preference"'];
  fromBrief(...prog.map(plain));
  const crit = [
    ["a constitutional rewrite by referendum (art. 11) would bypass Parliament", "PS senator Eric Kerrouche"], ['and could open "a major crisis" with the Constitutional Council', "legal experts quoted by AFP"],
    ['"double discourse" on Russia', "Gabriel Attal", "the RN took a loan from a Russian bank in 2014"],
  ];
  // Retailleau's line is about the savings plan: it sits under the €140bn, in the programme.
  const critSav = ['her savings plan "doesn\'t add up"', "Bruno Retailleau"];
  fromBrief(...critSav);
  crit.forEach(([q, by, note]) => fromBrief(q, by, ...(note ? [note] : [])));
  const reply = ["RN says", 'voters should decide by referendum; Russia cannot hope to dictate France\'s policy "through intimidation"', "joint statement, 19 Sept"];
  fromBrief(reply[1], reply[2], "Convicted on appeal (July 2026), eligible", "Top court ruling possible by early April");
  // the courts: a calendar strip from the data date to the first round, months marked
  const day = (m, d) => (Date.UTC(m < 6 ? 2027 : 2026, m - 1, d) - Date.UTC(2026, 11, 5)) / 86400000;
  const CX0 = 120, CX1 = 960, span = day(4, 22), cx = (m, d) => r2(CX0 + ((CX1 - CX0) * day(m, d)) / span);
  const CY = 1112, T = CY - 846;
  const MON = [["Jan", 1], ["Feb", 2], ["Mar", 3], ["Apr", 4]];
  const courts = `    <div id="lp-p2" class="pn">
      <div class="t-label">The courts</div>
      <p id="lp-p2-a" class="pg-line">Convicted on appeal (July 2026), <b class="g">eligible</b></p>
      <svg class="tl-svg" viewBox="0 0 1080 1920">
        <line class="tl-line" x1="${CX0}" y1="${CY}" x2="${CX1}" y2="${CY}" />
        ${MON.map(([n, m]) => `<line x1="${cx(m, 1)}" y1="${CY - 14}" x2="${cx(m, 1)}" y2="${CY + 14}" stroke="rgba(244,241,234,0.35)" stroke-width="2" /><text class="ct-m" x="${r2(cx(m, 1) + 10)}" y="${CY - 22}">${n}</text>`).join("")}
        <circle class="tl-dot" cx="${CX0}" cy="${CY}" r="11" />
        <g id="lp-p2-apr"><rect x="${cx(4, 1)}" y="${CY - 14}" width="${r2(cx(4, 7) - cx(4, 1))}" height="28" fill="${GOLD}" opacity="0.6" /></g>
        <g id="lp-p2-r1"><circle class="tl-dot is-now" cx="${cx(4, 18)}" cy="${CY}" r="13" /></g>
      </svg>
      <p class="ct-d" style="left:${CX0 - 72 - 20}px; top:${T + 30}px">5 Dec 2026</p>
      <p id="lp-p2-l1" class="ct-d" style="right:${r2(1080 - 72 - cx(4, 7))}px; top:${T - 124}px; text-align:right">Top court ruling possible by <b class="g">early April</b></p>
      <p id="lp-p2-l2" class="ct-d" style="right:0; top:${T + 30}px; text-align:right"><b class="g">18 April</b>: first round</p>
    </div>`;
  const panels = [
    { id: "lp-p0", t: wd("fourth") - 0.25, html: timelinePanel("lp-p0", [["2012", "3rd"], ["2017", "Runoff<br /><b>33.9%</b>"], ["2022", "Runoff<br /><b>41.45%</b>"], ["2027", "4th run"]]),
      js: [riseIn("#lp-p0-n3", wd("fourth") - 0.1), riseIn("#lp-p0-n0", wd("2012") - 0.15), riseIn("#lp-p0-n1", wd("2017") - 0.15), riseIn("#lp-p0-n2", wd("2022") - 0.15)] },
    { id: "lp-p1", t: wd("proposes") - 0.3, html: listPanel("lp-p1", "Programme", prog.map(cap), "€140bn").replace(/\n    <\/div>$/, `
      <div id="lp-p1-c" class="pn-c" style="top: 392px"><div class="pn-strip">Critics say</div>${critic("lp-p1-cq", ...critSav)}</div>
    </div>`),
      js: [riseIn("#lp-p1-r0", wd("140") - 0.15), riseIn("#lp-p1-c", wd("savings") + 0.1), riseIn("#lp-p1-r1", wd("birthright") - 0.15), riseIn("#lp-p1-r2", wd("referendum") - 0.15)] },
    // the whole calendar at once, so each line is up for the length of the sentence
    { id: "lp-p2", t: wd("Convicted") - 0.3, html: courts,
      js: [riseIn("#lp-p2-a", wd("Convicted") - 0.15), fadeIn(["#lp-p2-apr", "#lp-p2-l1"], wd("appeal") + 0.2, 0.6), fadeIn(["#lp-p2-r1", "#lp-p2-l2"], wd("eligible") + 0.1, 0.6)] },
    { id: "lp-p3", t: wd("critics") - 0.35, html: criticsPanel("lp-p3", crit, reply, { repTop: 1212 }),
      js: [riseIn("#lp-p3-0", wd("say") - 0.2), riseIn("#lp-p3-1", wd("bypass") + 0.1), riseIn("#lp-p3-2", wd("accuse") - 0.15), riseIn("#lp-p3-rep", wd("Rassemblement") - 0.3)] },
  ];
  files.lepen = card({
    id, who: "lepen", nameLines: ["Marine", "Le Pen"], party, role: role[0].toUpperCase() + role.slice(1), bgBox: BG_CARD,
    band: { t: wd("So"), lo: 34, hi: 39, num: "34–39%", foot: FOOT_IFOP },
    pic: head("lp-pic", "lepen", PIC),
    panels,
    extraJs: [riseIn("#lp-pic", 0.0, 0.7), blurIn("#lepen-name", 0.05), fadeIn("#lepen-party", wd("far") - 0.1, 0.6), fadeIn("#lepen-role", wd("far") + 1.4, 0.6),
      `init.set(["#lp-p0-n0", "#lp-p0-n1", "#lp-p0-n2", "#lp-p0-n3", "#lp-p1-r0", "#lp-p1-c", "#lp-p1-r1", "#lp-p1-r2", "#lp-p2-a", "#lp-p2-apr", "#lp-p2-l1", "#lp-p2-r1", "#lp-p2-l2", "#lp-p3-0", "#lp-p3-1", "#lp-p3-2", "#lp-p3-rep"], { opacity: 0 }, 0);`],
  });
}

// ───────────────────────────── 5 · JEAN-LUC MÉLENCHON ─────────────────────────────
{
  const id = "melenchon", wd = (x, k) => w(id, x, k);
  const party = "La France insoumise · far left";
  fromBrief("Jean-Luc Mélenchon · " + party, "So far: 17.5% (Ifop)", "4th run: 4th in 2012 and 2017, 3rd in 2022 (21.95%, 421,420 votes short of the runoff)");
  const prog = ["**€1,700** net minimum wage", "retirement at **60** after 40 years (via 62 first)", "compulsory ecological service"];
  fromBrief("Programme (1,069 measures)", ...prog.map(plain));
  const crit = [["LFI uses the Palestinian cause to win votes", "from Bruno Retailleau on the right to Olivier Faure, PS"]];
  const reply = ["LFI says", "it is calling for international law and UN resolutions to be applied", ""];
  fromBrief(...crit[0], "LFI says: " + reply[1]);
  const panels = [
    { id: "jm-p0", t: wd("fourth") - 0.25, html: timelinePanel("jm-p0", [["2012", "4th"], ["2017", "4th"], ["2022", "3rd<br /><b>21.95%</b>"], ["2027", "4th run"]], "421,420 votes short of the runoff"),
      js: [riseIn("#jm-p0-n3", wd("fourth") - 0.1), riseIn(["#jm-p0-n0", "#jm-p0-n1"], wd("fourth", 2) - 0.15), riseIn("#jm-p0-n2", wd("2022") - 0.15), riseIn("#jm-p0-note", wd("2022") + 0.25)] },
    { id: "jm-p1", t: wd("proposes") - 0.3, html: listPanel("jm-p1", "Programme (1,069 measures)", prog.map(cap), "€1,700"),
      js: [riseIn("#jm-p1-r0", wd("1,700") - 0.15), riseIn("#jm-p1-r1", wd("retirement") - 0.15), riseIn("#jm-p1-r2", wd("compulsory") - 0.15)] },
    { id: "jm-p2", t: wd("critics") - 0.35, html: criticsPanel("jm-p2", crit, reply, { repTop: 1040 }),
      js: [riseIn("#jm-p2-0", wd("critics") - 0.1), riseIn("#jm-p2-rep", wd("La", 2) - 0.3)] },
  ];
  files.melenchon = card({
    id, who: "melenchon", nameLines: ["Jean-Luc", "Mélenchon"], party, role: "", bgBox: { x0: 360, y0: 760, x1: 1320, y1: 1720 },
    band: { t: wd("So"), lo: 17.5, num: "17.5%", foot: FOOT_IFOP },
    pic: head("jm-pic", "melenchon", PIC),
    panels,
    extraJs: [riseIn("#jm-pic", 0.0, 0.7), blurIn("#melenchon-name", 0.05), fadeIn("#melenchon-party", wd("far") - 0.1, 0.6),
      `init.set(["#jm-p0-n0", "#jm-p0-n1", "#jm-p0-n2", "#jm-p0-n3", "#jm-p0-note", "#jm-p1-r0", "#jm-p1-r1", "#jm-p1-r2", "#jm-p2-0", "#jm-p2-rep"], { opacity: 0 }, 0);`],
  });
}

// ───────────────────────────── 6 · THE REVEAL, AND DAVID LISNARD ─────────────────────────────
{
  const id = "lisnard", wd = (x, k) => w(id, x, k);
  const party = "Nouvelle Énergie · liberal right";
  fromBrief("David Lisnard · " + party, "So far: 2% (June) → 15% (Ifop)");
  const bio = ["mayor of Cannes since 2014 (re-elected 2026)", "head of France's mayors' association (AMF)", "ex-Les Républicains (left March 2026)"];
  const prog = ["**€80bn** savings in year 1 → higher net wages", "not every departing civil servant replaced", '40–50 "provinces" by referendum'];
  const crit = [['his liberalism is "very illiberal" politically and socially', "quoted by LCP"]];
  fromBrief(...bio, "first run", ...prog.map(plain), ...crit[0]);
  const tAnd = wd("And"), tNo = wd("nowhere?"), tDavid = wd("David"), tMayor = wd("mayor");
  const big = move(BIG), pic = move(PIC), corner = move(CORNER);
  // The line since June: 2 → 3.5 → 7 → 9 → 15, on dates. Sources: LCP (June, late September),
  // Ifop (late October; 27-30 November), Entrevue (mid-November, which the brief marks "to confirm").
  const PT = [["2%", 2, 6, 15], ["3.5%", 3.5, 9, 25], ["7%", 7, 10, 28], ["9%*", 9, 11, 15], ["15%", 15, 11, 28.5]];
  const G = { x0: 150, x1: 960, y0: 1270, y1: 960, vmax: 16 };
  const dx = (m, d) => G.x0 + ((G.x1 - G.x0) * (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 5, 1))) / (Date.UTC(2026, 11, 1) - Date.UTC(2026, 5, 1));
  const pts = PT.map(([lab, v, m, d]) => ({ lab, x: r2(dx(m, d)), y: r2(G.y0 - ((G.y0 - G.y1) * v) / G.vmax) }));
  const lineD = "M" + pts.map((p) => `${p.x},${p.y}`).join("L");
  // its length in user units: the line draws by its dash offset (an attribute tween; a CSS
  // dash offset with pathLength showed the whole line in one frame)
  const lineLen = Math.ceil(pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0)) + 2;
  const months = [["June", 6], ["July", 7], ["Aug", 8], ["Sept", 9], ["Oct", 10], ["Nov", 11]];
  const FOOT_LINE = ["Voting intentions, not results.", "LCP: June, Sept · Ifop-Fiducial: Oct, 27–30 Nov · *Entrevue, mid-Nov: to be confirmed"];
  const chart = `    <div id="dl-p1" class="pn">
      <div class="t-label">Since June</div>
      <svg class="tl-svg" viewBox="0 0 1080 1920">
        ${[5, 10, 15].map((v) => { const y = r2(G.y0 - ((G.y0 - G.y1) * v) / G.vmax); return `<line x1="${G.x0}" y1="${y}" x2="${G.x1}" y2="${y}" stroke="rgba(244,241,234,0.12)" stroke-width="2" /><text class="ch-ax" x="${G.x0 - 16}" y="${y + 9}" text-anchor="end">${v}%</text>`; }).join("")}
        <line x1="${G.x0}" y1="${G.y0}" x2="${G.x1}" y2="${G.y0}" stroke="rgba(244,241,234,0.4)" stroke-width="2" />
        ${months.map(([m, n]) => `<text class="ch-ax" x="${r2(dx(n, 15))}" y="${G.y0 + 34}" text-anchor="middle">${m}</text>`).join("")}
        <path id="dl-line" d="${lineD}" stroke-dasharray="${lineLen} ${lineLen}" stroke-dashoffset="${lineLen}" fill="none" stroke="${GOLD}" stroke-width="6" stroke-linejoin="round" stroke-linecap="butt" />
        ${pts.map((p, i) => `<g id="dl-pt${i}"><circle cx="${p.x}" cy="${p.y}" r="${i === 4 ? 13 : 9}" fill="${i === 3 ? NAVY : GOLD}" stroke="${GOLD}" stroke-width="4" /><text class="ch-v${i === 4 ? " is-big" : ""}" x="${p.x + (i === 4 ? -22 : 0)}" y="${p.y - (i === 4 ? 26 : 22)}" text-anchor="${i === 4 ? "end" : "middle"}">${esc(p.lab)}</text></g>`).join("")}
      </svg>
      <div class="t-foot" style="position:absolute; left:0; right:0; top:${G.y0 - 846 + 52}px">${FOOT_LINE.map((l) => `<p>${esc(l)}</p>`).join("")}</div>
    </div>`;
  const panels = [
    { id: "dl-p0", t: tMayor + 0.2, html: listPanel("dl-p0", "Who he is", bio.map(cap)),
      js: [riseIn("#dl-p0-r0", tMayor + 0.25), riseIn("#dl-p0-r1", wd("head") - 0.1), riseIn("#dl-p0-r2", wd("former") - 0.1)] },
    { id: "dl-p1", t: wd("June") - 0.85, html: chart,
      js: [`tl.fromTo("#dl-line", { attr: { "stroke-dashoffset": ${lineLen} } }, { attr: { "stroke-dashoffset": 0 }, duration: ${r2(wd("15.") - wd("June") + 0.3)}, ease: "sine.inOut" }, ${r2(wd("June") - 0.1)});`,
        ...pts.map((_, i) => fadeIn(`#dl-pt${i}`, r2(wd("June") - 0.1 + ((wd("15.") - wd("June") + 0.3) * i) / 4 - 0.1), 0.45))] },
    { id: "dl-p2", t: wd("wants") - 0.3, keep: true, html: listPanel("dl-p2", "Programme", prog.map(cap), "€80bn"),
      js: [riseIn("#dl-p2-r0", wd("80") - 0.15), riseIn("#dl-p2-r1", wd("fewer") - 0.35), riseIn("#dl-p2-r2", wd("fewer") + 0.15)] },
    { id: "dl-p3", t: wd("Critics") - 0.3, html: criticsPanel("dl-p3", crit, null, { top: 1214 }), js: [riseIn("#dl-p3-0", wd("Critics") - 0.1)] },
  ];
  files.lisnard = card({
    id, who: "lisnard", nameLines: ["David", "Lisnard"], party, role: "First run", bgBox: { x0: 380, y0: 700, x1: 1340, y1: 1660 },
    band: { t: wd("So"), lo: 15, from: 2, num: "15%", pre: "2% (June) →", foot: "15%: " + FOOT_IFOP + " 2% (June): LCP.", dur: 1.4 },
    pic: `${silBody("dl-sil", { photo: true })}
    <h2 id="dl-big" class="cx-anton">David <span class="g">Lisnard</span></h2>`,
    panels,
    extraCss: `${SIL_CSS}
    #dl-big { position: absolute; left: 72px; right: 72px; top: 960px; text-align: center; font-size: 132px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .ch-ax { font-family: "Tinos", "Times New Roman", serif; font-size: 28px; fill: rgba(244, 241, 234, 0.6); }
    .ch-v { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; fill: var(--color-cream, #f4f1ea); }
    .ch-v.is-big { font-family: "Anton", sans-serif; font-weight: 400; font-size: 60px; fill: ${GOLD}; }`,
    extraJs: [
      // the reveal: the corner silhouette comes to the centre; the "?" goes in the pause; his
      // photo comes through in exactly the same crop on "David"
      `init.set("#dl-sil", { x: ${corner.x}, y: ${corner.y}, scale: ${corner.scale} }, 0);`,
      `init.set("#dl-sil-ring", { attr: { "stroke-width": ${RING_CORNER} }, stroke: "${GREY}" }, 0);`,
      `init.set("#dl-sil-q", { color: "${NAVY}" }, 0);`,
      `init.set(["#dl-big", "#lisnard-name", "#lisnard-party", "#lisnard-role", "#dl-p0-r0", "#dl-p0-r1", "#dl-p0-r2", "#dl-p2-r0", "#dl-p2-r1", "#dl-p2-r2", "#dl-p3-0", "#dl-pt0", "#dl-pt1", "#dl-pt2", "#dl-pt3", "#dl-pt4"], { opacity: 0 }, 0);`,
      `tl.to("#dl-sil", { x: ${big.x}, y: ${big.y}, scale: 1, duration: 1.3, ease: "sine.inOut" }, ${r2(tAnd)});`,
      `tl.to("#dl-sil-ring", { attr: { "stroke-width": ${RING_BIG} }, stroke: "${GOLD}", duration: 1.3, ease: "sine.inOut" }, ${r2(tAnd)});`,
      fadeOut("#dl-sil-q", r2(tNo + 0.25), 0.5),
      `tl.fromTo("#dl-sil-photo", { opacity: 0 }, { opacity: 1, duration: ${r2(Math.max(0.6, tDavid - tNo - 0.35))}, ease: "sine.inOut", immediateRender: false }, ${r2(tNo + 0.35)});`,
      blurIn("#dl-big", tDavid - 0.1),
      // then to the card: the portrait to its place, the name to the header
      fadeOut("#dl-big", tMayor - 0.35, 0.45),
      `tl.to("#dl-sil", { x: ${pic.x}, y: ${pic.y}, scale: ${pic.scale}, duration: 1.1, ease: "sine.inOut" }, ${r2(tMayor - 0.3)});`,
      `tl.to("#dl-sil-ring", { attr: { "stroke-width": ${RING_PIC} }, duration: 1.1, ease: "sine.inOut" }, ${r2(tMayor - 0.3)});`,
      blurIn("#lisnard-name", tMayor + 0.45),
      fadeIn("#lisnard-party", wd("Liberal") - 0.1, 0.6),
      fadeIn("#lisnard-role", wd("first") - 0.1, 0.6),
    ],
  });
}

// ───────────────────────────── 7 · HIS OBSTACLE: the primary ─────────────────────────────
{
  fromBrief("His obstacle", "Centre and right, 4 candidates (so far)", "Lisnard 15% · Philippe 8–10% · Attal 3–3.5% · Retailleau 3%");
  fromBrief("For an open primary (online, January): Attal, Retailleau, Lisnard · Against: Philippe", "30 Nov, Senate dinner: no deal");
  const P = [["lisnard", "Lisnard", "15%", 300, 622, "for"], ["philippe", "Philippe", "8–10%", 780, 622, "against"], ["attal", "Attal", "3–3.5%", 300, 966, "for"], ["retailleau", "Retailleau", "3%", 780, 966, "for"]];
  const cue = { lisnard: w("primary", "Lissenaar"), attal: w("primary", "Atal"), retailleau: w("primary", "Retailleur"), philippe: w("primary", "Philippe") };
  const D = 176;
  const TICK = `<svg viewBox="0 0 24 24"><path d="M6 12.5 L10.5 17 L18.5 8" /></svg>`, CROSS = `<svg viewBox="0 0 24 24"><path d="M7.5 7.5 L16.5 16.5 M16.5 7.5 L7.5 16.5" /></svg>`;
  const TABLE = `<svg viewBox="0 0 90 90"><circle cx="45" cy="45" r="21" />${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${r2(45 + 35 * Math.cos((a * Math.PI) / 180))}" cy="${r2(45 + 35 * Math.sin((a * Math.PI) / 180))}" r="7" />`).join("")}</svg>`;
  const bg = franceBg("primary", { x0: 60, y0: 520, x1: 1020, y1: 1480 }, S.primary.dur + XF.primary, { mask: MASK_LOW });
  files.primary = scene({
    id: "primary",
    style: `    #pr-sub { position: absolute; left: 72px; right: 72px; top: 440px; font-family: "Tinos", "Times New Roman", serif; font-size: 40px; color: rgba(244, 241, 234, 0.9); }
    .pr-c { position: absolute; width: 360px; margin-left: -180px; text-align: center; }
    .pr-n { margin-top: ${D + 16}px; font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 32px; color: var(--color-cream, #f4f1ea); }
    .pr-s { font-family: "Anton", sans-serif; font-size: 56px; line-height: 1.05; color: rgba(244, 241, 234, 0.8); }
    .pr-c.is-acc .pr-s { color: ${GOLD}; }
    .badge { position: absolute; width: 58px; height: 58px; border-radius: 50%; border: 3px solid #13213a; }
    .badge svg { width: 100%; height: 100%; }
    .badge path { fill: none; stroke: #13213a; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .badge.is-for { background: ${GOLD}; }
    .badge.is-against { background: #8a8f98; }
    #pr-legend { position: absolute; left: 72px; right: 72px; top: 1196px; font-family: "Tinos", "Times New Roman", serif; font-size: 30px; line-height: 1.25; color: rgba(244, 241, 234, 0.85); }
    #pr-legend .lg { display: inline-block; width: 30px; height: 30px; border-radius: 50%; vertical-align: -6px; margin-right: 8px; }
    #pr-legend .lg svg { width: 100%; height: 100%; }
    #pr-legend .lg path { fill: none; stroke: #13213a; stroke-width: 3.4; stroke-linecap: round; }
    #pr-dinner { position: absolute; left: 72px; right: 72px; top: 1290px; display: flex; align-items: center; gap: 18px; font-family: "Tinos", "Times New Roman", serif; font-size: 36px; color: var(--color-cream, #f4f1ea); }
    #pr-dinner svg { width: 66px; height: 66px; flex: none; }
    #pr-dinner svg circle { fill: none; stroke: rgba(244, 241, 234, 0.85); stroke-width: 3; }
    #pr-foot { position: absolute; left: 72px; right: 72px; top: 1372px; }`,
    body: `${bg.body}
    <h2 id="pr-title" class="t-title">His <span class="g">obstacle</span></h2>
    <p id="pr-sub">Centre and right, 4 candidates (so far)</p>
${P.map(([k, , , x, y], i) => head(`pr-h${i}`, k, { cx: x, cy: y, d: D }, { grey: k !== "lisnard", ring: k === "lisnard" ? "gold" : "grey" })).join("\n")}
${P.map(([k, n, s, x, y, v], i) => `    <div id="pr-c${i}" class="pr-c${k === "lisnard" ? " is-acc" : ""}" style="left:${x}px; top:${y - D / 2}px"><div class="pr-n">${esc(n)}</div><div class="pr-s">${esc(s)}</div></div>
    <div id="pr-b${i}" class="badge is-${v}" style="left:${x + D / 2 - 52}px; top:${y + D / 2 - 56}px">${v === "for" ? TICK : CROSS}</div>`).join("\n")}
    <p id="pr-legend"><span class="lg" style="background:${GOLD}">${TICK}</span>For an open primary (online, January): Attal, Retailleau, Lisnard · <span class="lg" style="background:#8a8f98">${CROSS}</span>Against: Philippe</p>
    <div id="pr-dinner">${TABLE}<span>30 Nov, Senate dinner: <b class="g">no deal</b></span></div>
    <p id="pr-foot" class="t-foot">Scores: ${esc(FOOT_IFOP)}</p>`,
    js: [
      bg.js,
      blurIn("#pr-title", 0.0),
      fadeIn("#pr-sub", w("primary", "four") - 0.3, 0.6),
      `init.set([${P.map((_, i) => `"#pr-b${i}"`).join(", ")}, "#pr-legend", "#pr-dinner"], { opacity: 0 }, 0);`,
      ...P.map((_, i) => riseIn([`#pr-h${i}`, `#pr-c${i}`], 0.3 + i * 0.25, 0.65)),
      fadeIn("#pr-foot", 0.8, 0.6),
      ...P.map(([k], i) => `tl.fromTo("#pr-b${i}", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" }, ${r2(cue[k] - 0.1)});`),
      fadeIn("#pr-legend", cue.attal - 0.2, 0.6),
      riseIn("#pr-dinner", w("primary", "no") - 0.45, 0.6),
    ].join("\n    "),
  });
}

// ───────────────────────────── 8 · IF UNITED, AND THE RUNOFFS ─────────────────────────────
{
  fromBrief("If united behind him (so far): 22% vs Mélenchon 20%", "Runoff: Le Pen 53–47 Lisnard (closest) · Le Pen 68–32 Mélenchon", "so far");
  const K = 14, BASE = 790; // px per point, baseline
  const four = [["Lisnard", 15, null, 160, true], ["Philippe", 8, 10, 290, false], ["Attal", 3, 3.5, 420, false], ["Retailleau", 3, null, 550, false]];
  const UX = 355, MX = 735, BW = 170;
  const tU = w("united", "Yphop") - 0.3, t22 = w("united", "22%"), tAhead = w("united", "ahead"), tRun = w("united", "53-47"), tClose = w("united", "closest");
  const RB = { x0: 72, x1: 1008, h: 74 };
  const seg = (y, a, b, la, lb, accB, pid) => {
    const xm = r2(RB.x0 + ((RB.x1 - RB.x0) * a) / 100);
    return `<g id="${pid}"><rect id="${pid}-a" x="${RB.x0}" y="${y}" width="${r2(xm - RB.x0)}" height="${RB.h}" fill="#59616f" /><rect id="${pid}-b" x="${xm}" y="${y}" width="${r2(RB.x1 - xm)}" height="${RB.h}" fill="${accB ? GOLD : "#8a8f98"}" />
        <text class="rb-v" x="${RB.x0 + 18}" y="${y + 56}">${a}</text><text class="rb-v is-navy" x="${RB.x1 - 18}" y="${y + 56}" text-anchor="end">${b}</text>
        <text class="rb-n" x="${RB.x0}" y="${y - 14}">${esc(la)}</text><text class="rb-n${accB ? " is-acc" : ""}" x="${RB.x1}" y="${y - 14}" text-anchor="end">${esc(lb)}</text></g>`;
  };
  const bg = franceBg("united", { x0: 200, y0: 520, x1: 1160, y1: 1480 }, S.united.dur + XF.united, { mask: MASK_LOW });
  files.united = scene({
    id: "united",
    style: `    #un-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #un-lab { position: absolute; left: 72px; top: 330px; }
    #un-rlab { position: absolute; left: 72px; top: 882px; }
    .bv { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; fill: rgba(244, 241, 234, 0.85); }
    .bn { font-family: "Tinos", "Times New Roman", serif; font-size: 28px; fill: rgba(244, 241, 234, 0.8); }
    .bv-big { font-family: "Anton", sans-serif; font-size: 76px; fill: rgba(244, 241, 234, 0.9); }
    .bv-big.is-acc { fill: ${GOLD}; }
    .rb-v { font-family: "Anton", sans-serif; font-size: 48px; fill: var(--color-cream, #f4f1ea); }
    .rb-v.is-navy { fill: #13213a; }
    .rb-n { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 32px; fill: rgba(244, 241, 234, 0.85); }
    .rb-n.is-acc { fill: ${GOLD}; }
    #un-closest { position: absolute; left: 72px; top: 1052px; padding: 6px 16px 5px; border: 2px solid ${GOLD}; font-family: "Tinos", "Times New Roman", serif; font-style: italic; font-size: 28px; color: ${GOLD}; }
    #un-foot { position: absolute; left: 72px; right: 72px; top: 1300px; }`,
    body: `${bg.body}
    <p id="un-lab" class="t-label">If united behind him (so far)</p>
    <svg id="un-svg" viewBox="0 0 1080 1920">
      <line x1="72" y1="${BASE}" x2="1008" y2="${BASE}" stroke="rgba(244,241,234,0.4)" stroke-width="2" />
      <g id="un-four">${four.map(([n, lo, hi, x, acc], i) => `<g id="un-f${i}"><rect x="${x - 46}" y="${BASE - lo * K}" width="92" height="${lo * K}" fill="${acc ? GOLD : "#8a8f98"}" />${hi ? `<rect x="${x - 46}" y="${BASE - hi * K}" width="92" height="${r2((hi - lo) * K)}" fill="rgba(138,143,152,0.45)" />` : ""}<text class="bv" x="${x}" y="${BASE - (hi || lo) * K - 14}" text-anchor="middle">${lo}${hi ? "–" + hi : ""}%</text><text class="bn" x="${x}" y="${BASE + 36}" text-anchor="middle">${esc(n)}</text></g>`).join("")}</g>
      <g id="un-u"><rect id="un-ubar" x="${UX - BW / 2}" y="${BASE - 22 * K}" width="${BW}" height="${22 * K}" fill="${GOLD}" /><text id="un-uv" class="bv-big is-acc" x="${UX}" y="${BASE - 22 * K - 18}" text-anchor="middle">22%</text><text class="bn" x="${UX}" y="${BASE + 36}" text-anchor="middle">Lisnard</text></g>
      <g id="un-m"><rect id="un-mbar" x="${MX - BW / 2}" y="${BASE - 20 * K}" width="${BW}" height="${20 * K}" fill="#8a8f98" /><text id="un-mv" class="bv-big" x="${MX}" y="${BASE - 20 * K - 18}" text-anchor="middle">20%</text><text class="bn" x="${MX}" y="${BASE + 36}" text-anchor="middle">Mélenchon</text></g>
      <line x1="540" y1="935" x2="540" y2="1235" stroke="rgba(244,241,234,0.5)" stroke-width="2" stroke-dasharray="6 6" />
      ${seg(965, 53, 47, "Le Pen", "Lisnard", true, "un-r0")}
      ${seg(1160, 68, 32, "Le Pen", "Mélenchon", false, "un-r1")}
    </svg>
    <p id="un-rlab" class="t-label">Runoff (so far)</p>
    <p id="un-closest">closest</p>
    <p id="un-foot" class="t-foot">${esc(FOOT_IFOP)}</p>`,
    js: [
      bg.js,
      fadeIn(["#un-lab", "#un-foot"], 0.0, 0.6),
      `init.set(["#un-u", "#un-m", "#un-r0", "#un-r1", "#un-rlab", "#un-closest"], { opacity: 0 }, 0);`,
      ...four.map((_, i) => riseIn(`#un-f${i}`, 0.05 + i * 0.12, 0.55)),
      // the four merge into one candidate's bar
      `tl.to("#un-four text", { opacity: 0, duration: 0.35, ease: "sine.in" }, ${r2(tU - 0.2)});`,
      ...four.map(([, , , x], i) => `tl.to("#un-f${i}", { x: ${UX - x}, opacity: 0, duration: 0.9, ease: "sine.inOut" }, ${r2(tU + 0.05)});`),
      fadeIn("#un-u", tU + 0.2, 0.5),
      `tl.fromTo("#un-ubar", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 1.0, ease: "sine.inOut", immediateRender: false }, ${r2(tU + 0.2)});`,
      `tl.fromTo("#un-uv", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out", immediateRender: false }, ${r2(t22 - 0.15)});`,
      `init.set("#un-uv", { opacity: 0 }, 0);`,
      fadeIn("#un-m", tAhead - 0.2, 0.5),
      `tl.fromTo("#un-mbar", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.9, ease: "sine.inOut", immediateRender: false }, ${r2(tAhead - 0.2)});`,
      `init.set("#un-mv", { opacity: 0 }, 0);`,
      `tl.fromTo("#un-mv", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out", immediateRender: false }, ${r2(tAhead + 0.4)});`,
      // the runoffs, from the middle out
      fadeIn("#un-rlab", tRun - 0.5, 0.5),
      `init.set(["#un-r0-a", "#un-r1-a"], { scaleX: 0, transformOrigin: "0% 50%" }, 0);`,
      `init.set(["#un-r0-b", "#un-r1-b"], { scaleX: 0, transformOrigin: "100% 50%" }, 0);`,
      fadeIn(["#un-r0", "#un-r1"], tRun - 0.35, 0.5),
      `tl.fromTo(["#un-r0-a", "#un-r1-a"], { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.9, ease: "sine.inOut", stagger: 0.25, immediateRender: false }, ${r2(tRun - 0.35)});`,
      `tl.fromTo(["#un-r0-b", "#un-r1-b"], { scaleX: 0, transformOrigin: "100% 50%" }, { scaleX: 1, duration: 0.9, ease: "sine.inOut", stagger: 0.25, immediateRender: false }, ${r2(tRun - 0.35)});`,
      `tl.fromTo(["#un-r0 text", "#un-r1 text"], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out", immediateRender: false }, ${r2(tRun + 0.35)});`,
      `init.set(["#un-r0 text", "#un-r1 text"], { opacity: 0 }, 0);`,
      riseIn("#un-closest", tClose - 0.3, 0.55),
    ].join("\n    "),
  });
}

// ───────────────────────────── 9 · CLOSE ─────────────────────────────
{
  fromBrief("Polls, not votes.", "Gap for second: 2.5 pts", "The right still hasn't picked its candidate.", "right-and-centre candidate");
  const tPolls = w("close", "polls"), tGap = w("close", "gap"), tRight = w("close", "right"), tPicked = w("close", "picked");
  const K = 26, X0 = 280; // px per point; bar start
  const bars = [["Mélenchon", 17.5, false, 620], ["Lisnard", 15, true, 700]];
  const SL = [["lepen", 230], ["melenchon", 540], [null, 850]];
  const bg = franceBg("close", { x0: 80, y0: 380, x1: 1040, y1: 1340 }, S.close.dur + XF.close, { mask: MASK_LOW });
  files.close = scene({
    id: "close",
    style: `    #cl-title { font-size: 136px; }
    #cl-svg { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: visible; }
    #cl-gaplab { position: absolute; left: 72px; top: 560px; }
    .cl-n { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; fill: rgba(244, 241, 234, 0.85); }
    .cl-v { font-family: "Tinos", "Times New Roman", serif; font-weight: 700; font-size: 30px; fill: rgba(244, 241, 234, 0.85); }
    .cl-gap { font-family: "Anton", sans-serif; font-size: 58px; fill: ${GOLD}; }
    #cl-foot { position: absolute; left: 72px; right: 72px; top: 768px; }
    .cl-slot { position: absolute; top: 860px; width: 200px; height: 200px; }
    #cl-empty { border-radius: 50%; border: 3px dashed rgba(217, 169, 85, 0.9); background: rgba(244, 241, 234, 0.04); text-align: center; font-family: "Anton", sans-serif; font-size: 110px; line-height: 194px; color: ${GOLD}; }
    #cl-ring { position: absolute; left: 740px; top: 850px; width: 220px; height: 220px; border-radius: 50%; border: 3px solid ${GOLD}; }
    .cl-sn { position: absolute; top: 1080px; width: 300px; margin-left: -150px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-size: 28px; line-height: 1.2; color: rgba(244, 241, 234, 0.8); }
    #cl-line { position: absolute; left: 72px; right: 72px; top: 1196px; font-family: "Tinos", "Times New Roman", serif; font-size: 50px; line-height: 1.2; color: var(--color-cream, #f4f1ea); }`,
    body: `${bg.body}
    <h2 id="cl-title" class="t-title">Polls, <span class="g">not votes.</span></h2>
    <p id="cl-gaplab" class="t-label">Gap for second: 2.5 pts</p>
    <svg id="cl-svg" viewBox="0 0 1080 1920">
${bars.map(([n, v, acc, y], i) => `      <g id="cl-b${i}"><text class="cl-n" x="${X0 - 18}" y="${y + 40}" text-anchor="end">${esc(n)}</text><rect id="cl-bar${i}" x="${X0}" y="${y}" width="${r2(v * K)}" height="56" fill="${acc ? GOLD : "#8a8f98"}" /><text class="cl-v" x="${r2(X0 + v * K + 14)}" y="${y + 40}">${v}%</text></g>`).join("\n")}
      <g id="cl-br"><path d="M${r2(X0 + 15 * K)} 672 V704 M${r2(X0 + 17.5 * K)} 672 V704 M${r2(X0 + 15 * K)} 688 H${r2(X0 + 17.5 * K)}" fill="none" stroke="${GOLD}" stroke-width="3" /><text class="cl-gap" x="${r2(X0 + 17.5 * K + 56)}" y="724">2.5 pts</text></g>
    </svg>
    <p id="cl-foot" class="t-foot">${esc(FOOT_IFOP)}</p>
${SL.map(([k, x], i) => (k ? head(`cl-s${i}`, k, { cx: x, cy: 960, d: 200 }, { grey: true, ring: "grey" }) : `    <div id="cl-s${i}" class="cl-slot" style="left:${x - 100}px"><div id="cl-empty" class="cl-slot" style="left:0; top:0">?</div></div>`)).join("\n")}
    <div id="cl-ring"></div>
    <p class="cl-sn" id="cl-n0" style="left:230px">Le Pen</p><p class="cl-sn" id="cl-n1" style="left:540px">Mélenchon</p><p class="cl-sn" id="cl-n2" style="left:850px; color:${GOLD}">Right-and-centre candidate</p>
    <p id="cl-line">${words("The right still ==hasn't picked== its candidate.", "cl")}</p>`,
    js: [
      bg.js,
      blurIn("#cl-title", tPolls - 0.9),
      `init.set(["#cl-ring", "#cl-br"], { opacity: 0 }, 0);`,
      fadeIn(["#cl-gaplab", "#cl-foot"], tGap - 0.35, 0.5),
      ...bars.map((_, i) => `tl.fromTo("#cl-bar${i}", { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.9, ease: "sine.inOut" }, ${r2(tGap - 0.3 + i * 0.2)});`),
      ...bars.map((_, i) => fadeIn(`#cl-b${i} text`, tGap - 0.2 + i * 0.2, 0.5)),
      fadeIn("#cl-br", w("close", "points") - 0.6, 0.6),
      // the three places: two taken, one still empty
      ...SL.map((_, i) => riseIn([`#cl-s${i}`, `#cl-n${i}`], tRight - 0.9 + i * 0.2, 0.6)),
      wordsIn("#cl-line", tRight - 0.4), sweep("cl-hl1", tPicked - 0.2),
      `tl.fromTo("#cl-ring", { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 1.35, duration: 1.6, ease: "sine.out", immediateRender: false }, ${r2(tPicked - 0.1)});`,
    ].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
const CREDITS = "Photos (Wikimedia Commons; cut out and regraded): Vox España, CC0 · jlm2017.fr, CC BY 4.0 · Grégor Sauvagère, CC BY-SA 4.0 · Wasasaq8, CC0 · Stenbocki maja, CC BY 4.0 · Anthonymontardyfr, CC BY 4.0 · Map: Natural Earth";
{
  const SOURCES = "Sources: Ifop-Fiducial, LCP, Public Sénat, Sénat, Vie publique, Europe 1, Euronews, AFP, Politis, AP, CS Monitor, Acteurs publics";
  const DATE = "Data as of 5 December 2026";
  fromBrief(SOURCES, DATE);
  const bg = franceBg("ec", { x0: 140, y0: 260, x1: 940, y1: 1060 }, S.endcard.dur + XF.endcard, { cls: "is-cream", mask: "linear-gradient(to bottom, #000 0px, #000 1100px, transparent 1300px)" });
  files.endcard = scene({
    id: "endcard",
    bg: false,
    style: `    #ec-ground { position: absolute; inset: 0; background: var(--color-cream, #f4f1ea); }
    #ec-stack { position: absolute; left: 72px; right: 72px; top: 560px; display: flex; flex-direction: column; align-items: center; text-align: center; color: var(--color-navy, #13213a); }
    #ec-logo { width: 520px; height: auto; }
    #ec-slogan { margin-top: 40px; font-style: italic; font-size: 46px; line-height: 1.2; }
    #ec-rule { width: 88px; height: 3px; margin: 44px 0 40px; background: var(--color-brass, #b8873b); }
    #ec-cta { font-size: 40px; line-height: 1.3; }
    #ec-cta .dot { color: var(--color-gold-dark, #9a6e2e); padding: 0 0.3em; }
    #ec-small { position: absolute; left: 72px; right: 72px; bottom: 290px; text-align: center; color: #5a5446; font-size: 28px; line-height: 1.34; }
    #ec-small p + p { margin-top: 8px; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; }`,
    body: `    <div id="ec-ground"></div>
${bg.body}
    <div id="ec-stack" class="cx-serif">
      <img id="ec-logo" src="assets/brand/ceteris-logo-compact.svg" alt="Ceteris" />
      <p id="ec-slogan">Ceteris · All else is never equal</p>
      <div id="ec-rule"></div>
      <p id="ec-cta">Follow us for more<span class="dot">·</span>DM us to write for us</p>
    </div>
    <!-- Sources and credits are reference text, read by pausing: the house end card holds 2-3 s
         (STYLE-GUIDE.md), so the reading-time check is waived here (data-layout-ignore). -->
    <div id="ec-small" class="cx-serif" data-layout-ignore>
      <p id="ec-sources">${esc(SOURCES)}</p>
      <p id="ec-date">${esc(DATE)} · Polls are voting intentions, not results</p>
      <p id="ec-credits">${esc(CREDITS)}</p>
    </div>`,
    js: `${bg.js}
    ${blurIn("#ec-logo", 0.0)}
    ${fadeIn("#ec-slogan", 0.05, 0.6)}
    tl.fromTo("#ec-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "sine.inOut" }, 0.15);
    ${fadeIn(["#ec-cta", "#ec-small"], 0.1, 0.6)}`,
  });
}

// ───────────────────────────── CAPTIONS: the voice, word by word, lower third ─────────────────────────────
// The text is the script as read (the take's own wording where it differs, names spelled right);
// each word's time comes from Whisper's, matched by a sequence alignment. The hook's question is
// its own caption, so captions start with line 2.
const CAPS = {
  2: "What's at stake? Macron can't run again. The winner commands the army and holds the nuclear decision, and will need a government able to pass a budget. Two years in a row, France had none by the first of January.",
  3: "First, the two he's chasing.",
  4: "Marine Le Pen, far-right candidate of the Rassemblement national. Her fourth run: third in 2012, then runoffs in 2017 and 2022. So far, she leads every Ifop scenario. She proposes 140 billion euros in savings, an end to birthright citizenship, and a referendum to rewrite the Constitution on immigration. Convicted on appeal, she's still eligible; the top court may rule by early April. Her critics, from the Socialists to the centre, say that referendum would bypass Parliament, and accuse her of a double discourse on Russia. The Rassemblement national says voters should decide, and that Moscow can't dictate French policy.",
  5: "Jean-Luc Mélenchon, far-left candidate of La France insoumise. Also a fourth run: fourth twice, then third in 2022, 421,000 votes short. So far, he's second. He proposes a 1,700-euro net minimum wage, retirement at 60, and a compulsory ecological service. His critics, from the right to the Socialists, accuse his party of using the Palestinian cause to win votes. La France insoumise says it is simply calling for international law to be applied.",
  6: "And the man who came out of nowhere? David Lisnard. Mayor of Cannes, head of France's mayors, and a former member of Les Républicains, which he left in March. Liberal right, first run. In June, he polled 2%. So far: 15%. He wants 80 billion in savings in year one, put back into net wages, and fewer civil servants. Critics question the label: his liberalism has been called very illiberal, politically and socially.",
  7: "His obstacle: the centre and right have four candidates. Attal, Retailleau and Lisnard want an open primary in January. Philippe refuses. No deal yet.",
  8: "If they united behind him, Ifop so far puts him at 22%, ahead of Mélenchon. And 53 to 47 against Le Pen in a runoff: her closest race.",
  9: "So far, these are polls, not votes. The gap for second: two and a half points. And the right still hasn't picked its candidate.",
};
const nrm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
function vwords(n) {
  const out = [];
  for (const x of vo(n).words) {
    const tx = x.text.trim();
    if (out.length && /^[-']/.test(tx)) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + tx, end: x.end };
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
  // unmatched words share the time between their matched neighbours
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
  if (matched < ws.length * 0.6) throw new Error(`captions: line ${n} aligned only ${matched}/${ws.length} words`);
  const off = S[BEAT_OF[n]].start + V[BEAT_OF[n]];
  let cur = [];
  const flush = () => { if (cur.length) groups.push({ line: +n, ws: cur.map((x) => ({ ...x, start: r2(off + x.start), end: r2(off + x.end) })) }); cur = []; };
  for (const x of ws) {
    cur.push(x);
    const len = cur.map((y) => y.text).join(" ").length;
    if ((/[.?!:;]$/.test(x.text) && len >= 12) || (/,$/.test(x.text) && len >= 26) || len >= 44) flush();
  }
  flush();
}
groups.forEach((g, i) => {
  g.t0 = r2(g.ws[0].start - 0.12);
  const next = groups[i + 1];
  g.t1 = r2(next && next.ws[0].start - 0.12 - g.ws.at(-1).end < 0.7 ? next.ws[0].start - 0.12 : g.ws.at(-1).end + 0.45);
});
{
  const key = (tx) => /\d/.test(tx);
  // per group: [in, out, [each word's start]]
  const js = [`const G = [`, ...groups.map((g) => `      [${r2(g.t0)}, ${r2(g.t1)}, [${g.ws.map((x) => r2(x.start - 0.04)).join(", ")}]],`), `    ];`,
    `G.forEach(([t0, t1, ws], i) => {`,
    `      tl.fromTo("#cg" + i, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "sine.out" }, t0);`,
    `      ws.forEach((t, j) => tl.fromTo("#cg" + i + "-" + j, { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, t));`,
    `      tl.to("#cg" + i, { opacity: 0, duration: 0.2, ease: "sine.in" }, t1 - 0.2);`,
    `    });`];
  files.captions = `<template>
  <!-- Generated by tools/build-reel.mjs. Burned-in captions: the voice, word by word. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    #cap-fade { position: absolute; left: 0; right: 0; top: 1400px; height: 520px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0) 0px, rgba(19, 33, 58, 0.72) 70px, rgba(19, 33, 58, 0.8) 100%); }
    .cg { position: absolute; left: 72px; right: 72px; bottom: 340px; text-align: center; font-family: "Tinos", "Times New Roman", serif; font-size: 46px; line-height: 1.22; color: var(--color-cream, #f4f1ea); opacity: 0; }
    .cw { opacity: 0; }
    .cw.k { color: var(--color-gold, #d9a955); font-weight: 700; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
    <div id="cap-fade" data-layout-allow-occlusion></div>
${groups.map((g, i) => `    <p id="cg${i}" class="cg">${g.ws.map((x, j) => `<span id="cg${i}-${j}" class="cw${key(x.text) ? " k" : ""}">${esc(x.text)}</span>`).join(" ")}</p>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#cap-fade", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "sine.inOut" }, ${r2(S.stakes.start - 0.3)});
    tl.to("#cap-fade", { opacity: 0, duration: 0.6, ease: "sine.in" }, ${r2(CHROME_END - XF.endcard)});
    ${js.join("\n    ")}
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
}

// CHROME: tag and the Seal until the end card.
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
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "France 2027: the race for second place" -->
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
    <title>France 2027: the race for second place</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/ceteris.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #13213a; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: var(--color-navy, #13213a); }
      #sil { z-index: 6; }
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
${SCENES.map((s) => host(s.id, s.start, s.dur, 1)).join("\n")}
${host("sil", 0, S.lisnard.start, 2)}
${host("captions", 0, CHROME_END, 3, "captions")}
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
console.log(`wrote ${Object.keys(files).length} compositions + index.html · ${TOTAL} s · ${groups.length} caption groups`);
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
