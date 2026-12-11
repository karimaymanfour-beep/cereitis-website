"""Test cut 2's photos: cropped to their slots and toned in the house palette.

    python3 -I tools/prepare-photos.py <folder>

<folder> holds the Wikimedia Commons downloads under these names; any that are missing are
skipped (the build leaves that photo out):
  lattice.jpg     "Lattice at Advanced Battle Management System Onramp 2 (cropped).jpg",
                  Daniel Hernandez, US Air Force, public domain
  fury-cca.jpg    "YFQ-44A - Collaborative Combat Aircraft (CCA) program (cropped).jpg",
                  Secretary of the Air Force Public Affairs (US Air Force), public domain
  sentry-cc0.jpg  "Anduril Sentry Tower - BFSP 1.jpg", Toyonbro, CC0
  ghostx-flight.jpg  "Anduril Ghost-X UAS in flight near Mihail Kogălniceanu Air Base,
                  Romania.jpg", US Army, public domain
  roadrunner.jpg  "Anduril Roadrunner at IDEX 2025.jpg", Mztourist, CC BY 4.0
  pentagon.jpg    "The Pentagon January 2008.jpg", David B. Gleason, CC BY-SA 2.0
  hob-colina.jpg  "Colina de Hobbiton.jpg", tara hunt, CC BY-SA 2.0: Hobbiton, the films' set at
                  Matamata, New Zealand (no people in it), for the names beat
  oculus.png      "Oculus-Rift-CV1-Headset-Front with transparent background.png", Evan-Amos,
                  public domain (the 1280 px thumbnail: Commons rate-limits the original)
  meta-logo.png   "Meta Platforms Inc. logo.svg" (Commons' 1280 px PNG rendering), Meta Platforms,
                  public domain (text logo; trademark)
  oculus-logo.png "Logo Oculus horizontal.svg" (Commons' 1280 px PNG rendering), Oculus VR /
                  Facebook Technologies, public domain (text logo; trademark)

Each crop leaves out faces, names and screens' personal details (the Lattice photo's crop drops
the operators in front of the screen, the webcam tile and the signed-in e-mail address; the
Roadrunner's drops the visitors at the trade show).

Writes, git-ignored, to assets/footage/: lattice.jpg, fury.jpg, sentry.jpg, ghostx.jpg,
roadrunner.jpg, pentagon.jpg, tolkien.jpg, and oculus.png (the headset, cut out, in navy and slate
with gold in its highlights); and to assets/logos/: meta.png and oculus.png, in cream, one colour,
like the other logos.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

src = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "footage"
OUT.mkdir(parents=True, exist_ok=True)

# The tech photos: the house's cool ramp (deep navy -> navy -> slate -> cream). The Tolkien
# picture: a warm one (navy -> brass -> sand -> cream). A little of each photo's own colour is
# kept (KEEP), so they read as photographs, not as prints.
COOL = [(0.0, "#0a1424"), (0.3, "#1b2e50"), (0.68, "#8f99ab"), (1.0, "#F4F1EA")]
WARM = [(0.0, "#0c1529"), (0.36, "#34301f"), (0.72, "#9a7436"), (0.93, "#d6c095"), (1.0, "#ece0c6")]
KEEP = 0.12


def lum(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def tone(rgb, ramp, keep=KEEP):
    L = np.clip(lum(rgb), 0, 1)
    # stretch the photo's own range first (1st to 99th percentile), so every photo uses the ramp
    lo, hi = np.percentile(L, 1), np.percentile(L, 99)
    L = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
    xs = [x for x, _ in ramp]
    cs = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in ramp], np.float32)
    t = np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1)
    return np.clip(t * (1 - keep) + rgb * keep, 0, 1)


# name: (source file, output, crop box as fractions of the source (x0, y0, x1, y1), output width,
#        ramp)
JOBS = {
    "lattice": ("lattice.jpg", "lattice.jpg", (62 / 1280, 62 / 721, 1222 / 1280, 555 / 721), 1600, COOL),
    "fury": ("fury-cca.jpg", "fury.jpg", (0, 0, 1, 1), 1600, COOL),
    "sentry": ("sentry-cc0.jpg", "sentry.jpg", (420 / 1280, 250 / 1920, 980 / 1280, 670 / 1920), 640, COOL),
    "ghostx": ("ghostx-flight.jpg", "ghostx.jpg", (200 / 1280, 100 / 853, 1000 / 1280, 703 / 853), 640, COOL),
    "roadrunner": ("roadrunner.jpg", "roadrunner.jpg", (300 / 1280, 130 / 1707, 870 / 1280, 560 / 1707), 640, COOL),
    "pentagon": ("pentagon.jpg", "pentagon.jpg", (100 / 1280, 60 / 732, 1180 / 1280, 712 / 732), 1600, COOL),
    "tolkien": ("hob-colina.jpg", "tolkien.jpg", (216 / 1280, 770 / 1920, 1198 / 1280, 1425 / 1920), 1080, WARM),
}
only = set(sys.argv[2:])
for key, (name, out, box, width, ramp) in JOBS.items():
    if only and key not in only:
        continue
    p = src / name
    if not p.exists():
        print(f"{key}: {name} not found, skipped")
        continue
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    W, H = im.size
    im = im.crop(tuple(round(v * s) for v, s in zip(box, (W, H, W, H))))
    if im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    rgb = np.asarray(im, np.float32) / 255.0
    px = Image.fromarray((tone(rgb, ramp) * 255).astype(np.uint8))
    px = px.filter(ImageFilter.UnsharpMask(radius=2, percent=40, threshold=2))
    px.save(OUT / out, quality=90)
    print(f"{key}: {out} {px.width}x{px.height}")

# ── the Oculus headset (the hook) ── already cut out. One colour way, no colour of its own:
# navy and slate for the body, gold only in the highlights (the strap, the edges, the hinges),
# so it reads on the navy ground and the gold ties it to the reel's numbers.
HEADSET = [(0.0, "#1a2c4e"), (0.35, "#3c5076"), (0.62, "#8f99ab"), (0.8, "#d9a955"), (1.0, "#f6e3b4")]
p = src / "oculus.png"
if only and "oculus" not in only:
    pass
elif not p.exists() or p.read_bytes()[:8] != b"\x89PNG\r\n\x1a\n":
    print("oculus: oculus.png not found (or not a PNG), skipped")
else:
    oc = Image.open(p).convert("RGBA")
    oc = oc.crop(oc.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    if oc.width > 1600:
        oc = oc.resize((1600, round(oc.height * 1600 / oc.width)), Image.LANCZOS)
    arr = np.asarray(oc, np.float32) / 255.0
    L = lum(arr[..., :3])
    body = arr[..., 3] > 0.5
    lo, hi = np.percentile(L[body], 1), np.percentile(L[body], 99.5)
    L = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1) ** 0.9
    xs = [x for x, _ in HEADSET]
    cs = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in HEADSET], np.float32)
    arr[..., :3] = np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1)
    Image.fromarray((arr * 255).astype(np.uint8), "RGBA").save(OUT / "oculus.png", optimize=True)
    print(f"oculus: oculus.png {oc.width}x{oc.height}")

# ── the Meta and Oculus logos (the founder beat, and the hook's faint mark) ── in cream, one
# colour: the logo's own shape is kept in the alpha channel, its colours are dropped.
for name, out in (("meta-logo.png", "meta.png"), ("oculus-logo.png", "oculus.png")):
    key = out[:-4] + "-logo"
    if only and key not in only:
        continue
    p = src / name
    if not p.exists() or p.read_bytes()[:8] != b"\x89PNG\r\n\x1a\n":
        print(f"{key}: {name} not found (or not a PNG), skipped")
        continue
    lg = Image.open(p).convert("RGBA")
    lg = lg.crop(lg.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    arr = np.asarray(lg, np.float32) / 255.0
    arr[..., :3] = np.array([0xF4, 0xF1, 0xEA], np.float32) / 255
    (ROOT / "assets" / "logos").mkdir(parents=True, exist_ok=True)
    Image.fromarray((arr * 255).astype(np.uint8), "RGBA").save(ROOT / "assets" / "logos" / out, optimize=True)
    print(f"{key}: {out} {lg.width}x{lg.height}")
