"""Make the candidates' headshots alike: one crop, one scale, one backdrop, one light, one tone.

    python3 -I tools/prepare-heads.py <portraits-dir> <modnet.onnx> [--sheet out.png] [--only lisnard,...]

<portraits-dir> holds lepen.jpg, melenchon.jpg, lisnard.jpg, philippe.jpg, attal.jpg and
retailleau.jpg: the portraits listed in CLIPS.md (Wikimedia Commons, each under the licence
given there). <modnet.onnx> is MODNet, the portrait-matting model (Apache-2.0), from
huggingface.co/Xenova/modnet (onnx/model.onnx).

For each portrait:
  1. MODNet separates the person from the background (podiums, banners and flags go).
  2. The crop is set from the eyes (EYES below, measured on the source): the same eye line and
     eye spacing in every crop, so every face is the same size in the same place.
  3. The person goes on one shared backdrop: a soft navy studio gradient.
  4. Exposure is matched on the face (mean brightness of the skin around the eyes).
  5. The picture is toned in the house palette: its brightness is mapped onto a ramp of the
     brand's colours, so no camera colour is left. Two ramps:
       LIT  navy -> brass -> sand -> cream: the candidate being discussed
       DIM  navy -> slate -> cream: anyone else
Writes assets/footage/head-<name>.jpg (LIT, 900 x 900, round crops) and head-<name>-grey.jpg
(DIM). For the three on the hook's group portrait (CUTS) it also writes cut-outs with a
transparent background, head and shoulders: head-<name>-cut.png (LIT) and head-<name>-cut-dim.png
(DIM), 900 x 1000, the same eye line and eye spacing for all three, faded out where the source
picture ends.
The files are git-ignored (licensed photos, public repository).
"""

import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw, ImageFilter

src_dir, model_path = Path(sys.argv[1]), sys.argv[2]
sheet_out = sys.argv[sys.argv.index("--sheet") + 1] if "--sheet" in sys.argv else None
OUT = Path(__file__).resolve().parent.parent / "assets" / "footage"
OUT.mkdir(parents=True, exist_ok=True)

N = 900  # output size, px
EYE_Y = 0.43  # eye line, from the top of the crop
EYE_D = 0.24  # distance between the pupils, as a share of the crop width
# Pupils (left, right) in source pixels, measured on the portraits.
EYES = {
    "lepen": ((566, 546), (791, 516)),
    "melenchon": ((309, 403), (470, 397)),
    "lisnard": ((604, 839), (954, 806)),
    "philippe": ((218, 373), (379, 376)),
    "attal": ((301, 317), (432, 321)),
    "retailleau": ((541, 581), (804, 578)),
}
SKIN_L = 0.56  # target mean brightness of the face (0-1)
# the tone ramps: (brightness, colour), brand colours only (STYLE-GUIDE.md: navy #13213A, brass
# #B8873B, pale sand #E8DAC0, cream #F4F1EA; the darkest stop is the navy, deepened)
LIT = [(0.0, "#0b1526"), (0.25, "#1d2c48"), (0.6, "#B8873B"), (0.85, "#E8DAC0"), (1.0, "#F4F1EA")]
DIM = [(0.0, "#0b1526"), (0.25, "#13213A"), (0.65, "#8d93a0"), (1.0, "#F4F1EA")]
# the cut-outs for the hook: canvas, eye line and eye spacing
CUTS = ["lepen", "lisnard", "melenchon"]
CW, CH, C_EYE_Y, C_EYE_D = 900, 1000, 0.36, 0.17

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


def backdrop(n):
    """A soft studio gradient in the palette's navy: lighter behind the head."""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n
    r = np.sqrt((xx - 0.5) ** 2 + ((yy - 0.38) * 0.9) ** 2)
    t = np.clip(r / 0.72, 0, 1) ** 1.3
    c0, c1 = np.array([52, 72, 108], np.float32), np.array([24, 38, 64], np.float32)
    return (c0 * (1 - t[..., None]) + c1 * t[..., None]) / 255.0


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
    # clean edges: pull the matte in a touch, and replace the colour in the soft fringe with the
    # person's own nearby colour, so no light halo from a white or flag background remains
    al = np.clip((al - 0.12) / 0.83, 0, 1)
    am = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.4))
    al = (np.asarray(am, np.float32) / 255.0)[..., None]
    solid = (al > 0.97).astype(np.float32)
    fg = blur(rgb * solid, 9) / (blur(solid, 9) + 1e-4)
    wt = np.clip((0.97 - al) / 0.5, 0, 1) * (blur(solid, 9) > 0.02)
    rgb = rgb * (1 - wt) + fg * wt
    return rgb, al


