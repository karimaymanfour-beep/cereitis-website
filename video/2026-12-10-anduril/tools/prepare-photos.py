"""Test cut 2's photos: cropped to their slots and toned in the house palette.

    python3 -I tools/prepare-photos.py <folder>

<folder> holds the Wikimedia Commons downloads under these names; any that are missing are
skipped (the build leaves that photo out):
  lattice.jpg     "Lattice at Advanced Battle Management System Onramp 2 (cropped).jpg",
                  Daniel Hernandez, US Air Force, public domain
  fury-cca.jpg    "YFQ-44A - Collaborative Combat Aircraft (CCA) program (cropped).jpg",
                  US Air Force, public domain
  sentry-cc0.jpg  "Anduril Sentry Tower - BFSP 1.jpg", Toyonbro, CC0
  ghostx-flight.jpg  "Anduril Ghost-X UAS in flight near Mihail Kogălniceanu Air Base,
                  Romania.jpg", US Army, public domain
  roadrunner.jpg  "Anduril Roadrunner at IDEX 2025.jpg", Mztourist, CC BY 4.0
  fury-aim.jpg    "A YFQ-44A fires an AIM-120 over the Mojave Desert 260710-F-UU560-1115.jpg",
                  US Air Force, public domain
  pentagon.jpg    "The Pentagon January 2008.jpg", US Department of Defense, public domain
  hob-colina.jpg  "Colina de Hobbiton.jpg", tara hunt, CC BY-SA 2.0: Hobbiton, the films' set at
                  Matamata, New Zealand (no people in it), for the names beat

Each crop leaves out faces, names and screens' personal details (the Lattice photo's crop drops
the operators in front of the screen, the webcam tile and the signed-in e-mail address).

Writes, git-ignored, to assets/footage/: lattice.jpg, fury.jpg, sentry.jpg, ghostx.jpg,
roadrunner.jpg, fury-aim.jpg, pentagon.jpg, tolkien.jpg.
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
    "roadrunner": ("roadrunner.jpg", "roadrunner.jpg", (0, 0, 1, 1), 640, COOL),
    "furyaim": ("fury-aim.jpg", "fury-aim.jpg", (0, 0, 1, 1), 1600, COOL),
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
