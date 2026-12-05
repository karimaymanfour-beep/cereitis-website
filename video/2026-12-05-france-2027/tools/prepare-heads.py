"""Make the candidates' headshots alike: one crop, one scale, one backdrop, one light.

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
  4. Exposure is matched on the face (mean brightness of the skin around the eyes), and colour is
     calmed a little, so the six read as one set.
Writes assets/footage/head-<name>.jpg (colour, 900 x 900) and head-<name>-grey.jpg (neutral grey,
for a candidate who isn't the one being discussed), plus head-silhouette.jpg: Lisnard's own
outline, filled flat grey, which the reveal turns into his photo in exactly the same crop.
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
SAT = 0.88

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
    crop = rgba.transform((N, N), Image.EXTENT, box, resample=Image.BICUBIC)
    c = np.asarray(crop, dtype=np.float32) / 255.0
    rgb, al = c[..., :3], c[..., 3:4]
    # clean edges: pull the matte in a touch, and replace the colour in the soft fringe with the
    # person's own nearby colour, so no light halo from a white or flag background remains
    al = np.clip((al - 0.12) / 0.83, 0, 1)
    am = Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.4))
    al = (np.asarray(am, np.float32) / 255.0)[..., None]
    solid = (al > 0.97).astype(np.float32)
    fg = blur(rgb * solid, 9) / (blur(solid, 9) + 1e-4)
    w = np.clip((0.97 - al) / 0.5, 0, 1) * (blur(solid, 9) > 0.02)
    rgb = rgb * (1 - w) + fg * w
    # and calm the colour of a thin band along the outline (a flag's red, a sky's white-blue)
    band = np.clip((0.985 - blur((al > 0.5).astype(np.float32), 7)) / 0.3, 0, 1) * (al > 0.02)
    Lb = lum(rgb)[..., None]
    rgb = rgb * (1 - band * 0.7) + (Lb * 0.92) * (band * 0.7)
    # light: match the face's brightness (a box around the eyes and cheeks) with a gamma
    fy0, fy1, fx0, fx1 = int(EYE_Y * N - 0.04 * N), int(EYE_Y * N + 0.16 * N), int(0.38 * N), int(0.62 * N)
    face = lum(rgb[fy0:fy1, fx0:fx1])
    g = np.log(SKIN_L) / np.log(np.clip(np.median(face), 0.05, 0.95))
    rgb = np.clip(rgb, 0, 1) ** g
    # calm the colour a little, the same for everyone
    L = lum(rgb)[..., None]
    rgb = L + (rgb - L) * SAT
    out = rgb * al + BG * (1 - al)
    colour = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    colour.save(OUT / f"head-{name}.jpg", quality=90)
    # the grey version: neutral, a touch darker, same backdrop desaturated
    gl = lum(out)[..., None] * 0.86
    Image.fromarray((np.clip(np.repeat(gl, 3, axis=2), 0, 1) * 255).astype(np.uint8)).save(OUT / f"head-{name}-grey.jpg", quality=90)
    if name == "lisnard":
        # the mystery man: his own outline, flat grey on the same backdrop (the brief's grey silhouette)
        sil = np.array([138, 143, 152], np.float32) / 255.0
        al_s = np.asarray(Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255.0
        s = sil * al_s + BG * (1 - al_s)
        Image.fromarray((np.clip(s, 0, 1) * 255).astype(np.uint8)).save(OUT / "head-silhouette.jpg", quality=92)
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
