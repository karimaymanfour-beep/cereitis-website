"""Leader cut-outs: one crop, one scale, one light, toned in the house palette.

    python3 -I tools/prepare-leaders.py <portraits-dir> <modnet.onnx> [--sheet out.png]

<portraits-dir> holds sisi.jpg, abiy.jpg, macron.jpg, modi.jpg, takaichi.jpg, erdogan.jpg and
burnham.jpg: the official portraits listed in CLIPS.md (Wikimedia Commons, each under the
licence given there). <modnet.onnx> is MODNet, the portrait-matting model (Apache-2.0), from
huggingface.co/Xenova/modnet (onnx/model.onnx). Adapted from the France 2027 reel's
prepare-heads.py.

For each portrait:
  1. MODNet separates the person from the background (flags, seals and backdrops go).
  2. The crop is set from the eyes (EYES below, measured on the source): the same eye line and
     eye spacing in every cut-out, so every face is the same size in the same place.
  3. Exposure is matched on the face (median brightness around the eyes and cheeks).
  4. The picture is toned in the house palette: brightness mapped onto a ramp of brand colours,
     so no camera colour is left.
       LIT  navy -> brass -> sand -> cream
       DIM  navy -> slate -> cream
Writes assets/footage/lead-<name>-lit.png and lead-<name>-dim.png: 900 x 1000, transparent
around the person, faded out where the source picture ends and along the canvas's bottom.
The files are git-ignored (licensed photos, public repository).
"""

import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

src_dir, model_path = Path(sys.argv[1]), sys.argv[2]
sheet_out = sys.argv[sys.argv.index("--sheet") + 1] if "--sheet" in sys.argv else None
OUT = Path(__file__).resolve().parent.parent / "assets" / "footage"
OUT.mkdir(parents=True, exist_ok=True)

# Pupils (viewer's left, viewer's right) in source pixels, measured on the downloaded files
# (sizes: sisi 703 x 885, abiy 960 x 1227, macron 1280 x 1771, modi 371 x 463,
# takaichi 1148 x 1484, erdogan 1280 x 1656, burnham 1280 x 1705).
EYES = {
    "sisi": ((265, 250), (362, 245)),
    "abiy": ((339, 416), (514, 397)),
    "macron": ((481, 565), (706, 545)),
    "modi": ((152, 110), (212, 109)),
    "takaichi": ((466, 440), (625, 440)),
    "erdogan": ((515, 595), (737, 573)),
    "burnham": ((476, 580), (733, 573)),
}
SKIN_L = 0.56  # target median brightness of the face (0-1)
LIT = [(0.0, "#0b1526"), (0.25, "#1d2c48"), (0.6, "#B8873B"), (0.85, "#E8DAC0"), (1.0, "#F4F1EA")]
DIM = [(0.0, "#0b1526"), (0.25, "#13213A"), (0.65, "#8d93a0"), (1.0, "#F4F1EA")]
CW, CH, C_EYE_Y, C_EYE_D = 900, 1000, 0.36, 0.17  # canvas, eye line, eye spacing

sess = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
inp = sess.get_inputs()[0].name


def matte(im):
    """MODNet alpha matte at the image's own size."""
    w, h = im.size
    k = 512 / max(w, h)
    rw, rh = max(32, int(round(w * k / 32)) * 32), max(32, int(round(h * k / 32)) * 32)
    x = np.asarray(im.resize((rw, rh), Image.BILINEAR), dtype=np.float32) / 255.0
    x = ((x - 0.5) / 0.5).transpose(2, 0, 1)[None]
    a = sess.run(None, {inp: x})[0][0, 0]
    a = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    return np.asarray(a, dtype=np.float32) / 255.0


def blur(x, r):
    """Separable box blur, twice (close to a Gaussian), edges clamped."""
    for _ in range(2):
        for ax in (0, 1):
            pad = [(0, 0)] * x.ndim
            pad[ax] = (r + 1, r)
            c = np.cumsum(np.pad(x, pad, mode="edge"), axis=ax)
            hi = np.take(c, np.arange(2 * r + 1, c.shape[ax]), axis=ax)
            lo = np.take(c, np.arange(0, c.shape[ax] - 2 * r - 1), axis=ax)
            x = (hi - lo) / (2 * r + 1)
    return x


