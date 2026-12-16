// build-reel.mjs: writes every composition of "The G20, seen from Egypt" (test cut 2).
//
// Every on-screen line is checked against the brief (BRIEF below: say() refuses any line that
// isn't in it, unless SOURCED lists where it comes from) and every beat is timed to the
// ElevenLabs voiceover (assets/audio/vo.json, from tools/process-vo.py). Photos that aren't on
// disk are left out (git-ignored: licensed photos, public repository); each beat still has its
// drawn part.
//
// The look, from the brief and the house style (as on the Anduril reel):
// - one matte globe behind the whole reel (Natural Earth, drawn each frame with d3-geo on a
//   canvas): navy oceans, muted land, white for G20 members, gold for Egypt and the route lines.
//   A single camera carries the story: the members lighting up one by one, Miami, Africa, Egypt,
//   up the Nile to the Ethiopian dam, Bab al-Mandab and the Red Sea, then the arc to the UK;
// - the counter and ring (21 seats, ~85%), the typed guest list, the two renewables bars, the
//   LNG map, the split screen for the dam, the five talks, the declaration card;
// - every reveal takes at least 0.45 s on a sine or power2 ease; no glow, no flashy transitions.
// Times New Roman only (Tinos, the open font with Times New Roman's letter widths), cream on
// navy, gold for numbers and for Egypt.
//
// Run from this reel's folder. The world needs d3-geo, topojson-client and world-atlas (Natural
// Earth) in a scratch folder, never in the website:
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm i d3-geo@3 topojson-client@3 world-atlas@2
//   NODE_PATH_MAPGEN=/tmp/mapgen node tools/build-reel.mjs
// tools/nile.json is the Nile, from the Delta to the dam, taken from Natural Earth's 1:50m rivers
// (public domain). Re-running overwrites the compositions, assets/js/world.js and the ticks:
// make copy and timing changes HERE.

import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const req = createRequire(join(process.env.NODE_PATH_MAPGEN || process.cwd(), "noop.js"));
const d3geo = req("d3-geo");
const topojson = req("topojson-client");

