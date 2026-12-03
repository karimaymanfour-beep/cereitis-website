// make-logos.cjs: the seven shipping lines' official logos as one-colour cream marks.
//
//   node tools/make-logos.cjs        (from this reel's folder; uses the pre-installed Playwright)
//
// Reads assets/logos/<slug>.svg (the official files, from Wikimedia Commons: see CLIPS.md) and
// writes <slug>-mono.png beside each: cream (#F4F1EA) on transparent, cropped to the mark. The
// shapes are the companies' own; only the colour changes. White inside a logo (Maersk's star,
// the inside of Evergreen's globe) becomes a gap, so each still reads as its logo on navy.
// Logos are git-ignored (trademarks; the repository is public).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "assets", "logos");
const SLUGS = ["evergreen", "one", "maersk", "msc", "cma-cgm", "hapag-lloyd", "cosco"];
const CREAM = [244, 241, 234];
const LONG = 1400; // px on the long side

function size(svg) {
  const vb = svg.match(/viewBox\s*=\s*["']\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)/i);
  if (vb) return [+vb[3], +vb[4]];
  const w = svg.match(/\swidth\s*=\s*["']([\d.]+)/), h = svg.match(/\sheight\s*=\s*["']([\d.]+)/);
  if (w && h) return [+w[1], +h[1]];
  throw new Error("no size in svg");
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const slug of SLUGS) {
    const src = path.join(DIR, `${slug}.svg`);
    if (!fs.existsSync(src)) { console.log(`missing ${slug}.svg`); continue; }
    const svg = fs.readFileSync(src, "utf8");
    const [vw, vh] = size(svg);
    const k = LONG / Math.max(vw, vh);
    const W = Math.round(vw * k), H = Math.round(vh * k);
    const url = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
    const png = await page.evaluate(async ({ url, W, H, CREAM }) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = W + 8; c.height = H + 8;
      const g = c.getContext("2d");
      g.drawImage(img, 4, 4, W, H);
      const d = g.getImageData(0, 0, c.width, c.height);
      const p = d.data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let i = 0; i < p.length; i += 4) {
        const a = p[i + 3] / 255;
        // un-premultiplied colour; white (and near-white) reads as a gap
        const m = Math.min(p[i], p[i + 1], p[i + 2]);
        const cover = Math.max(0, Math.min(1, (255 - m) / 120));
        const out = Math.round(255 * a * cover);
        p[i] = CREAM[0]; p[i + 1] = CREAM[1]; p[i + 2] = CREAM[2]; p[i + 3] = out;
        if (out > 8) {
          const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width);
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      g.putImageData(d, 0, 0);
      const o = document.createElement("canvas");
      o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
      o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
      return { data: o.toDataURL("image/png"), w: o.width, h: o.height };
    }, { url, W, H, CREAM });
    fs.writeFileSync(path.join(DIR, `${slug}-mono.png`), Buffer.from(png.data.split(",")[1], "base64"));
    console.log(`${slug}-mono.png ${png.w}x${png.h}`);
  }
  await browser.close();
})();
