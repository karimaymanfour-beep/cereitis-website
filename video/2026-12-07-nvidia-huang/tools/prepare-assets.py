"""The reel's two outside assets: Jensen Huang's photo (hook only) and the Nvidia wordmark.

    python3 -I tools/prepare-assets.py <huang.jpg> <modnet.onnx> <nvidia-logo-white.svg>

<huang.jpg> is "Jensen Huang Stanford 2026-04-30 010 (cropped).jpg" from Wikimedia Commons
(Anders Eidesvik, CC BY-SA 4.0), the original file. <modnet.onnx> is MODNet, the
portrait-matting model (Apache-2.0), from huggingface.co/Xenova/modnet (onnx/model.onnx).
<nvidia-logo-white.svg> is "NVIDIA logo white.svg" from Wikimedia Commons (Nvidia, Apache 2.0,
trademarked).

Writes, all git-ignored (licensed photo and trademark, public repository):
  assets/footage/huang-cut.png      head and shoulders, cut out (MODNet), toned in the house
                                    palette's neutral ramp (navy -> slate -> cream), so the
                                    reel's one accent colour, gold, stays for the price line
  assets/logos/nvidia-wordmark.svg  the letters of the logo only (no eye, no (R)), in cream
"""

import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

src, model_path, logo_svg = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
ROOT = Path(__file__).resolve().parent.parent
(ROOT / "assets" / "footage").mkdir(parents=True, exist_ok=True)
(ROOT / "assets" / "logos").mkdir(parents=True, exist_ok=True)

# The neutral ramp from the France reel's headshots (STYLE-GUIDE.md colours, darkest stop deepened).
DIM = [(0.0, "#0b1526"), (0.25, "#13213A"), (0.65, "#8d93a0"), (1.0, "#F4F1EA")]
SKIN_L = 0.58  # target median brightness of the face (0-1)
FACE = (600, 760, 1080, 1260)  # face box in source px (x0, y0, x1, y1), measured on the photo
OUT_W = 1000  # output width; the photo is used at about 600 px wide


def matte(im, sess):
    """MODNet alpha matte at the image's own size."""
    w, h = im.size
    k = 512 / max(w, h)
    rw, rh = max(32, int(round(w * k / 32)) * 32), max(32, int(round(h * k / 32)) * 32)
    x = np.asarray(im.resize((rw, rh), Image.BILINEAR), dtype=np.float32) / 255.0
    x = ((x - 0.5) / 0.5).transpose(2, 0, 1)[None]
    a = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]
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


# ── the photo ──
im = Image.open(src).convert("RGB")
sess = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
a = matte(im, sess)
out_h = round(im.height * OUT_W / im.width)
rgb = np.asarray(im.resize((OUT_W, out_h), Image.LANCZOS), np.float32) / 255.0
al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((OUT_W, out_h), Image.BILINEAR), np.float32) / 255.0
# clean the matte's edge: pull it in a touch, and replace the colour in the soft fringe with the
# person's own nearby colour, so no halo from the lecture hall's light walls remains
al = np.clip((al - 0.12) / 0.83, 0, 1)
am = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
al = np.asarray(am, np.float32) / 255.0
solid = (al > 0.97).astype(np.float32)[..., None]
fg = blur(rgb * solid, 7) / (blur(solid, 7) + 1e-4)
wt = (np.clip((0.97 - al) / 0.5, 0, 1) * (blur(solid, 7)[..., 0] > 0.02))[..., None]
rgb = rgb * (1 - wt) + fg * wt
# light: match the face's brightness with a gamma
k = OUT_W / im.width
fx0, fy0, fx1, fy1 = (int(v * k) for v in FACE)
g = np.log(SKIN_L) / np.log(np.clip(np.median(lum(rgb[fy0:fy1, fx0:fx1])), 0.05, 0.95))
rgb = np.clip(rgb, 0, 1) ** g
# where the source picture ends (his shoulders run out of frame left and right, the jacket and
# its microphone clip at the bottom) the person fades out instead of stopping on a hard edge
ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
yy, xx = np.mgrid[0:out_h, 0:OUT_W].astype(np.float32)
al = al * ss((0.92 - yy / out_h) / 0.30) * ss(xx / (0.06 * OUT_W)) * ss((OUT_W - xx) / (0.16 * OUT_W))
px = np.dstack([np.clip(tone(rgb, DIM), 0, 1), al])
Image.fromarray((px * 255).astype(np.uint8), "RGBA").save(ROOT / "assets/footage/huang-cut.png", optimize=True)
print(f"huang-cut.png {OUT_W}x{out_h}, gamma {g:.2f}")

# ── the wordmark: the logo's letters only ──
svg = logo_svg.read_text()
paths = re.findall(r'<path d="([^"]+)"', svg)
letters = [d for d in paths if d.startswith("M96.374")]  # the path that draws N-V-I-D-I-A
assert len(letters) == 1, "the letters' path wasn't found: check the source file"
Path(ROOT / "assets/logos/nvidia-wordmark.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="52.2 5.2 106 20.7" width="530" height="104">'
    f'<path fill="#F4F1EA" fill-rule="evenodd" d="{letters[0]}"/></svg>\n')
print("nvidia-wordmark.svg written")