// ───────────────────────────── the brief's on-screen text (fixed) ─────────────────────────────
// The "On screen" column of the timed script, then the words its "Visual" column and the notes
// put on screen.
const BRIEF = `Egypt isn't in the G20. Why was President al-Sisi there?
21 seats · ~85% of the world economy
Guests picked by the host · Egypt: invited / South Africa · member · not invited
What did Cairo come to say?
1 · The cost of money / Borrowing costs · Debt · Protectionism
2 · Energy / 45% renewables by 2028 · 50% by 2030
Regional energy hub / The Nile: international law
Grand Ethiopian Renaissance Dam · Blue Nile · opened 2025 / Cairo: binding deal · warns of drought and floods / Addis Ababa: 86% of the Nile starts here · rejects claims / Still no agreement
France · India · Japan · Türkiye · UK / Dinner: Mar-a-Lago
Doral Declaration · Egypt: signed as guest · Brazil: not listed / Free navigation: Bab al-Mandab
Next: United Kingdom, 2027 / Will Africa's finance ask make the agenda?
Visual: pin "Trump National Doral · 14–15 Dec" · Invited guest, alongside Kenya and Nigeria · Benban solar park, Aswan · Idku and Damietta LNG terminals · Khartoum · Cairo · Addis Ababa · Suez · Miami · the Red Sea route to Suez · bilateral talks
Voice: Supply must be secure, sustainable and affordable · Producing more isn't enough, he said
Information as of 16 December 2026`;
const flat = (s) => s.replace(/\*\*/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const CORPUS = flat(BRIEF);
// Lines that aren't in the brief's timed script, each with where in the brief it comes from.
const SOURCED = {
  "Sources: Egyptian presidency (via Ahram Online, Daily News Egypt), Council of the EU, White House": "The brief's English caption, sources line",
  "Ethiopia": "Timed script, beat 8: \"Ethiopia's Grand Renaissance Dam\"",
  "Egypt": "Timed script, beat 1: \"Egypt glows gold\"",
  // The leaders' names under their portraits (test cut 2, asked for by the editor). The five
  // bilateral talks are the brief's (France, India, Japan, Türkiye, UK); Ahram Weekly lists them
  // as meetings with "the presidents of ... France ... Turkey ... and the prime ministers of India,
  // the UK and Japan".
  "Abdel Fattah al-Sisi": "President of Egypt (the brief: \"President al-Sisi\")",
  "Abiy Ahmed": "Prime Minister of Ethiopia, sworn in for a second term on 5 October 2026 (Capital FM, Ahram Online)",
  "Emmanuel Macron": "President of France (Ahram Weekly, \"Egypt's voice at the G20 summit\")",
  "Narendra Modi": "Prime Minister of India (Ahram Weekly; ANI, at the Miami summit)",
  "Sanae Takaichi": "Prime Minister of Japan (Ahram Online, \"El-Sisi pushes to stronger economic ties with Japan\")",
  "Recep Tayyip Erdoğan": "President of Türkiye (Ahram Weekly)",
  "Andy Burnham": "UK Prime Minister since 20 July 2026 (Al Jazeera, CBS News)",
};
const BANNED = /\b(war|threat|threatens|praise|regime|dictator)\b/i;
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
// The voice's eleven paragraphs, one beat each, in the brief's order.
const LINE = { hook: 1, seats: 2, guests: 3, cairo: 4, money: 5, energy: 6, hub: 7, dam: 8, talks: 9, text: 10, next: 11 };
// Holds after a line, so every number stays on screen for at least 3 s (the ~85% ring, the 50%
// bar), and the script's [long pause] before the end card.
const HOLD = { seats: 0.7, energy: 0.6, dam: 0.45, talks: 0.5, next: 0.8 };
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
const END = (beat) => r2(S[beat].start + S[beat].dur);
// Scenes hand over: the one ending clears from XOUT before its end (0.45 s), the next comes in
// from XIN after its start (XF), so the two beats' text barely overlaps; the globe beneath runs
// on, so the screen is never empty. Each host runs XF past its end.
const XF = 0.5, XOUT = 0.2, XIN = 0.08;

// ───────────────────────────── shared helpers ─────────────────────────────
const GOLD = "#D9A955", CREAM = "#F4F1EA", NAVY = "#13213A", GREY = "#8A8F98";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const curly = (x) => x.replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
// Tinos has no ↑: draw it, in gold.
const UP = `<svg class="glyph glyph-up" viewBox="0 0 60 100" aria-label="up"><path d="M30 0 L60 36 H40 V100 H20 V36 H0 Z" /></svg>`;
// Flags: the flag-icons set (MIT; the flags themselves are public domain), 4:3, sized to the
// text they sit in. za-grey is South Africa in greys, made by the build (no reason is given
// for its absence: it goes grey on "wasn't", as on the globe).
const FLAG_NAME = { eg: "Egypt", ke: "Kenya", ng: "Nigeria", za: "South Africa", "za-grey": "South Africa", et: "Ethiopia", gb: "United Kingdom", br: "Brazil", fr: "France", in: "India", jp: "Japan", tr: "Türkiye" };
const flag = (code, id = "") => `<img ${id ? `id="${id}" ` : ""}class="flag" src="assets/flags/${code}.svg" alt="Flag of ${esc(FLAG_NAME[code])}" />`;
// Icons for Egypt's two points: line drawings in cream with a gold accent, drawn on (each stroke
// runs from 0 to its length) as the voice names the point. 64 x 64 grid; "c" cream, "a" gold.
const ICONS = {
  pct: [["c", `<circle cx="32" cy="32" r="25" />`], ["a", `<path d="M22.5 41.5 L41.5 22.5" />`], ["a", `<circle cx="23.5" cy="23.5" r="4.2" />`], ["a", `<circle cx="40.5" cy="40.5" r="4.2" />`]],
  coins: [["a", `<ellipse cx="32" cy="17" rx="20" ry="6" />`], ["c", `<path d="M12 17 V27 A20 6 0 0 0 52 27 V17" />`], ["c", `<path d="M12 27 V37 A20 6 0 0 0 52 37 V27" />`], ["c", `<path d="M12 37 V47 A20 6 0 0 0 52 47 V37" />`]],
  wall: [["c", `<rect x="8" y="14" width="48" height="36" rx="1.5" />`], ["a", `<path d="M8 26 H56" />`], ["a", `<path d="M8 38 H56" />`], ...[[24, 14], [40, 14], [16, 26], [32, 26], [48, 26], [24, 38], [40, 38]].map(([x, y]) => ["c", `<path d="M${x} ${y} V${y + 12}" />`])],
  lock: [["c", `<rect x="14" y="28" width="36" height="26" rx="3" />`], ["a", `<path d="M21 28 V21 A11 11 0 0 1 43 21 V28" />`], ["a", `<path d="M32 37 V45" />`]],
  leaf: [["c", `<path d="M13 51 C13 28 28 14 52 12 C52 36 37 51 13 51 Z" />`], ["a", `<path d="M13 51 L38 26" />`]],
  tag: [["c", `<path d="M34 10 H54 V30 L30 54 L10 34 Z" />`], ["a", `<circle cx="45" cy="19" r="4" />`]],
  bolt: [["a", `<path d="M37 5 L16 36 H30 L26 59 L48 26 H34 Z" />`]],
};
const icon = (name, id, label = "") => `<svg id="${id}" class="ic" viewBox="0 0 64 64" ${label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`}>${ICONS[name].map(([c, el]) => el.replace(/ \/>$/, ` class="s ${c}" pathLength="1" />`)).join("")}</svg>`;
// (hidden until it starts: a round line end shows as a dot even at zero length)
const drawIcon = (sel, t0, d = 0.8) => `tl.fromTo("${sel}", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.out" }, ${r2(t0)});
    tl.fromTo("${sel} .s", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ${d}, ease: "power2.inOut", stagger: 0.1 }, ${r2(t0)});`;
// Kinetic text: one span per word; **words** are numbers, in the accent colour.
function words(markup) {
  let gold = false;
  const out = [];
  for (const word of curly(markup).split(/\s+/).filter(Boolean)) {
    let html = "";
    word.split("**").forEach((part, i) => {
      if (i > 0) gold = !gold;
      if (part) html += gold ? `<span class="g">${esc(part)}</span>` : esc(part);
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
const fadeTo = (sel, t0, o, d = 0.45) => `tl.to(${JSON.stringify(sel)}, { opacity: ${o}, duration: ${Math.max(d, 0.45)}, ease: "sine.inOut" }, ${r2(t0)});`;
const riseIn = (sel, t0, d = 0.55) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: ${Math.max(d, 0.45)}, ease: "power2.out" }, ${r2(t0)});`;
const blurIn = (sel, t0, d = 0.55) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: ${Math.max(d, 0.45)}, ease: "power2.out" }, ${r2(t0)});`;
const slideIn = (sel, t0, dx, d = 0.6) => `tl.fromTo(${JSON.stringify(sel)}, { opacity: 0, x: ${dx} }, { opacity: 1, x: 0, duration: ${Math.max(d, 0.45)}, ease: "power2.out" }, ${r2(t0)});`;
const growX = (sel, t0, d = 0.7) => `tl.fromTo(${JSON.stringify(sel)}, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: ${d}, ease: "power2.inOut" }, ${r2(t0)});`;
// A photo's slow push-in across its whole time on screen (the house's only zoom).
const push = (sel, t0, d, from = 1.0, to = 1.06, origin = "50% 50%") => `tl.fromTo(${JSON.stringify(sel)}, { scale: ${from}, transformOrigin: "${origin}" }, { scale: ${to}, duration: ${r2(d)}, ease: "none" }, ${r2(t0)});`;
// Typed text: one span per character, each shown on its own step.
const typed = (s) => [...curly(s)].map((ch) => (ch === " " ? `<span class="ty"> </span>` : `<span class="ty">${esc(ch)}</span>`)).join("");
const typeIn = (sel, t0, n, cps = 26) => `tl.fromTo("${sel} .ty", { opacity: 0 }, { opacity: 1, duration: 0.01, ease: "none", stagger: ${r3(1 / cps)} }, ${r2(t0)});`;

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
    .glyph-up { width: 0.42em; height: 0.7em; margin-left: 0.3em; color: var(--color-gold, #d9a955); vertical-align: -0.02em; }
    .flag { display: inline-block; width: 1.12em; height: 0.84em; margin-right: 0.32em; vertical-align: -0.04em; box-shadow: 0 0 0 1px rgba(244, 241, 234, 0.35); }
    .ic { display: block; overflow: visible; }
    .ic .s { fill: none; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 0; }
    .ic .c { stroke: var(--color-cream, #f4f1ea); }
    .ic .a { stroke: var(--color-gold, #d9a955); }
    .w { display: inline-block; }
    .ty { white-space: pre; }
    .g { color: var(--color-gold, #d9a955); font-weight: 700; }
    .t { font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    .k { font-family: ${SERIF}; font-weight: 700; font-size: 28px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.7); }
    .h { position: absolute; left: 72px; right: 72px; font-family: ${SERIF}; font-weight: 700; font-size: 66px; line-height: 1.08; color: var(--color-cream, #f4f1ea); }
    .credit { position: absolute; left: 72px; right: 72px; top: 1630px; font-family: ${SERIF}; font-size: 24px; line-height: 1.2; color: rgba(244, 241, 234, 0.66); }
    .band { position: absolute; left: 0; right: 0; top: 200px; height: 640px; overflow: hidden; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 70%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 70%, transparent 100%); }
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

// Photos: each credited in its corner and on the end card. The brief asks for presidency, White
// House, pool or agency photos of the summit itself; none are on disk yet, so those beats run on
// their drawn part (see CLIPS.md, "Still needed"). Save a photo under its `src` and re-run.
const PHOTO = {
  table: { src: "assets/footage/leaders-table.jpg", corner: "Photo: to come", end: "" },
  sisi: { src: "assets/footage/sisi-table.jpg", corner: "Photo: to come", end: "" },
  benban: { src: "assets/footage/benban.jpg", corner: "Photo: to come", end: "" },
  dam: { src: "assets/footage/gerd.jpg", corner: "Photo: to come", end: "" },
  cairo: { src: "assets/footage/cairo.jpg", corner: "", end: "" },
  addis: { src: "assets/footage/addis.jpg", corner: "", end: "" },
  fr: { src: "assets/footage/talks-france.jpg", corner: "", end: "" },
  in: { src: "assets/footage/talks-india.jpg", corner: "", end: "" },
  jp: { src: "assets/footage/talks-japan.jpg", corner: "", end: "" },
  tr: { src: "assets/footage/talks-turkiye.jpg", corner: "", end: "" },
  uk: { src: "assets/footage/talks-uk.jpg", corner: "", end: "" },
  dinner: { src: "assets/footage/mar-a-lago-reception.jpg", corner: "Photo: to come", end: "" },
  declaration: { src: "assets/footage/declaration.png", corner: "", end: "" },
};
// The leaders' official portraits (Wikimedia Commons, each under the licence in its credit), cut
// out and toned in the house palette by tools/prepare-leaders.py: lead-<key>-lit.png (navy, brass,
// sand, cream) and lead-<key>-dim.png (navy, slate, cream), 900 x 1000, eyes at 36% from the top.
const LEADERS = {
  sisi: { name: "Abdel Fattah al-Sisi", credit: "Egypt's Ministry of Communications (CC BY 4.0)" },
  abiy: { name: "Abiy Ahmed", credit: "Office of the Prime Minister of Ethiopia" },
  fr: { key: "macron", name: "Emmanuel Macron", credit: "Nebojša Tejić/STA" },
  in: { key: "modi", name: "Narendra Modi", credit: "PMO India (GODL)" },
  jp: { key: "takaichi", name: "Sanae Takaichi", credit: "Cabinet Public Affairs Office (CC BY 4.0)" },
  tr: { key: "erdogan", name: "Recep Tayyip Erdoğan", credit: "Rory Arnold (CC BY 2.0)" },
  uk: { key: "burnham", name: "Andy Burnham", credit: "UK Prime Minister's Office (OGL 3)" },
};
const leadSrc = (k, tone = "lit") => `assets/footage/lead-${LEADERS[k].key || k}-${tone}.png`;
const usedLeads = new Set();
const hasLead = (k) => asset(leadSrc(k)) && asset(leadSrc(k, "dim"));
const leadImg = (k, id, tone = "lit") => (hasLead(k) ? (usedLeads.add(k), `<img id="${id}" class="lead" src="${leadSrc(k, tone)}" alt="${esc(LEADERS[k].name)}" />`) : "");
const leadCredit = (...ks) => {
  const c = ks.filter(hasLead).map((k) => LEADERS[k].credit);
  return c.length ? `${c.length > 1 ? "Photos" : "Photo"}: ${c.join("; ")}` : "";
};
const has = (k) => asset(PHOTO[k].src);
const used = new Set();
const img = (k, id, alt) => (has(k) ? (used.add(k), `<img id="${id}" src="${PHOTO[k].src}" alt="${esc(alt)}" />`) : "");
const credit = (...parts) => parts.filter(Boolean).join(" · ");

// ───────────────────────────── THE GLOBE (behind the whole reel) ─────────────────────────────
// Natural Earth 1:50m via world-atlas, islands under 1,200 km² left out so the views read
// without specks. Written to assets/js/world.js and loaded in the root with d3-geo.
const MEMBERS = { arg: "032", aus: "036", bra: "076", can: "124", chn: "156", fra: "250", deu: "276", ind: "356", idn: "360", ita: "380", jpn: "392", mex: "484", rus: "643", sau: "682", zaf: "710", kor: "410", tur: "792", gbr: "826", usa: "840" };
const EU27 = ["040", "056", "100", "191", "196", "203", "208", "233", "246", "250", "276", "300", "348", "372", "380", "428", "440", "442", "470", "528", "616", "620", "642", "703", "705", "724", "752"];
// The African Union: the 55 member states (Western Sahara as the SADR); Somaliland has no id in
// Natural Earth and is drawn inside Somalia's outline.
const AU55 = ["012", "024", "204", "072", "854", "108", "132", "120", "140", "148", "174", "178", "180", "384", "262", "818", "226", "232", "748", "231", "266", "270", "288", "324", "624", "404", "426", "430", "434", "450", "454", "466", "478", "480", "504", "508", "516", "562", "566", "646", "678", "686", "690", "694", "706", "710", "728", "729", "834", "768", "788", "800", "894", "716", "732"];
const WORLD = {};
const C50 = (() => {
  const world = req("world-atlas/countries-50m.json");
  const MIN = 1200 / 6371 / 6371;
  const keep = (g) => {
    if (g.type === "Polygon") return d3geo.geoArea(g) > MIN ? g : null;
    const polys = g.coordinates.filter((p) => d3geo.geoArea({ type: "Polygon", coordinates: p }) > MIN);
    return polys.length ? { type: "MultiPolygon", coordinates: polys } : null;
  };
  const rd = (c) => (Array.isArray(c[0]) ? c.map(rd) : [+c[0].toFixed(2), +c[1].toFixed(2)]);
  const geoms = world.objects.countries.geometries;
  const C = topojson.feature(world, world.objects.countries).features;
  const byId = (id) => C.find((f) => f.id === id);
  WORLD.land = keep(topojson.merge(world, geoms));
  for (const [k, id] of Object.entries(MEMBERS)) WORLD[k] = keep(byId(id).geometry);
  WORLD.egy = keep(byId("818").geometry);
  WORLD.eu = keep(topojson.merge(world, geoms.filter((g) => EU27.includes(g.id))));
  WORLD.au = keep(topojson.merge(world, geoms.filter((g) => AU55.includes(g.id) || g.properties.name === "Somaliland")));
  for (const k of Object.keys(WORLD)) WORLD[k] = { type: WORLD[k].type, coordinates: rd(WORLD[k].coordinates) };
  mkdirSync(join(ROOT, "assets/js"), { recursive: true });
  writeFileSync(join(ROOT, "assets/js/world.js"), `// Natural Earth 1:50m (public domain) via world-atlas: land (islands under 1,200 km² left out),\n// the G20 members, Egypt, and the outlines of the EU and the African Union. Written by tools/build-reel.mjs.\nwindow.WORLD = ${JSON.stringify(WORLD)};\n`);
  const D3 = join(process.env.NODE_PATH_MAPGEN || process.cwd(), "node_modules");
  for (const f of ["d3-array/dist/d3-array.min.js", "d3-geo/dist/d3-geo.min.js"]) if (existsSync(join(D3, f))) copyFileSync(join(D3, f), join(ROOT, "assets/js", f.split("/").pop()));
  return { byId };
})();
const NILE = JSON.parse(readFileSync(join(ROOT, "tools/nile.json"), "utf8"));
// Places (longitude, latitude).
const PLACE = {
  doral: [-80.34, 25.81], cairo: [31.24, 30.04], idku: [30.27, 31.33], damietta: [31.72, 31.46],
  khartoum: [32.53, 15.6], gerd: [35.09, 11.22], bam: [43.33, 12.6], suez: [32.55, 29.97], london: [-0.13, 51.51],
};
// "The Red Sea route to Suez" (the brief: our geography, not the declaration's): from Bab
// al-Mandab up the middle of the Red Sea and the Gulf of Suez.
const ROUTE = [[43.33, 12.6], [42.9, 13.6], [41.9, 15.2], [40.6, 17.4], [39.4, 19.4], [38.2, 21.4], [37.0, 23.4], [35.8, 25.3], [34.6, 27.0], [33.9, 27.8], [33.2, 28.7], [32.75, 29.4], [32.55, 29.97]];