BG = backdrop(N)
tiles = []
ONLY = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else list(EYES)
for name, ((lx, ly), (rx, ry)) in ((k, v) for k, v in EYES.items() if k in ONLY):
    im = Image.open(src_dir / f"{name}.jpg").convert("RGB")
    a = matte(im)
    d = np.hypot(rx - lx, ry - ly)
    size = d / EYE_D  # crop side in source pixels
    cx, cy = (lx + rx) / 2, (ly + ry) / 2
    ang = np.degrees(np.arctan2(ry - ly, rx - lx))
    # level the eyes, then crop around them (the source is padded: the backdrop fills any gap)
    box = (cx - size / 2, cy - EYE_Y * size, cx + size / 2, cy + (1 - EYE_Y) * size)
    rgba = Image.fromarray(np.dstack([np.asarray(im), (a * 255).astype(np.uint8)]), "RGBA")
    rgba = rgba.rotate(ang, resample=Image.BICUBIC, center=(cx, cy))
    rgb, al = person(rgba, box, N, N)
    # light: match the face's brightness (a box around the eyes and cheeks) with a gamma
    fy0, fy1, fx0, fx1 = int(EYE_Y * N - 0.04 * N), int(EYE_Y * N + 0.16 * N), int(0.38 * N), int(0.62 * N)
    face = lum(rgb[fy0:fy1, fx0:fx1])
    g = np.log(SKIN_L) / np.log(np.clip(np.median(face), 0.05, 0.95))
    rgb = np.clip(rgb, 0, 1) ** g
    out = rgb * al + BG * (1 - al)
    colour = Image.fromarray((np.clip(tone(out, LIT), 0, 1) * 255).astype(np.uint8))
    colour.save(OUT / f"head-{name}.jpg", quality=90)
    Image.fromarray((np.clip(tone(out, DIM), 0, 1) * 255).astype(np.uint8)).save(OUT / f"head-{name}-grey.jpg", quality=90)
    if name in CUTS:
        # head and shoulders, transparent around the person. Wherever the source picture ends
        # (its bottom, or its sides, where the shoulders run out of frame) the person fades out
        # over ~120 px instead of stopping on a hard, tilted edge; so does the canvas's bottom.
        cs = d / (C_EYE_D * CW)  # source px per canvas px
        cbox = (cx - CW * cs / 2, cy - C_EYE_Y * CH * cs, cx + CW * cs / 2, cy + (1 - C_EYE_Y) * CH * cs)
        crgb, cal = person(rgba, cbox, CW, CH)
        crgb = np.clip(crgb, 0, 1) ** g
        cover = Image.new("L", im.size, 255).rotate(ang, resample=Image.BILINEAR, center=(cx, cy))
        cover = np.asarray(cover.transform((CW, CH), Image.EXTENT, cbox, resample=Image.BILINEAR), np.float32) / 255.0
        cover[-2:, :] = 0
        soft = np.clip((blur(cover, 60) - 0.5) / 0.5, 0, 1)
        cal = cal * soft[..., None]
        for ramp, suffix in ((LIT, "cut"), (DIM, "cut-dim")):
            px = np.dstack([np.clip(tone(crgb, ramp), 0, 1), cal])
            Image.fromarray((px * 255).astype(np.uint8), "RGBA").save(OUT / f"head-{name}-{suffix}.png", optimize=True)
    print(f"{name:11} crop {size:6.0f} px of {im.size[0]}x{im.size[1]}, tilt {ang:+.1f} deg, gamma {g:.2f}")
    tiles.append(colour)

if sheet_out:
    k = 300
    sheet = Image.new("RGB", (k * len(tiles), k), (19, 33, 58))
    for i, t in enumerate(tiles):
        t = t.resize((k, k))
        m = Image.new("L", (k, k), 0)
        ImageDraw.Draw(m).ellipse((4, 4, k - 4, k - 4), fill=255)
        sheet.paste(t, (i * k, 0), m)
        dr = ImageDraw.Draw(sheet)
        dr.line([(i * k, EYE_Y * k), (i * k + k, EYE_Y * k)], fill=(217, 169, 85), width=1)
    sheet.save(sheet_out)
