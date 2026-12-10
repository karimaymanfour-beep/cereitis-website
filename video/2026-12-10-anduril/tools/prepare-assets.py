"""The reel's outside pictures: Palmer Luckey's photo, the Oculus headset and the two logos.

    python3 -I tools/prepare-assets.py <luckey.jpg> <modnet.onnx> <oculus.png> <anduril.svg> <palantir.svg>

Sources (Wikimedia Commons, original files):
  <luckey.jpg>    "CES 2026 - Palmer Luckey 01 (cropped).jpg", Xuthoria, CC BY-SA 4.0
  <oculus.png>    "Oculus-Rift-CV1-Headset-Front with transparent background.png", Evan-Amos,
                  public domain (the 1280 px thumbnail: Commons rate-limits the original)
  <anduril.svg>   "Anduril Industries Logo.svg" (public domain: text logo; trademark)
  <palantir.svg>  "Palantir Technologies logo.svg" (public domain: text logo; trademark)
<modnet.onnx> is MODNet, the portrait-matting model (Apache-2.0), from huggingface.co/Xenova/modnet
(onnx/model.onnx).

Writes, all git-ignored (licensed photos and trademarks, public repository):
  assets/footage/luckey-cut.png   head and shoulders, cut out (MODNet), toned in the house
                                  palette's neutral ramp (navy -> slate -> cream) like the France
                                  and Nvidia portraits, so gold stays for the numbers
  assets/footage/oculus.png       the headset on its own (already cut out), natural colours,
                                  lifted a little so the black plastic reads on navy
  assets/logos/anduril.svg        the logos in cream, one colour
  assets/logos/palantir.svg
"""

import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter, ImageOps

luckey_src, model_path, oculus_src, anduril_svg, palantir_svg = (Path(a) for a in sys.argv[1:6])
ROOT = Path(__file__).resolve().parent.parent
(ROOT / "assets" / "footage").mkdir(parents=True, exist_ok=True)
(ROOT / "assets" / "logos").mkdir(parents=True, exist_ok=True)

DIM = [(0.0, "#0b1526"), (0.25, "#13213A"), (0.65, "#8d93a0"), (1.0, "#F4F1EA")]
SKIN_L = 0.6  # target median brightness of the face (0-1)
FACE = (528, 453, 1107, 1208)  # face box in source px (x0, y0, x1, y1), measured on the photo
OUT_W = 1000


def matte(im, sess):
    w, h = im.size
    k = 512 / max(w, h)
    rw, rh = max(32, int(round(w * k / 32)) * 32), max(32, int(round(h * k / 32)) * 32)
    x = np.asarray(im.resize((rw, rh), Image.BILINEAR), dtype=np.float32) / 255.0
    x = ((x - 0.5) / 0.5).transpose(2, 0, 1)[None]
    a = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]
    a = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    return np.asarray(a, dtype=np.float32) / 255.0


def blur(x, r):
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
    L = np.clip(lum(rgb), 0, 1)
    xs = [x for x, _ in ramp]
    cs = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in ramp], np.float32)
    return np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1)


ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))

# ── Luckey ── (the camera stored the picture on its side: EXIF orientation is applied first)
im = ImageOps.exif_transpose(Image.open(luckey_src)).convert("RGB")
sess = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
a = matte(im, sess)
out_h = round(im.height * OUT_W / im.width)
rgb = np.asarray(im.resize((OUT_W, out_h), Image.LANCZOS), np.float32) / 255.0
al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((OUT_W, out_h), Image.BILINEAR), np.float32) / 255.0
# the matte's edge, pulled in a touch; the soft fringe takes the person's own nearby colour, so
# none of the stage's pink and blue backdrop is left around the hair
al = np.clip((al - 0.12) / 0.83, 0, 1)
am = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
al = np.asarray(am, np.float32) / 255.0
solid = (al > 0.97).astype(np.float32)[..., None]
fg = blur(rgb * solid, 7) / (blur(solid, 7) + 1e-4)
wt = (np.clip((0.97 - al) / 0.5, 0, 1) * (blur(solid, 7)[..., 0] > 0.02))[..., None]
rgb = rgb * (1 - wt) + fg * wt
k = OUT_W / im.width
fx0, fy0, fx1, fy1 = (int(v * k) for v in FACE)
g = np.log(SKIN_L) / np.log(np.clip(np.median(lum(rgb[fy0:fy1, fx0:fx1])), 0.05, 0.95))
rgb = np.clip(rgb, 0, 1) ** g
# where the picture ends (the shoulders run out of frame left and right, the shirt at the
# bottom) the person fades out instead of stopping on a hard edge
yy, xx = np.mgrid[0:out_h, 0:OUT_W].astype(np.float32)
al = al * ss((0.97 - yy / out_h) / 0.34) * ss(xx / (0.12 * OUT_W)) * ss((OUT_W - xx) / (0.05 * OUT_W))
px = np.dstack([np.clip(tone(rgb, DIM), 0, 1), al])
Image.fromarray((px * 255).astype(np.uint8), "RGBA").save(ROOT / "assets/footage/luckey-cut.png", optimize=True)
print(f"luckey-cut.png {OUT_W}x{out_h}, gamma {g:.2f}")

# ── the logos, in cream ──
for src, name in ((anduril_svg, "anduril"), (palantir_svg, "palantir")):
    svg = src.read_text()
    assert "<script" not in svg.lower(), f"{src}: unexpected script"
    svg = re.sub(r"<\?xml[^>]*\?>\s*", "", svg)
    svg = re.sub(r"\sfill=\"[^\"]*\"", "", svg)
    svg = svg.replace("<path ", '<path fill="#F4F1EA" ')
    (ROOT / "assets/logos" / f"{name}.svg").write_text(svg)
    print(f"{name}.svg written ({svg.count('<path')} paths)")

# ── the Oculus headset ── (already cut out; natural colours, a gentle lift of the shadows)
oc = Image.open(oculus_src).convert("RGBA") if oculus_src.read_bytes()[:8] == b"\x89PNG\r\n\x1a\n" else None
if oc is None:
    sys.exit(f"{oculus_src} is not a PNG (download it again): the headset was skipped")
bb = oc.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
oc = oc.crop(bb)
if oc.width > 1600:
    oc = oc.resize((1600, round(oc.height * 1600 / oc.width)), Image.LANCZOS)
arr = np.asarray(oc, np.float32) / 255.0
c = arr[..., :3]
c = 1 - (1 - c) ** 1.35  # lift: the shadows open, the highlights barely move
arr[..., :3] = np.clip(c, 0, 1)
Image.fromarray((arr * 255).astype(np.uint8), "RGBA").save(ROOT / "assets/footage/oculus.png", optimize=True)
print(f"oculus.png {oc.width}x{oc.height}")