def lum(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def tone(rgb, ramp):
    """Map brightness onto a ramp of brand colours."""
    L = np.clip(lum(rgb), 0, 1)
    xs = [x for x, _ in ramp]
    cs = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in ramp], np.float32)
    return np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1)


def person(rgba, box, w, h):
    """Crop box (source px) to w x h; clean the matte's edge. Returns colour and alpha."""
    crop = rgba.transform((w, h), Image.EXTENT, box, resample=Image.BICUBIC)
    c = np.asarray(crop, dtype=np.float32) / 255.0
    rgb, al = c[..., :3], c[..., 3:4]
    # pull the matte in a touch and replace the colour in the soft fringe with the person's own
    # nearby colour, so no halo from a white backdrop or a flag remains
    al = np.clip((al - 0.12) / 0.83, 0, 1)
    am = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.4))
    al = (np.asarray(am, np.float32) / 255.0)[..., None]
    solid = (al > 0.97).astype(np.float32)
    fg = blur(rgb * solid, 9) / (blur(solid, 9) + 1e-4)
    wt = np.clip((0.97 - al) / 0.5, 0, 1) * (blur(solid, 9) > 0.02)
    rgb = rgb * (1 - wt) + fg * wt
    return rgb, al


tiles = []
for name, ((lx, ly), (rx, ry)) in EYES.items():
    im = Image.open(src_dir / f"{name}.jpg").convert("RGB")
    a = matte(im)
    d = np.hypot(rx - lx, ry - ly)
    cx, cy = (lx + rx) / 2, (ly + ry) / 2
    ang = np.degrees(np.arctan2(ry - ly, rx - lx))
    rgba = Image.fromarray(np.dstack([np.asarray(im), (a * 255).astype(np.uint8)]), "RGBA")
    rgba = rgba.rotate(ang, resample=Image.BICUBIC, center=(cx, cy))
    cs = d / (C_EYE_D * CW)  # source px per canvas px
    box = (cx - CW * cs / 2, cy - C_EYE_Y * CH * cs, cx + CW * cs / 2, cy + (1 - C_EYE_Y) * CH * cs)
    rgb, al = person(rgba, box, CW, CH)
    # light: match the face's brightness (a box around the eyes and cheeks) with a gamma
    ey = int(C_EYE_Y * CH)
    face = lum(rgb[ey - 30:ey + 150, int(0.40 * CW):int(0.60 * CW)])
    g = np.log(SKIN_L) / np.log(np.clip(np.median(face), 0.05, 0.95))
    rgb = np.clip(rgb, 0, 1) ** g
    # fade out wherever the source picture ends, and along the canvas's bottom
    cover = Image.new("L", im.size, 255).rotate(ang, resample=Image.BILINEAR, center=(cx, cy))
    cover = np.asarray(cover.transform((CW, CH), Image.EXTENT, box, resample=Image.BILINEAR), np.float32) / 255.0
    cover[-2:, :] = 0
    soft = np.clip((blur(cover, 60) - 0.5) / 0.5, 0, 1)
    al = al * soft[..., None]
    for ramp, suffix in ((LIT, "lit"), (DIM, "dim")):
        px = np.dstack([np.clip(tone(rgb, ramp), 0, 1), al])
        img = Image.fromarray((px * 255).astype(np.uint8), "RGBA")
        img.save(OUT / f"lead-{name}-{suffix}.png", optimize=True)
        tiles.append(img)
    print(f"{name:9} {cs:.2f} source px per px, tilt {ang:+.1f} deg, gamma {g:.2f}")

if sheet_out:
    k = 300
    sheet = Image.new("RGB", (k * len(EYES), int(k * CH / CW) * 2), (19, 33, 58))
    for i, t in enumerate(tiles):
        t = t.resize((k, int(k * CH / CW)))
        sheet.paste(t, ((i // 2) * k, (i % 2) * t.size[1]), t)
    sheet.save(sheet_out)