// The camera: [time, centre longitude, centre latitude, radius px, centre x, centre y, opacity,
// via]. Between two keys it moves on a cubic curve. A key marked via (1) is passed through
// without stopping (each value keeps moving the way it was going, monotone, no overshoot); any
// other key is a landing, where the camera comes to rest. Longitudes are unwrapped so each move
// turns the short way. The globe is drawn with motion blur whenever it moves more than a few
// pixels a frame.
const GU = { south: G("guests", "South"), wasnt: G("guests", "wasn't") };
const HUB = { and: G("hub", "And") };
const DAM = { egypt: G("dam", "Egypt"), eth: G("dam", "Ethiopia"), still: G("dam", "Still"), dam: G("dam", "Dam"), opened: G("dam", "opened") };
const TX = { and: G("text", "And"), bab: G("text", "Bab") };
const NX = { will: G("next", "Will") };
const SPLIT = r2(DAM.egypt - 0.35); // the split screen comes in
const CAM = [
  // the hook: one sweep west, from the Pacific over Europe and Africa to the Americas, as the
  // members light up; then down onto Miami
  [0, 125, 14, 400, 540, 1190, 1],
  [1.75, 18, 22, 400, 540, 1190, 1, 1],
  [3.15, -60, 24, 470, 540, 1190, 1, 1],
  [4.5, -80.34, 25.81, 1150, 540, 1150, 1],
  // the seats: Miami rises behind the counter
  [S.seats.start + 1.0, -80.34, 25.81, 900, 540, 760, 0.85],
  [S.guests.start + 0.1, -80.34, 25.81, 900, 540, 760, 0.85],
  // to Africa, low under the guest list, then up for South Africa
  [S.guests.start + 2.3, -20, 2, 700, 540, 1560, 0.6, 1],
  [GU.south - 0.2, 24, -16, 620, 540, 1180, 1],
  [S.cairo.start - 0.25, 25, -14, 620, 540, 1180, 1, 1],
  // Egypt, Cairo pinned, in the upper half, on the left: President al-Sisi's portrait stands on
  // the right (the "sisi" overlay)
  [S.cairo.start + 1.9, 31, 26.5, 1500, 320, 640, 1],
  [S.energy.start + 0.4, 31.6, 26, 1500, 320, 640, 0.9, 1],
  [S.hub.start - 0.9, 32.4, 25, 1500, 320, 640, 0.85],
  // the map of Egypt: the two LNG terminals on the coast
  [S.hub.start + 1.75, 30.8, 27.6, 4400, 540, 1100, 1],
  [HUB.and - 0.15, 30.9, 27.4, 4400, 540, 1100, 1],
  // up the Nile: the camera tilts south and pulls back as the gold line runs upstream
  [S.dam.start + 0.4, 32.3, 21.5, 2500, 540, 960, 1, 1],
  [DAM.dam + 0.3, 33.6, 17.4, 2250, 540, 980, 1],
  [SPLIT, 33.6, 17.4, 2250, 540, 980, 1],
  [SPLIT + 0.6, 33.6, 17.4, 2250, 540, 980, 0.3],
  [DAM.still - 0.5, 33.6, 17.4, 2250, 540, 980, 0.3],
  [DAM.still + 0.1, 33.6, 17.4, 2250, 540, 980, 1],
  // low and dim under the talks and the declaration, drifting to the Red Sea
  [S.talks.start + 1.0, 37, 18, 2300, 540, 1760, 0.45],
  [TX.and - 0.5, 39, 19, 2300, 540, 1760, 0.45],
  // Bab al-Mandab, and the route up the Red Sea to Suez
  [TX.and + 0.8, 38.4, 21.2, 2300, 540, 1010, 1],
  [S.next.start + 0.1, 38.2, 21.4, 2300, 540, 1010, 1],
  // pulls back and turns to the Atlantic: Miami to the UK
  [S.next.start + 2.3, -34, 42, 600, 540, 1110, 1],
  [S.endcard.start + XF, -37, 42, 600, 540, 1110, 0.7],
].map((k) => k.map(r3));
// The same curve in the build, to time the members' lights to the sweep.
function slope(keys, i, k) {
  const a = keys[i - 1], b = keys[i], c = keys[i + 1];
  if (!a || !c || !b[7]) return 0;
  const d0 = (b[k] - a[k]) / (b[0] - a[0]), d1 = (c[k] - b[k]) / (c[0] - b[0]);
  return d0 * d1 <= 0 ? 0 : 2 / (1 / d0 + 1 / d1);
}
function pw(keys, tt, k) {
  if (tt <= keys[0][0]) return keys[0][k];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (tt < b[0]) {
      const h = b[0] - a[0], u = (tt - a[0]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * slope(keys, i, k) * h + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * slope(keys, i + 1, k) * h;
    }
  }
  return keys[keys.length - 1][k];
}
// Each member lights when the sweep brings it near the centre of the globe, one at a time (at
// least 0.11 s apart), with a soft tick; then the EU and the African Union outlines, and Egypt in
// gold inside the AU.
const LIGHT = (() => {
  const items = [...Object.keys(MEMBERS).map((k) => ({ k, c: d3geo.geoCentroid(WORLD[k]) })), { k: "eu", c: [12, 50] }, { k: "au", c: [20, 5] }];
  for (const it of items) {
    it.t = 4.4;
    for (let tt = 0.2; tt < 4.4; tt += 0.02) if (d3geo.geoDistance(it.c, [pw(CAM, tt, 1), pw(CAM, tt, 2)]) < 0.9) { it.t = tt; break; }
  }
  items.sort((a, b) => a.t - b.t);
  items.forEach((it, i) => { if (i) it.t = Math.max(it.t, items[i - 1].t + 0.11); it.t = r2(it.t); });
  return Object.fromEntries(items.map((it) => [it.k, it.t]));
})();
const k01 = (pairs) => [[0, 0], ...pairs].map(([a, b, via]) => (via ? [r3(a), b, 0, 0, 0, 0, 0, 1] : [r3(a), b]));
const FADE_MEMBERS = r2(S.seats.start + 1.8); // the members dim once the seats are counted
const EGY_GOLD = r2(LIGHT.au + 0.3);
// Lit layers, drawn in this order: [key, fill, stroke, line width, opacity keys].
const LAYERS = [
  // Full white while they light; softer once the camera closes on Miami, so the pin leads.
  ...Object.keys(MEMBERS).filter((k) => k !== "zaf").map((k) => [k, CREAM, "", 0, k01([[LIGHT[k] - 0.01, 0], ...(LIGHT[k] + 0.25 < 3.4 ? [[LIGHT[k] + 0.25, 0.85], [3.4, 0.85], [4.4, 0.62]] : [[LIGHT[k] + 0.25, 0.62]]), [FADE_MEMBERS, 0.62], [FADE_MEMBERS + 0.8, 0]])]),
  ["zaf", CREAM, "", 0, k01([[LIGHT.zaf - 0.01, 0], [LIGHT.zaf + 0.25, 0.85], [GU.wasnt - 0.1, 0.85], [GU.wasnt + 0.7, 0]])],
  ["zaf", "#6f7480", "", 0, k01([[GU.wasnt - 0.1, 0], [GU.wasnt + 0.7, 0.95], [S.cairo.start + 0.8, 0.95], [S.cairo.start + 1.6, 0]])],
  ["eu", "", CREAM, 2.5, k01([[LIGHT.eu - 0.01, 0], [LIGHT.eu + 0.3, 0.9], [FADE_MEMBERS, 0.9], [FADE_MEMBERS + 0.8, 0]])],
  ["au", "", CREAM, 2.5, k01([[LIGHT.au - 0.01, 0], [LIGHT.au + 0.3, 0.9], [FADE_MEMBERS, 0.9], [FADE_MEMBERS + 0.8, 0], [S.guests.start + 2.0, 0], [GU.south, 0.55], [S.cairo.start + 0.6, 0.55], [S.cairo.start + 1.4, 0]])],
  // Egypt in gold; quieter on the map of Egypt; neutral (unlit) for the dam, where both sides get
  // the same treatment; back for the declaration and the Red Sea
  ["egy", GOLD, "", 0, k01([[EGY_GOLD - 0.01, 0], [EGY_GOLD + 0.35, 1], [S.hub.start, 1], [S.hub.start + 0.8, 0]])],
  ["egy", "", GOLD, 3, k01([[S.hub.start + 0.1, 0], [S.hub.start + 0.8, 0.9], [S.dam.start, 0.9], [S.dam.start + 0.8, 0], [S.text.start, 0], [S.text.start + 0.8, 0.9], [S.next.start + 1.2, 0.9], [S.next.start + 1.9, 0]])],
];
// Lines that draw themselves: the Nile from the Delta (both branches) up to the dam, a short
// stub of the White Nile where the line splits at Khartoum, and the Red Sea route.
const P_NILE = k01([[HUB.and - 0.1, 0], [HUB.and + 0.7, NILE.frac.cairo, 1], [S.dam.start + 0.9, NILE.frac.khartoum, 1], [DAM.dam + 0.2, 1]]);
const T_KH = r2(S.dam.start + 0.9);
const LINES = [
  { id: "rosetta", c: NILE.rosetta, color: GOLD, w: 4, p: k01([[HUB.and - 0.1, 0], [HUB.and + 0.7, 1]]), a: k01([[HUB.and - 0.1, 1], [S.talks.start + 0.4, 1], [S.talks.start + 1.0, 0]]) },
  { id: "nile", c: NILE.nile, color: GOLD, w: 4.5, p: P_NILE, a: k01([[HUB.and - 0.1, 1], [S.talks.start + 0.4, 1], [S.talks.start + 1.0, 0]]) },
  { id: "white", c: NILE.white, color: CREAM, w: 2.5, p: k01([[T_KH - 0.1, 0], [T_KH + 0.8, 1]]), a: k01([[T_KH - 0.1, 0.55], [S.talks.start + 0.4, 0.55], [S.talks.start + 1.0, 0]]) },
  { id: "route", c: ROUTE, color: GOLD, w: 5, p: k01([[TX.and + 0.3, 0], [TX.and + 2.8, 1]]), a: k01([[TX.and + 0.3, 1], [S.next.start + 1.2, 1], [S.next.start + 1.9, 0]]) },
];
const ARCS = [{ from: PLACE.doral, to: PLACE.london, p: k01([[S.next.start + 1.3, 0], [S.next.start + 2.6, 1]]), a: k01([[S.next.start + 1.3, 0], [S.next.start + 1.35, 1]]) }];
const PINS = [
  { id: "doral", ll: PLACE.doral, pulse: true, a: k01([[3.7, 0], [4.15, 1], [S.guests.start + 0.4, 1], [S.guests.start + 1.0, 0], [S.next.start + 1.0, 0], [S.next.start + 1.4, 1]]) },
  { id: "cairo", ll: PLACE.cairo, pulse: true, a: k01([[S.cairo.start + 0.9, 0], [S.cairo.start + 1.4, 1], [S.hub.start + 0.1, 1], [S.hub.start + 0.6, 0]]) },
  { id: "idku", ll: PLACE.idku, pulse: false, a: k01([[S.hub.start + 0.9, 0], [S.hub.start + 1.35, 1], [HUB.and + 0.4, 1], [HUB.and + 1.0, 0]]) },
  { id: "damietta", ll: PLACE.damietta, pulse: false, a: k01([[S.hub.start + 1.1, 0], [S.hub.start + 1.55, 1], [HUB.and + 0.4, 1], [HUB.and + 1.0, 0]]) },
  { id: "khartoum", ll: PLACE.khartoum, pulse: false, a: k01([[T_KH - 0.2, 0], [T_KH + 0.25, 1], [SPLIT, 1], [SPLIT + 0.5, 0]]) },
  { id: "gerd", ll: PLACE.gerd, pulse: true, a: k01([[DAM.dam - 0.1, 0], [DAM.dam + 0.35, 1], [S.talks.start + 0.4, 1], [S.talks.start + 1.0, 0]]) },
  { id: "bam", ll: PLACE.bam, pulse: true, a: k01([[TX.and + 0.1, 0], [TX.and + 0.55, 1], [S.next.start + 1.0, 1], [S.next.start + 1.6, 0]]) },
  { id: "suez", ll: PLACE.suez, pulse: false, a: k01([[TX.and + 2.5, 0], [TX.and + 2.95, 1], [S.next.start + 1.0, 1], [S.next.start + 1.6, 0]]) },
  { id: "london", ll: PLACE.london, pulse: true, a: k01([[S.next.start + 2.4, 0], [S.next.start + 2.85, 1]]) },
];
{
  const LABS = [
    { id: "doral", ll: PLACE.doral, dx: 30, dy: -70, html: `<p class="gl-n">${esc(say("Trump National Doral"))}</p><p class="gl-d">${words("**14–15 Dec**")}</p>`, a: k01([[3.85, 0], [4.35, 1], [S.guests.start + 0.3, 1], [S.guests.start + 0.8, 0]]) },
    { id: "idku", ll: PLACE.idku, dx: -26, dy: -18, right: true, html: `<p class="gl-n">${esc(say("Idku"))}</p>`, a: PINS[2].a },
    { id: "damietta", ll: PLACE.damietta, dx: 26, dy: -18, html: `<p class="gl-n">${esc(say("Damietta"))}</p>`, a: PINS[3].a },
    { id: "khartoum", ll: PLACE.khartoum, dx: -24, dy: -20, right: true, html: `<p class="gl-s">${esc(say("Khartoum"))}</p>`, a: PINS[4].a },
    { id: "gerd", ll: PLACE.gerd, dx: 30, dy: -18, html: `<p class="gl-s">${esc(say("Blue Nile"))}</p>`, a: k01([[DAM.dam, 0], [DAM.dam + 0.5, 1], [SPLIT - 0.1, 1], [SPLIT + 0.35, 0]]) },
    { id: "bam", ll: PLACE.bam, dx: 30, dy: -18, html: `<p class="gl-n">${esc(say("Bab al-Mandab"))}</p>`, a: PINS[6].a },
    { id: "suez", ll: PLACE.suez, dx: -26, dy: -18, right: true, html: `<p class="gl-n">${esc(say("Suez"))}</p>`, a: PINS[7].a },
    { id: "miami", ll: PLACE.doral, dx: 26, dy: 10, html: `<p class="gl-n">${esc(say("Miami"))}</p>`, a: k01([[S.next.start + 1.1, 0], [S.next.start + 1.6, 1]]) },
    { id: "uk", ll: PLACE.london, dx: -24, dy: -60, right: true, html: `<p class="gl-n">${esc(say("United Kingdom"))}</p>`, a: k01([[S.next.start + 2.5, 0], [S.next.start + 3.0, 1]]) },
  ];
  files.globe = `<template>
  <!-- Generated by tools/build-reel.mjs. The globe behind the whole reel: Natural Earth (public
       domain), drawn each frame with d3-geo. One camera turns it between the beats (CAM), lights
       the G20 members, Egypt and the EU and AU outlines (LAYERS), draws the Nile, the Red Sea route
       and the arc to the UK (LINES, ARCS), and pins the places (PINS, labels). -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    #gl-cv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .gl-lab { position: absolute; left: 0; top: 0; opacity: 0; }
    .gl-in { position: absolute; left: 0; top: 0; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); white-space: nowrap; text-shadow: 0 1px 8px rgba(19, 33, 58, 0.9); }
    .gl-in.r { transform: translateX(-100%); text-align: right; }
    .gl-n { font-weight: 700; font-size: 36px; line-height: 1.12; }
    .gl-s { font-size: 30px; line-height: 1.1; color: rgba(244, 241, 234, 0.85); }
    .gl-d { margin-top: 6px; font-size: 32px; line-height: 1.15; color: rgba(244, 241, 234, 0.9); }
    .gl-in .g { color: var(--color-gold, #d9a955); font-weight: 700; }
    .gl-in .w { display: inline-block; }
  </style>
  <div id="root" data-composition-id="globe" data-width="1080" data-height="1920">
    <canvas id="gl-cv" width="1080" height="1920" data-layout-allow-overflow></canvas>
${LABS.map((l) => `    <div id="gl-l-${l.id}" class="gl-lab" data-layout-ignore><div class="gl-in${l.right ? " r" : ""}" style="left:${l.dx}px; top:${l.dy}px">${l.html}</div></div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const CAM = ${JSON.stringify(CAM)};
    const LAYERS = ${JSON.stringify(LAYERS)};
    const LINES = ${JSON.stringify(LINES)};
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
    // A drawn line's first fraction p (by length along the line).
    const CUM = LINES.map((L) => { const c = [0]; for (let i = 1; i < L.c.length; i++) c.push(c[i - 1] + d3.geoDistance(L.c[i - 1], L.c[i])); return c; });
    function part(L, cum, p) {
      const total = cum[cum.length - 1], d = p * total, pts = [L.c[0]];
      for (let i = 1; i < L.c.length; i++) {
        if (cum[i] <= d) { pts.push(L.c[i]); continue; }
        const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1]);
        pts.push(d3.geoInterpolate(L.c[i - 1], L.c[i])(u));
        break;
      }
      return pts;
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
      for (const [k, fill, stroke, lw, keys] of LAYERS) {
        const a = pw(keys, t, 1);
        if (a < 0.004) continue;
        c.globalAlpha = ga * a;
        c.beginPath(); path(W[k]);
        if (fill) { c.fillStyle = fill; c.fill(); c.strokeStyle = "rgba(19, 33, 58, 0.5)"; c.lineWidth = 1; c.stroke(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); }
      }
      c.globalAlpha = ga;
      c.beginPath(); path(SPHERE); c.strokeStyle = "rgba(244, 241, 234, 0.24)"; c.lineWidth = 1.5; c.stroke();
      LINES.forEach((L, i) => {
        const p = pw(L.p, t, 1), a = pw(L.a, t, 1);
        if (p < 0.002 || a < 0.004) return;
        c.globalAlpha = ga * a;
        c.beginPath(); path({ type: "LineString", coordinates: part(L, CUM[i], Math.min(p, 1)) });
        c.strokeStyle = L.color; c.lineWidth = L.w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
      });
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
    // shutter.
    const SHUT = 1 / 60;
    const off = document.createElement("canvas");
    off.width = 1080; off.height = 1920;
    const octx = off.getContext("2d");
    function smear(t0, t1) {
      const r = (pw(CAM, t0, 3) + pw(CAM, t1, 3)) / 2;
      const ang = d3.geoDistance([pw(CAM, t0, 1), pw(CAM, t0, 2)], [pw(CAM, t1, 1), pw(CAM, t1, 2)]);
      return ang * r + Math.abs(pw(CAM, t1, 3) - pw(CAM, t0, 3)) + Math.abs(pw(CAM, t1, 5) - pw(CAM, t0, 5));
    }
    function draw(t) {
      const lo = t - SHUT / 2, hi = t + SHUT / 2;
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
      const centre = [pw(CAM, t, 1), pw(CAM, t, 2)], ga = pw(CAM, t, 6);
      LABS.forEach((l, i) => {
        const el = labEls[i], a = pw(l.a, t, 1);
        const front = d3.geoDistance(l.ll, centre) < Math.PI / 2 - 0.05;
        const xy = P(l.ll);
        el.style.transform = "translate(" + xy[0].toFixed(1) + "px, " + xy[1].toFixed(1) + "px)";
        el.style.opacity = front ? (a * Math.min(1, ga + 0.15)).toFixed(3) : "0";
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
// The globe turns as the 19 members light up one by one with a soft tick, then the EU and AU
// outlines; Egypt glows gold inside the AU. The camera crosses the Atlantic and drops onto Miami
// (pin: Trump National Doral, 14–15 Dec). The question is on screen in full (no captions here).
{
  const q1 = line("Egypt isn't in the G20.");
  const q2 = line("Why was President al-Sisi there?");
  files.hook = scene({
    id: "hook",
    fadeIn: false,
    style: `    #hk-top { position: absolute; left: 0; right: 0; top: 0; height: 760px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.92) 0%, rgba(19, 33, 58, 0.8) 60%, rgba(19, 33, 58, 0)); }
    #hk-q1 { top: 320px; font-size: 76px; }
    #hk-q2 { top: 424px; font-size: 76px; text-wrap: balance; }`,
    body: `      <div id="hk-top" data-layout-allow-occlusion></div>
      <h1 id="hk-q1" class="h">${q1}</h1>
      <h1 id="hk-q2" class="h">${q2}</h1>
      <p class="credit" data-layout-ignore>Map: Natural Earth</p>`,
    js: [wordsIn("#hk-q1", 0.0, 0.05), wordsIn("#hk-q2", G("hook", "why") - 0.25, 0.05)].join("\n    "),
  });
}

// ───────────────────────────── 2 · THE SEATS ─────────────────────────────
// A summit table: 21 seats come up around it, clockwise from the top, while "21" counts up at
// its centre; a thin ring fills to 85%. Miami stays pinned on the globe above; the pool photo of
// the leaders' table goes across the top when it arrives.
{
  const T = { n: w("seats", "21"), about: w("seats", "About"), p: w("seats", "85") };
  const odo = odometer("se-21", "21", T.n - 0.1, T.n + 0.9, 132);
  say("21 seats"); say("~85% of the world economy");
  const R = 150, CIRC = r2(2 * Math.PI * R);
  // the table: 420 x 330 at (72, 940); seats on an ellipse around it
  const SEATS = Array.from({ length: 21 }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 21; return [r2(210 + 186 * Math.cos(a)), r2(165 + 136 * Math.sin(a))]; });
  files.seats = scene({
    id: "seats",
    style: `    #se-band { opacity: 0; }
    #se-table { position: absolute; left: 72px; top: 940px; width: 420px; height: 330px; overflow: visible; }
    #se-n { position: absolute; left: 72px; top: 1034px; width: 420px; text-align: center; font-family: ${SERIF}; font-weight: 700; color: var(--color-gold, #d9a955); line-height: 1; }
    #se-nl { position: absolute; left: 72px; top: 1292px; width: 420px; text-align: center; font-family: ${SERIF}; font-size: 44px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #se-ring { position: absolute; left: 560px; top: 920px; width: 360px; height: 360px; }
    #se-p { position: absolute; left: 560px; top: 1040px; width: 360px; text-align: center; font-family: ${SERIF}; font-weight: 700; font-size: 96px; line-height: 1; color: var(--color-gold, #d9a955); }
    #se-pl { position: absolute; left: 520px; right: 60px; top: 1300px; text-align: center; font-family: ${SERIF}; font-size: 38px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    #se-shade { position: absolute; left: 0; right: 0; top: 820px; height: 1100px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.82) 22%, rgba(19, 33, 58, 0.82) 100%); }`,
    body: `      <div id="se-band" class="band">${img("table", "se-img", "The leaders' table")}</div>
      <div id="se-shade" data-layout-allow-occlusion></div>
      <svg id="se-table" viewBox="0 0 420 330" aria-label="A table with 21 seats"><ellipse id="se-top" cx="210" cy="165" rx="142" ry="96" fill="rgba(244, 241, 234, 0.07)" stroke="rgba(244, 241, 234, 0.5)" stroke-width="2.5" />${SEATS.map(([x, y], i) => `<circle id="se-s${i}" class="se-s" cx="${x}" cy="${y}" r="15" fill="${CREAM}" />`).join("")}</svg>
      <p id="se-n">${odo.html}</p>
      <p id="se-nl">seats</p>
      <svg id="se-ring" viewBox="0 0 360 360" aria-label="85%"><circle cx="180" cy="180" r="${R}" fill="none" stroke="rgba(244, 241, 234, 0.16)" stroke-width="14" /><circle id="se-arc" cx="180" cy="180" r="${R}" fill="none" stroke="${GOLD}" stroke-width="14" stroke-linecap="butt" transform="rotate(-90 180 180)" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}" /></svg>
      <p id="se-p">~85%</p>
      <p id="se-pl">${words("of the world economy")}</p>
      <p class="credit" data-layout-ignore>${esc(credit(has("table") && PHOTO.table.corner, "Map: Natural Earth"))}</p>`,
    js: [has("table") ? fadeIn("#se-band", 0.1, 0.6) : "", has("table") ? push("#se-img", 0, S.seats.dur + XF) : "",
      fadeIn("#se-top", T.n - 0.55, 0.5),
      `tl.fromTo(".se-s", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 0.92, scale: 1, duration: 0.45, ease: "power2.out", stagger: 0.042 }, ${r2(T.n - 0.2)});`,
      fadeIn("#se-n", T.n - 0.15, 0.45), odo.js, fadeIn("#se-nl", T.n + 0.3, 0.5),
      fadeIn("#se-ring", T.about - 0.35, 0.45),
      `tl.fromTo("#se-arc", { strokeDashoffset: ${CIRC} }, { strokeDashoffset: ${r2(CIRC * 0.15)}, duration: 1.3, ease: "power2.inOut" }, ${r2(T.about - 0.3)});`,
      blurIn("#se-p", T.about - 0.2, 0.6), wordsIn("#se-pl", T.about + 0.2, 0.04)].join("\n    "),
  });
}

// ───────────────────────────── 3 · THE GUESTS ─────────────────────────────
// The guest list types itself out; "Egypt" turns gold. Then the globe rises over Africa: South
// Africa, lit at the start, fades to grey. No reason is given for its absence (the brief).
{
  const T = { host: w("guests", "host"), egypt: w("guests", "Egypt"), south: w("guests", "South"), wasnt: w("guests", "wasn't") };
  const L1 = say("Guests picked by the host"), L2 = say("Egypt: invited"), L3 = say("alongside Kenya and Nigeria");
  files.guests = scene({
    id: "guests",
    style: `    #gu-list { position: absolute; left: 72px; right: 72px; top: 330px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #gu-h { font-size: 30px; }
    #gu-rule { margin: 26px 0 30px; height: 2px; background: rgba(244, 241, 234, 0.3); }
    #gu-1 { font-size: 72px; line-height: 1.1; font-weight: 700; }
    #gu-2 { margin-top: 18px; font-size: 46px; line-height: 1.2; color: rgba(244, 241, 234, 0.86); }
    #gu-za { position: absolute; left: 72px; right: 72px; top: 330px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #gu-za1 { font-weight: 700; font-size: 72px; line-height: 1.1; }
    #gu-za2 { margin-top: 14px; font-size: 46px; line-height: 1.2; color: rgba(244, 241, 234, 0.9); }
    .gu-fl { position: relative; display: inline-block; width: 1.12em; height: 0.84em; margin-right: 0.32em; vertical-align: -0.04em; }
    .gu-fl .flag { position: absolute; left: 0; top: 0; width: 100%; height: 100%; margin: 0; }`,
    body: `      <div id="gu-list">
        <p id="gu-h" class="k">${esc(L1)}</p>
        <div id="gu-rule"></div>
        <p id="gu-1"><span id="gu-egf" class="gu-fl">${flag("eg")}</span><span id="gu-eg">${typed("Egypt")}</span>${typed(L2.slice(5))}</p>
        <p id="gu-2">${typed("alongside ")}<span id="gu-kef" class="gu-fl">${flag("ke")}</span>${typed("Kenya and ")}<span id="gu-ngf" class="gu-fl">${flag("ng")}</span>${typed("Nigeria")}</p>
      </div>
      <div id="gu-za"><p id="gu-za1"><span class="gu-fl">${flag("za", "gu-zaf")}${flag("za-grey", "gu-zag")}</span>${esc(say("South Africa"))}</p><p id="gu-za2">${words(say("member · not invited"))}</p></div>
      <p class="credit" data-layout-ignore>Map: Natural Earth</p>`,
    js: [fadeIn("#gu-h", T.host - 0.6, 0.5), growX("#gu-rule", T.host - 0.4, 0.7),
      fadeIn("#gu-egf", T.egypt - 0.6, 0.45),
      typeIn("#gu-1", T.egypt - 0.45, L2.length, 22),
      `tl.to("#gu-eg", { color: "${GOLD}", duration: 0.6, ease: "sine.inOut" }, ${r2(T.egypt + 0.35)});`,
      // "alongside " types in 0.22 s, "Kenya and " in the next 0.22 s: each flag comes up as
      // its name starts
      typeIn("#gu-2", T.egypt + 0.15, L3.length, 45),
      fadeIn("#gu-kef", T.egypt + 0.3, 0.45), fadeIn("#gu-ngf", T.egypt + 0.52, 0.45),
      fadeOut("#gu-list", T.south + 1.0, 0.45),
      `tl.set("#gu-za", { opacity: 0 }, 0);`,
      fadeIn("#gu-za", T.south + 1.3, 0.5), wordsIn("#gu-za2", T.wasnt - 0.6, 0.06),
      // South Africa's flag goes grey with the country on the globe
      `tl.set("#gu-zag", { opacity: 0 }, 0);`, fadeIn("#gu-zag", T.wasnt - 0.1, 0.7)].join("\n    "),
  });
}

// ───────────────────────────── 4 · WHAT DID CAIRO COME TO SAY? ─────────────────────────────
// The globe turns to Egypt, Cairo pinned (the presidency photo of President al-Sisi at the
// summit table goes across the top when it arrives). Big "1" and "2" slide in.
{
  const T = { what: w("cairo", "what"), two: w("cairo", "Two") };
  files.cairo = scene({
    id: "cairo",
    style: `    #ca-band { opacity: 0; }
    #ca-shade { position: absolute; left: 0; right: 0; top: 820px; height: 1100px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.82) 24%, rgba(19, 33, 58, 0.82) 100%); }
    #ca-q { top: 930px; font-size: 72px; }
    .ca-n { position: absolute; top: 1080px; font-family: ${SERIF}; font-weight: 700; font-size: 260px; line-height: 1; color: var(--color-gold, #d9a955); }
    .ca-i { position: absolute; top: 1150px; width: 120px; height: 120px; }`,
    body: `      <div id="ca-band" class="band">${img("sisi", "ca-img", "President al-Sisi at the summit table")}</div>
      <div id="ca-shade" data-layout-allow-occlusion></div>
      <h2 id="ca-q" class="h">${line("What did Cairo come to say?")}</h2>
      <p id="ca-1" class="ca-n" style="left:150px">1</p>
      <div class="ca-i" style="left:318px">${icon("pct", "ca-i1", "The cost of money")}</div>
      <p id="ca-2" class="ca-n" style="left:620px">2</p>
      <div class="ca-i" style="left:790px">${icon("bolt", "ca-i2", "Energy")}</div>
      <p class="credit" data-layout-ignore>${esc(credit(has("sisi") && PHOTO.sisi.corner, leadCredit("sisi"), "Map: Natural Earth"))}</p>`,
    js: [has("sisi") ? fadeIn("#ca-band", 0.1, 0.6) : "", has("sisi") ? push("#ca-img", 0, S.cairo.dur + XF) : "",
      wordsIn("#ca-q", T.what - 0.35, 0.05),
      slideIn("#ca-1", T.two - 0.35, -60, 0.6), slideIn("#ca-2", T.two - 0.15, 60, 0.6),
      drawIcon("#ca-i1", T.two - 0.2, 0.75), drawIcon("#ca-i2", T.two, 0.75)].join("\n    "),
  });
}

// ───────────────────────────── PRESIDENT AL-SISI, beats 4 to 6 ─────────────────────────────
// His official portrait, cut out and toned in brass and cream, stands on the right while the
// globe holds Egypt on the left, from "What did Cairo come to say?" through his two points. It
// sits under the beats (their shades darken its lower half, their text runs over it) and leaves
// as the globe closes in on the LNG terminals.
const SISI = { start: r2(S.cairo.start), dur: r2(S.hub.start + 0.2 - S.cairo.start) };
if (hasLead("sisi")) {
  files.sisi = `<template>
  <!-- Generated by tools/build-reel.mjs. President al-Sisi's official portrait (${esc(LEADERS.sisi.credit)}),
       cut out and toned by tools/prepare-leaders.py. -->
  <link rel="stylesheet" href="assets/ceteris.css" />
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #ss-all { position: absolute; inset: 0; opacity: 0; }
    #ss-p { position: absolute; left: 500px; top: 270px; width: 560px; height: 622px; -webkit-mask-image: linear-gradient(to bottom, #000 66%, transparent 100%); mask-image: linear-gradient(to bottom, #000 66%, transparent 100%); }
    #ss-p img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    #ss-n { position: absolute; right: 72px; top: 850px; text-align: right; font-family: ${SERIF}; font-weight: 700; font-size: 28px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244, 241, 234, 0.78); }
  </style>
  <div id="root" data-composition-id="sisi" data-width="1080" data-height="1920">
    <div id="ss-all">
      <div id="ss-p">${leadImg("sisi", "ss-img")}</div>
      <p id="ss-n">${esc(say("President al-Sisi"))}</p>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#ss-all", { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "sine.inOut" }, 0.7);
    tl.fromTo("#ss-p", { y: 28 }, { y: 0, duration: 1.4, ease: "power2.out" }, 0.7);
    tl.fromTo("#ss-img", { scale: 1, transformOrigin: "50% 40%" }, { scale: 1.05, duration: ${r2(SISI.dur - 0.7)}, ease: "none" }, 0.7);
    tl.to("#ss-all", { opacity: 0, duration: 0.6, ease: "sine.inOut" }, ${r2(SISI.dur - 0.85)});
    window.__timelines["sisi"] = tl;
  </script>
</template>
`;
}

// ───────────────────────────── 5 · ONE: THE COST OF MONEY ─────────────────────────────
// The three words stack one by one on the voice's words, each with its icon drawing itself (a
// percentage for borrowing costs, a stack of coins for debt, a wall for protectionism) and a
// small upward arrow.
{
  const T = { cost: w("money", "cost"), bor: w("money", "borrowing"), debt: w("money", "debt"), pro: w("money", "protectionism") };
  say("1 · The cost of money");
  const ROWS = [["Borrowing costs", T.bor, "pct"], ["Debt", T.debt, "coins"], ["Protectionism", T.pro, "wall"]];
  ROWS.forEach(([x]) => say(x));
  files.money = scene({
    id: "money",
    style: `    #mn-band { opacity: 0; }
    #mn-shade { position: absolute; left: 0; right: 0; top: 800px; height: 1120px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.84) 22%, rgba(19, 33, 58, 0.84) 100%); }
    #mn-h { position: absolute; left: 72px; right: 72px; top: 900px; display: flex; align-items: baseline; gap: 30px; font-family: ${SERIF}; }
    #mn-1 { font-weight: 700; font-size: 150px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    #mn-t { font-weight: 700; font-size: 70px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .mn-r { position: absolute; left: 72px; right: 72px; height: 84px; display: flex; align-items: center; gap: 30px; font-family: ${SERIF}; font-size: 56px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .mn-r .ic { width: 76px; height: 76px; flex: none; }`,
    body: `      <div id="mn-band" class="band">${img("sisi", "mn-img", "President al-Sisi at the summit table")}</div>
      <div id="mn-shade" data-layout-allow-occlusion></div>
      <div id="mn-h"><p id="mn-1">1</p><p id="mn-t">${words("The cost of money")}</p></div>
${ROWS.map(([x, , ic], i) => `      <div id="mn-r${i}" class="mn-r" style="top:${1080 + i * 104}px">${icon(ic, `mn-i${i}`)}<p>${esc(x)}${UP}</p></div>`).join("\n")}
      <p class="credit" data-layout-ignore>${esc(credit(has("sisi") && PHOTO.sisi.corner, leadCredit("sisi"), "Map: Natural Earth"))}</p>`,
    js: [has("sisi") ? `tl.set("#mn-band", { opacity: 1 }, 0);` : "", has("sisi") ? push("#mn-img", 0, S.money.dur + XF, 1.03, 1.08) : "",
      slideIn("#mn-1", 0.0, -40, 0.55), wordsIn("#mn-t", T.cost - 0.3, 0.05),
      ...ROWS.map(([, at], i) => riseIn(`#mn-r${i}`, at - 0.15, 0.5)),
      ...ROWS.map(([, at], i) => drawIcon(`#mn-i${i}`, at - 0.15, 0.6)),
      ...ROWS.map(([, at], i) => `tl.fromTo("#mn-r${i} .glyph-up", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" }, ${r2(at + 0.15)});`)].join("\n    "),
  });
}

// ───────────────────────────── 6 · TWO: ENERGY ─────────────────────────────
// The three words of the energy definition as he says them, each with its icon drawing itself (a
// padlock, a leaf, a price tag). Then the two targets on a grid of 100 cells, one per percentage
// point: 45 fill in gold for 2028, five more for 2030. Benban solar park goes across the top when
// its photo arrives; until then Egypt stays on the globe, President al-Sisi beside it.
{
  const T = { en: w("energy", "Energy"), sup: w("energy", "Supply"), sec: w("energy", "secure"), sus: w("energy", "sustainable"), aff: w("energy", "affordable"), tg: w("energy", "targets"), p45: w("energy", "45"), y28: w("energy", "2028"), p50: w("energy", "50") };
  say("2 · Energy");
  const DEF = [["secure", T.sec, "lock"], ["sustainable", T.sus, "leaf"], ["affordable", T.aff, "tag"]];
  say("Supply must be secure, sustainable and affordable");
  const TARGETS = [["45%", "by 2028", 45, T.p45 - 0.1], ["50%", "by 2030", 50, T.y28 + 0.25]];
  say("45% renewables by 2028"); say("50% by 2030"); say("renewables");
  // the grid: cell k (0-99) is filled k-th, from the bottom row up, left to right
  const CELL = 34, GAP = 6;
  const cells = Array.from({ length: 100 }, (_, k) => ({ x: (k % 10) * (CELL + GAP), y: (9 - Math.floor(k / 10)) * (CELL + GAP), g: k < 45 ? 1 : k < 50 ? 2 : 0 }));
  files.energy = scene({
    id: "energy",
    style: `    #en-band { opacity: 0; }
    #en-shade { position: absolute; left: 0; right: 0; top: 720px; height: 1200px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.84) 20%, rgba(19, 33, 58, 0.84) 100%); }
    #en-h { position: absolute; left: 72px; right: 72px; top: 820px; display: flex; align-items: baseline; gap: 30px; font-family: ${SERIF}; }
    #en-2 { font-weight: 700; font-size: 150px; line-height: 0.9; color: var(--color-gold, #d9a955); }
    #en-t { font-weight: 700; font-size: 70px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    #en-def { position: absolute; left: 72px; right: 72px; top: 1004px; font-family: ${SERIF}; }
    #en-def .k { display: block; margin-bottom: 18px; }
    .en-d { display: flex; align-items: center; gap: 28px; height: 84px; font-size: 54px; line-height: 1; color: var(--color-cream, #f4f1ea); }
    .en-d .ic { width: 66px; height: 66px; flex: none; }
    #en-grid { position: absolute; left: 72px; top: 1004px; width: ${10 * CELL + 9 * GAP}px; height: ${10 * CELL + 9 * GAP}px; }
    .en-c { position: absolute; width: ${CELL}px; height: ${CELL}px; background: rgba(244, 241, 234, 0.07); box-shadow: inset 0 0 0 1.5px rgba(244, 241, 234, 0.26); }
    .en-c i { position: absolute; inset: 0; background: var(--color-gold, #d9a955); opacity: 0; }
    #en-lab { position: absolute; left: 530px; right: 72px; top: 1004px; font-family: ${SERIF}; }
    .en-tg { margin-top: 34px; }
    .en-v { font-weight: 700; font-size: 104px; line-height: 1; color: var(--color-gold, #d9a955); }
    .en-y { margin-top: 8px; font-size: 42px; line-height: 1; color: var(--color-cream, #f4f1ea); }`,
    body: `      <div id="en-band" class="band">${img("benban", "en-img", "Benban solar park, Aswan")}</div>
      <div id="en-shade" data-layout-allow-occlusion></div>
      <div id="en-h"><p id="en-2">2</p><p id="en-t">${words("Energy")}</p></div>
      <div id="en-def"><p class="k">${esc(say("Supply must be"))}</p>${DEF.map(([x, , ic], i) => `<div id="en-d${i}" class="en-d">${icon(ic, `en-i${i}`)}<p>${esc(x)}</p></div>`).join("")}</div>
      <div id="en-grid" aria-label="100 cells: 45 filled for 2028, 50 for 2030">
${cells.map((c, k) => `        <div class="en-c" style="left:${c.x}px; top:${c.y}px">${c.g ? `<i class="en-f${c.g}"></i>` : ""}</div>`).join("\n")}
      </div>
      <div id="en-lab"><p class="k">${esc("Renewables")}</p>
${TARGETS.map(([v, y], i) => `        <div id="en-tg${i}" class="en-tg"><p class="en-v">${esc(v)}</p><p class="en-y">${esc(y)}</p></div>`).join("\n")}
      </div>
      <p class="credit" data-layout-ignore>${esc(credit(has("benban") && PHOTO.benban.corner, leadCredit("sisi"), "Map: Natural Earth"))}</p>`,
    js: [has("benban") ? fadeIn("#en-band", 0.1, 0.7) : "", has("benban") ? push("#en-img", 0, S.energy.dur + XF) : "",
      slideIn("#en-2", 0.0, -40, 0.55), wordsIn("#en-t", T.en - 0.3, 0.05),
      `tl.set("#en-def", { opacity: 0 }, 0);`, fadeIn("#en-def", T.sup - 0.3, 0.45),
      `tl.set(".en-d p", { opacity: 0.0 }, 0);`,
      ...DEF.map(([, at], i) => blurIn(`#en-d${i} p`, at - 0.1, 0.5)),
      ...DEF.map(([, at], i) => drawIcon(`#en-i${i}`, at - 0.2, 0.7)),
      fadeOut("#en-def", T.tg - 0.55, 0.45),
      // the grid comes up empty, then fills on the two numbers
      `tl.set(["#en-grid", "#en-lab"], { opacity: 0 }, 0);`, fadeIn(["#en-grid", "#en-lab"], T.tg - 0.2, 0.5),
      `tl.set(".en-tg", { opacity: 0 }, 0);`,
      ...TARGETS.map(([, , , at], i) => riseIn(`#en-tg${i}`, at - 0.1, 0.45)),
      `tl.to(".en-f1", { opacity: 1, duration: 0.45, ease: "sine.inOut", stagger: 0.02 }, ${r2(TARGETS[0][3])});`,
      `tl.to(".en-f2", { opacity: 1, duration: 0.45, ease: "sine.inOut", stagger: 0.08 }, ${r2(TARGETS[1][3])});`].join("\n    "),
  });
}

// ───────────────────────────── 7 · THE PITCH, AND THE NILE ─────────────────────────────
// A map of Egypt (the globe close in): the Idku and Damietta LNG terminals pinned. Then the globe
// tilts south and a gold line traces the Nile upstream from the Delta.
{
  const T = { pitch: w("hub", "pitch"), hub: w("hub", "regional"), and: w("hub", "And"), law: w("hub", "international") };
  files.hub = scene({
    id: "hub",
    style: `    #hb-h { top: 330px; font-size: 64px; }
    #hb-lng { position: absolute; left: 72px; top: 436px; }
    #hb-n { position: absolute; left: 72px; right: 72px; top: 428px; font-family: ${SERIF}; font-size: 54px; line-height: 1.15; color: var(--color-cream, #f4f1ea); }
    #hb-n1 { font-weight: 700; }
    #hb-top { position: absolute; left: 0; right: 0; top: 0; height: 720px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.8), rgba(19, 33, 58, 0.55) 70%, rgba(19, 33, 58, 0)); }`,
    body: `      <div id="hb-top" data-layout-allow-occlusion></div>
      <h2 id="hb-h" class="h">${line("Regional energy hub")}</h2>
      <p id="hb-lng" class="k">${esc(say("LNG terminals"))}</p>
      <p id="hb-n"><span id="hb-n1">${words(say("The Nile:"))}</span> <span id="hb-n2">${line("international law")}</span></p>
      <p class="credit" data-layout-ignore>Map: Natural Earth</p>`,
    js: [wordsIn("#hb-h", T.hub - 0.3, 0.06), fadeIn("#hb-lng", T.hub + 0.4, 0.5),
      fadeOut("#hb-lng", T.and - 0.2, 0.4), fadeTo("#hb-h", T.and + 0.1, 0.6, 0.5),
      wordsIn("#hb-n1", T.and + 0.1, 0.06), wordsIn("#hb-n2", T.law - 0.25, 0.06)].join("\n    "),
  });
}

// ───────────────────────────── 8 · THE BACKDROP: THE DAM ─────────────────────────────
// The gold line splits at Khartoum and follows the Blue Nile into Ethiopia; the dam is pinned
// near the Sudan border (its aerial photo goes across the top when it arrives). Then a split
// screen with equal time and equal type: Cairo left, Addis Ababa right, both up for the whole
// exchange, each at full strength while its side is read. Each side carries its flag and its
// leader (President al-Sisi, Prime Minister Abiy Ahmed): the same cut-out at the same size, slate
// while the other side is read, brass while its own is. It ends on "Still no agreement" over the
// river. President al-Sisi did not name the dam in Miami: it is background (the brief).
{
  const T = { bd: w("dam", "backdrop"), dam: w("dam", "Dam"), egypt: w("dam", "Egypt"), drought: w("dam", "drought"), eth: w("dam", "Ethiopia"), pc: w("dam", "86"), perm: w("dam", "permission"), still: w("dam", "Still") };
  const split = r2(SPLIT - S.dam.start);
  const SIDES = [
    ["cairo", say("Cairo"), [line("binding deal"), line("warns of drought and floods")], T.egypt, "eg", "sisi"],
    ["addis", say("Addis Ababa"), [line("**86%** of the Nile starts here"), line("rejects claims")], T.eth, "et", "abiy"],
  ];
  // Same colour on both sides: the 86% is bold, in cream, like everything else on the split.
  files.dam = scene({
    id: "dam",
    style: `    #dm-band { opacity: 0; }
    #dm-head { position: absolute; left: 72px; right: 72px; top: 330px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    #dm-h1 { font-weight: 700; font-size: 54px; line-height: 1.08; }
    #dm-h2 { margin-top: 10px; font-size: 40px; line-height: 1.15; color: rgba(244, 241, 234, 0.9); }
    #dm-top { position: absolute; left: 0; right: 0; top: 0; height: 640px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.85), rgba(19, 33, 58, 0.6) 70%, rgba(19, 33, 58, 0)); }
    #dm-split { position: absolute; left: 0; right: 0; top: 0; bottom: 0; }
    .dm-side { position: absolute; top: 500px; width: 444px; height: 900px; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); }
    .dm-por { position: absolute; left: 0; top: 392px; width: 444px; height: 493px; -webkit-mask-image: linear-gradient(to bottom, #000 64%, transparent 97%); mask-image: linear-gradient(to bottom, #000 64%, transparent 97%); }
    .dm-por img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .dm-nm { position: absolute; left: 0; right: 0; top: 860px; text-align: center; font-weight: 700; font-size: 28px; line-height: 1; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(244, 241, 234, 0.8); }
    .dm-pic { position: relative; width: 444px; height: 300px; overflow: hidden; background: rgba(244, 241, 234, 0.05); margin-bottom: 34px; }
    .dm-pic img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
    .dm-cap { font-weight: 700; font-size: 30px; line-height: 1; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-cream, #f4f1ea); }
    .dm-rule { margin: 22px 0 24px; height: 2px; background: rgba(244, 241, 234, 0.4); }
    .dm-l { font-size: 50px; line-height: 1.16; margin-bottom: 26px; }
    .dm-l .g { color: var(--color-cream, #f4f1ea); }
    #dm-mid { position: absolute; left: 539px; top: 500px; width: 2px; height: 880px; background: rgba(244, 241, 234, 0.3); }
    #dm-shade { position: absolute; left: 0; right: 0; top: 460px; height: 960px; background: rgba(19, 33, 58, 0.72); }
    #dm-still { top: 560px; text-align: center; font-size: 84px; }`,
    body: `      <div id="dm-band" class="band">${img("dam", "dm-img", "The Grand Ethiopian Renaissance Dam")}</div>
      <div id="dm-top" data-layout-allow-occlusion></div>
      <div id="dm-head"><p id="dm-h1">${words(say("Grand Ethiopian Renaissance Dam"))}</p><p id="dm-h2">${line("Blue Nile · opened **2025**")}</p></div>
      <div id="dm-split">
        <div id="dm-shade" data-layout-allow-occlusion></div>
${SIDES.map(([id, cap, ls, , fl, ld], i) => `        <div id="dm-${id}" class="dm-side" style="left:${i ? 564 : 72}px">${has(id) ? `<div class="dm-pic">${img(id, `dm-${id}-img`, cap)}</div>` : ""}<p class="dm-cap">${flag(fl)}${esc(cap)}</p><div class="dm-rule"></div>${ls.map((l, j) => `<p id="dm-${id}${j}" class="dm-l">${l}</p>`).join("")}${hasLead(ld) ? `<div class="dm-por">${leadImg(ld, `dm-${id}-dim`, "dim")}${leadImg(ld, `dm-${id}-lit`, "lit")}</div><p class="dm-nm">${esc(say(LEADERS[ld].name))}</p>` : ""}</div>`).join("\n")}
        <div id="dm-mid"></div>
      </div>
      <h2 id="dm-still" class="h">${line("Still no agreement")}</h2>
      <p class="credit" data-layout-ignore>${esc(credit(has("dam") && PHOTO.dam.corner, leadCredit("sisi", "abiy"), "Map: Natural Earth"))}</p>`,
    js: [`tl.set("#dm-head", { opacity: 0 }, 0);`, fadeIn("#dm-head", T.bd + 0.4, 0.5), wordsIn("#dm-h1", T.bd + 0.5, 0.05), wordsIn("#dm-h2", T.dam + 0.3, 0.06), fadeOut("#dm-head", T.still - 0.45, 0.45),
      has("dam") ? fadeIn("#dm-band", T.dam + 0.5, 0.7) : "", has("dam") ? push("#dm-img", T.dam + 0.5, split - T.dam, 1.0, 1.05) : "", has("dam") ? fadeOut("#dm-band", split - 0.3, 0.5) : "",
      `tl.set("#dm-split", { opacity: 0 }, 0);`, fadeIn("#dm-split", split, 0.6),
      // both sides come up together; the side being read is at full strength, the other at 55%
      `tl.set([".dm-l"], { opacity: 0.55 }, 0);`,
      ...SIDES[0][2].map((_, j) => fadeTo(`#dm-cairo${j}`, T.egypt + j * 0.9, 1, 0.45)),
      ...SIDES[0][2].map((_, j) => fadeTo(`#dm-cairo${j}`, T.eth - 0.3, 0.55, 0.45)),
      ...SIDES[1][2].map((_, j) => fadeTo(`#dm-addis${j}`, T.eth + j * 1.6, 1, 0.45)),
      ...SIDES[0][2].map((_, j) => fadeTo(`#dm-cairo${j}`, T.perm + 0.2, 1, 0.45)),
      // the leaders: slate, then brass while their side is read
      hasLead("sisi") ? `tl.set(["#dm-cairo-lit", "#dm-addis-lit"], { opacity: 0 }, 0);` : "",
      hasLead("sisi") ? fadeTo("#dm-cairo-lit", T.egypt - 0.1, 1, 0.6) : "", hasLead("sisi") ? fadeTo("#dm-cairo-lit", T.eth - 0.3, 0, 0.5) : "",
      hasLead("abiy") ? fadeTo("#dm-addis-lit", T.eth - 0.1, 1, 0.6) : "",
      hasLead("sisi") ? fadeTo("#dm-cairo-lit", T.perm + 0.2, 1, 0.6) : "",
      fadeOut("#dm-split", T.still - 0.45, 0.45),
      wordsIn("#dm-still", T.still - 0.05, 0.07)].join("\n    "),
  });
}

// ───────────────────────────── 9 · BETWEEN SESSIONS ─────────────────────────────
// Five tiles come up, one per bilateral talk: the country's outline (Natural Earth) behind its
// leader's official portrait, toned in brass and cream, with the flag, the country and the
// leader's name. Then the Mar-a-Lago dinner below them. The official handshake photos replace the
// portraits when they arrive.
{
  const T = { bil: w("talks", "Bilateral"), din: w("talks", "dinner") };
  const TILES = [["fr", "France", "250"], ["in", "India", "356"], ["jp", "Japan", "392"], ["tr", "Türkiye", "792"], ["uk", "UK", "826"]];
  TILES.forEach(([, n]) => say(n));
  say("bilateral talks");
  const FL = { fr: "fr", in: "in", jp: "jp", tr: "tr", uk: "gb" };
  const TW = 300, TH = 420;
  // Each tile's outline: the country's polygons (France: metropolitan France and Corsica),
  // fitted behind the portrait.
  const outline = (code) => {
    const f = C50.byId(code);
    let g = f.geometry;
    if (code === "250") g = { type: "MultiPolygon", coordinates: g.coordinates.filter((p) => { const c = d3geo.geoCentroid({ type: "Polygon", coordinates: p }); return c[0] > -6 && c[0] < 11 && c[1] > 40; }) };
    const proj = d3geo.geoMercator().fitExtent([[18, 22], [TW - 18, 318]], g);
    return d3geo.geoPath(proj)(g);
  };
  const POS = [[72, 350], [390, 350], [708, 350], [231, 788], [549, 788]];
  files.talks = scene({
    id: "talks",
    style: `    #tk-k { position: absolute; left: 72px; top: 300px; }
    .tk { position: absolute; width: ${TW}px; height: ${TH}px; background: rgba(19, 33, 58, 0.88); box-shadow: inset 0 0 0 1px rgba(244, 241, 234, 0.28); overflow: hidden; }
    .tk svg { position: absolute; left: 0; top: 0; width: ${TW}px; height: ${TH}px; }
    .tk svg path { fill: rgba(244, 241, 234, 0.08); stroke: rgba(244, 241, 234, 0.55); stroke-width: 2; stroke-linejoin: round; }
    .tk .por { position: absolute; left: 0; top: 44px; width: ${TW}px; height: ${r2(TW * 10 / 9)}px; -webkit-mask-image: linear-gradient(to bottom, #000 62%, transparent 96%); mask-image: linear-gradient(to bottom, #000 62%, transparent 96%); }
    .tk .por img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .tk > img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
    .tk .lab { position: absolute; left: 0; right: 0; bottom: 0; padding: 56px 6px 16px; text-align: center; font-family: ${SERIF}; color: var(--color-cream, #f4f1ea); background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.92) 48%); }
    .tk .cn { font-weight: 700; font-size: 32px; line-height: 1; }
    .tk .ln { margin-top: 8px; font-size: 28px; letter-spacing: -0.01em; line-height: 1; color: rgba(244, 241, 234, 0.86); }
    #tk-d { position: absolute; left: 72px; right: 72px; top: 1240px; font-family: ${SERIF}; }
    #tk-d1 { font-weight: 700; font-size: 72px; line-height: 1.05; color: var(--color-cream, #f4f1ea); }
    #tk-band { position: absolute; left: 0; right: 0; top: 200px; height: 760px; opacity: 0; overflow: hidden; -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 74%, transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 74%, transparent 100%); }
    #tk-band img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }`,
    body: `      <p id="tk-k" class="k">${esc("Bilateral talks")}</p>
${TILES.map(([k, n, code], i) => `      <div id="tk-${k}" class="tk" style="left:${POS[i][0]}px; top:${POS[i][1]}px">${has(k) ? img(k, `tk-${k}-img`, n) : `<svg viewBox="0 0 ${TW} ${TH}" aria-hidden="true"><path d="${outline(code)}" /></svg>${hasLead(k) ? `<div class="por">${leadImg(k, `tk-${k}-lead`)}</div>` : ""}`}<div class="lab"><p class="cn">${flag(FL[k])}${esc(n)}</p>${hasLead(k) && !has(k) ? `<p class="ln">${esc(say(LEADERS[k].name))}</p>` : ""}</div></div>`).join("\n")}
      <div id="tk-band">${img("dinner", "tk-img", "The Mar-a-Lago reception")}</div>
      <div id="tk-d"><p id="tk-d1">${line("Dinner: Mar-a-Lago")}</p></div>
      <p class="credit" data-layout-ignore>${esc(credit(has("dinner") && PHOTO.dinner.corner, ...TILES.filter(([k]) => has(k)).map(([k]) => PHOTO[k].corner), leadCredit(...TILES.filter(([k]) => !has(k)).map(([k]) => k)), TILES.some(([k]) => !has(k)) && "Outlines: Natural Earth"))}</p>`,
    js: [fadeIn("#tk-k", 0.1, 0.5),
      `tl.set(".tk", { opacity: 0 }, 0);`,
      ...TILES.map(([k], i) => `tl.fromTo("#tk-${k}", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, ${r2(T.bil - 0.6 + i * 0.15)});`),
      ...TILES.filter(([k]) => hasLead(k) && !has(k)).map(([k]) => push(`#tk-${k}-lead`, T.bil - 0.6, S.talks.dur + XF - (T.bil - 0.6), 1.0, 1.04, "50% 40%")),
      ...TILES.map(([k]) => fadeTo(`#tk-${k}`, T.din - 0.35, has("dinner") ? 0 : 0.7, 0.45)),
      has("dinner") ? fadeIn("#tk-band", T.din - 0.3, 0.5) : "",
      `tl.set("#tk-d", { opacity: 0 }, 0);`, fadeIn("#tk-d", T.din - 0.2, 0.45), wordsIn("#tk-d1", T.din - 0.2, 0.06)].join("\n    "),
  });
}

// ───────────────────────────── 10 · THE FINAL TEXT ─────────────────────────────
// The declaration as a card: its name, then Egypt (signed as guest, in gold) and Brazil (not
// listed). The signatory list that scrolls and stops on Egypt needs the White House text, not yet
// in hand. Then the globe zooms to Bab al-Mandab and a gold route line runs up the Red Sea to
// Suez.
{
  const T = { dec: w("text", "Doral"), egypt: w("text", "Egypt"), brazil: w("text", "Brazil's"), and: w("text", "And"), bab: w("text", "Bab") };
  files.text = scene({
    id: "text",
    style: `    #tx-card { position: absolute; left: 72px; right: 72px; top: 360px; padding: 52px 56px 44px; background: var(--color-cream, #f4f1ea); color: var(--color-navy, #13213a); font-family: ${SERIF}; box-shadow: 0 18px 50px rgba(5, 10, 20, 0.45); }
    #tx-t { font-weight: 700; font-size: 74px; line-height: 1; }
    #tx-rule { margin: 34px 0 30px; height: 3px; background: var(--color-brass, #b8873b); }
    .tx-r { position: relative; font-size: 50px; line-height: 1.2; margin-bottom: 22px; }
    .tx-hl { position: absolute; left: -12px; right: -12px; top: 4px; bottom: 0; background: var(--color-sand, #e8dac0); }
    .tx-r span.in { position: relative; }
    #tx-r0 b { color: var(--color-gold-dark, #9a6e2e); }
    .tx-r .flag { box-shadow: 0 0 0 1px rgba(19, 33, 58, 0.3); }
    #tx-nav { top: 330px; font-size: 64px; }
    #tx-top { position: absolute; left: 0; right: 0; top: 0; height: 640px; background: linear-gradient(to bottom, rgba(19, 33, 58, 0.8), rgba(19, 33, 58, 0.5) 70%, rgba(19, 33, 58, 0)); }`,
    body: `      <div id="tx-card">
        <p id="tx-t">${esc(say("Doral Declaration"))}</p>
        <div id="tx-rule"></div>
        <p id="tx-r0" class="tx-r"><span id="tx-hl" class="tx-hl"></span><span class="in">${flag("eg")}<b>${esc(say("Egypt"))}</b>: signed as guest</span></p>
        <p id="tx-r1" class="tx-r"><span class="in">${flag("br")}${esc(say("Brazil: not listed"))}</span></p>
      </div>
      <div id="tx-b">
        <div id="tx-top" data-layout-allow-occlusion></div>
        <h2 id="tx-nav" class="h">${line("Free navigation: Bab al-Mandab")}</h2>
      </div>
      <p class="credit" data-layout-ignore>Map: Natural Earth</p>`,
    js: [`tl.fromTo("#tx-card", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, ${r2(T.dec - 0.45)});`,
      say("Egypt: signed as guest") && `tl.set(["#tx-r0", "#tx-r1"], { opacity: 0 }, 0);`,
      riseIn("#tx-r0", T.egypt - 0.15, 0.5),
      `tl.fromTo("#tx-hl", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power2.inOut" }, ${r2(T.egypt + 0.35)});`,
      riseIn("#tx-r1", T.brazil - 0.15, 0.5),
      `tl.to("#tx-card", { opacity: 0, y: -30, duration: 0.5, ease: "sine.inOut" }, ${r2(T.and - 0.55)});`,
      `tl.set("#tx-b", { opacity: 0 }, 0);`, fadeIn("#tx-b", T.and - 0.1, 0.5), wordsIn("#tx-nav", T.and, 0.06)].join("\n    "),
  });
}

// ───────────────────────────── 11 · NEXT UP ─────────────────────────────
// The globe pulls back and turns; a gold arc runs from Miami to the UK (the 2027 presidency).
// The hand-off, then the open question, on screen in full.
{
  const T = { next: w("next", "Next"), y: w("next", "2027"), will: w("next", "Will") };
  files.next = scene({
    id: "next",
    style: `    #nx-f { position: absolute; left: 72px; top: 286px; font-size: 76px; line-height: 1; }
    #nx-h { top: 380px; font-size: 64px; }
    #nx-q { top: 1250px; font-size: 70px; }
    #nx-shade { position: absolute; left: 0; right: 0; top: 1150px; bottom: 0; background: linear-gradient(to bottom, rgba(19, 33, 58, 0), rgba(19, 33, 58, 0.86) 24%, rgba(19, 33, 58, 0.9)); }`,
    body: `      <p id="nx-f">${flag("gb")}</p>
      <h2 id="nx-h" class="h">${line("Next: United Kingdom, **2027**")}</h2>
      <div id="nx-shade" data-layout-allow-occlusion></div>
      <h2 id="nx-q" class="h">${line("Will Africa's finance ask make the agenda?")}</h2>
      <p class="credit" data-layout-ignore>Map: Natural Earth</p>`,
    js: [riseIn("#nx-f", T.next - 0.3, 0.5), wordsIn("#nx-h", T.next - 0.1, 0.06),
      `tl.set("#nx-shade", { opacity: 0 }, 0);`, fadeIn("#nx-shade", T.will - 0.6, 0.6),
      wordsIn("#nx-q", T.will - 0.1, 0.07)].join("\n    "),
  });
}

// ───────────────────────────── END CARD ─────────────────────────────
{
  const SOURCES = say("Sources: Egyptian presidency (via Ahram Online, Daily News Egypt), Council of the EU, White House"), DATE = say("Information as of 16 December 2026");
  const photos = [...used].map((k) => PHOTO[k].end).filter(Boolean);
  const leads = Object.keys(LEADERS).filter((k) => usedLeads.has(k)).map((k) => `${LEADERS[k].name}: ${LEADERS[k].credit}`);
  const CREDITS = [...(photos.length ? [`Photos: ${photos.join("; ")}`] : []), ...(leads.length ? [`Portraits (Wikimedia Commons): ${leads.join("; ")}`] : []), "Maps: Natural Earth (countries, rivers) · Flags: flag-icons (MIT)"];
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
    #ec-small { position: absolute; left: 72px; right: 72px; bottom: 262px; text-align: center; color: #5a5446; font-family: ${SERIF}; font-size: 26px; line-height: 1.32; }
    #ec-small p + p { margin-top: 8px; }
    #ec-date { color: var(--color-navy, #13213a); font-weight: 700; font-size: 30px; }`,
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
// The text is the script as read, in the brief's spelling; each word's time comes from Whisper's,
// matched by a sequence alignment. The hook's question and the last beat are on screen in full,
// so captions run from line 2 to line 10.
const CAPS = {
  2: "21 seats. About 85% of the world economy.",
  3: "The host, Donald Trump, picked the guests. Egypt was one. South Africa, Africa's only member country, wasn't invited.",
  4: "So what did Cairo come to say? Two things.",
  5: "One: the cost of money. President al-Sisi asked the G20 to act on high borrowing costs, rising debt and protectionism.",
  6: "Two: energy. Producing more isn't enough, he said. Supply must be secure, sustainable and affordable. Egypt's targets: 45% renewables by 2028. 50% by 2030.",
  7: "Then a pitch: Egypt as a regional energy hub. And on the Nile: dams on shared rivers must follow international law.",
  8: "The backdrop: Ethiopia's Grand Renaissance Dam, opened in 2025. Egypt wants a legally binding deal on how it's filled and run, and warns of drought and floods downstream. Ethiopia says 86% of the Nile's water starts in its highlands, and it needs no one's permission to use it. Still no deal.",
  9: "Between sessions: bilateral talks, then dinner at Mar-a-Lago.",
  10: "The final text: the Doral Declaration. Egypt signed on as a guest. Brazil's name isn't on it. And a call for free navigation through Bab al-Mandab, the Red Sea route to Suez.",
};
for (const c of Object.values(CAPS)) if (BANNED.test(c)) throw new Error(`banned word in captions: ${c}`);
const nrm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
function vwords(n) {
  const out = [];
  for (const x of vo(n).words) {
    const tx = x.text.trim();
    if (out.length && /^[-'.%]/.test(tx)) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + tx, end: x.end };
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
    tl.fromTo("#cap-fade", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.inOut" }, ${r2(S.seats.start)});
    tl.to("#cap-fade", { opacity: 0, duration: 0.45, ease: "sine.inOut" }, ${r2(S.next.start - 0.4)});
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

// ───────────────────────────── the soft ticks (beat 1) ─────────────────────────────
// One soft tick as each member lights up, then the EU and the AU (the brief's "soft tick"): a
// short, low wooden tick, synthesised here (a 1.9 kHz and a 950 Hz tone, 2 ms in, about 40 ms
// out), quiet under the voice. Written as assets/audio/ticks.wav.
const TICKS = Object.values(LIGHT).sort((a, b) => a - b);
{
  const SR = 48000, len = Math.ceil((Math.max(...TICKS) + 0.3) * SR);
  const buf = new Float32Array(len);
  for (const t0 of TICKS) {
    const i0 = Math.round(t0 * SR);
    for (let i = 0; i < 0.09 * SR && i0 + i < len; i++) {
      const s = i / SR, env = Math.min(1, s / 0.002) * Math.exp(-s / 0.016);
      buf[i0 + i] += 0.07 * env * (0.65 * Math.sin(2 * Math.PI * 1900 * s) + 0.35 * Math.sin(2 * Math.PI * 950 * s));
    }
  }
  const pcm = Buffer.alloc(44 + len * 2);
  pcm.write("RIFF", 0); pcm.writeUInt32LE(36 + len * 2, 4); pcm.write("WAVE", 8); pcm.write("fmt ", 12);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
  pcm.write("data", 36); pcm.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  writeFileSync(join(ROOT, "assets/audio/ticks.wav"), pcm);
}
const TICKS_DUR = r2(Math.max(...TICKS) + 0.3);

// ───────────────────────────── root ─────────────────────────────
const VOICE = Object.keys(LINE).map((id) => [LINE[id], r2(S[id].start + V[id])]);
const MUSIC = existsSync(join(ROOT, "assets/audio/music-bed.wav"));
const host = (id, start, dur, track, kind = "graphics", z = 2) => `      <div id="${id}" style="z-index: ${z}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(start)}" data-duration="${r2(dur)}" data-track-index="${track}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
const index = `<!doctype html>
<!-- Generated by tools/build-reel.mjs. "The G20, seen from Egypt" -->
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
    <title>The G20, seen from Egypt</title>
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
${files.sisi ? host("sisi", SISI.start, SISI.dur, 8, "graphics", 2) : "      <!-- no portrait of President al-Sisi yet: run tools/prepare-leaders.py -->"}
${SCENES.map((s, i) => host(s.id, s.start, s.id === "endcard" ? s.dur : r2(s.dur + XF), 2, "graphics", 3 + i)).join("\n")}
${host("captions", 0, CHROME_END, 3, "captions", 20)}
${host("chrome", 0, CHROME_END, 4, "graphics", 21)}
${VOICE.map(([n, t0]) => `      <audio id="vo-${n}" class="clip" src="${vo(n).file}" data-start="${t0}" data-duration="${vo(n).dur}" data-track-index="5" data-volume="1"></audio>`).join("\n")}
      <audio id="ticks" class="clip" src="assets/audio/ticks.wav" data-start="0" data-duration="${TICKS_DUR}" data-track-index="7" data-volume="1"></audio>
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
console.log(`photos: ${[...used].join(", ") || "none"} · missing: ${Object.keys(PHOTO).filter((k) => !has(k)).join(", ") || "none"}`);
console.log(`lights: ${Object.entries(LIGHT).map(([k, v]) => `${k}@${v}`).join(" ")}`);
console.log(SCENES.map((s) => `${s.id}@${s.start}(${s.dur})`).join("  "));
