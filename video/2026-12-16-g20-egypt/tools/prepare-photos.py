"""The reel's photos, once they arrive: sized to their slots and toned in the house palette.

    python3 -I tools/prepare-photos.py <folder> [slot ...]

<folder> holds the photos under these names (.jpg, .jpeg, .png or .webp); any that are missing
are skipped, and the build draws that beat without it. The brief allows only the Egyptian
presidency, the White House, the G20 pool and licensed agencies (AP, Reuters, AFP, Getty).

  leaders-table     pool photo of the leaders' table (beat 2, across the top)
  sisi-table        presidency photo of President al-Sisi at the table, "Egypt" name plate (beat 4)
  benban            Benban solar park, Aswan (beat 6)
  gerd              the Grand Ethiopian Renaissance Dam from the air (beat 8)
  talks-france, talks-india, talks-japan, talks-turkiye, talks-uk
                    the five official handshake photos (beat 9, tiles)
  mar-a-lago-reception
                    the official presidency or White House photo of the reception (beat 9; the
                    brief allows no other source for this one)

Writes, git-ignored, to assets/footage/<name>.jpg. Add each photo's credit to PHOTO in
tools/build-reel.mjs ("corner"), then rebuild.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

src = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "footage"
OUT.mkdir(parents=True, exist_ok=True)

# The house's cool ramp (deep navy -> navy -> slate -> cream), with a little of each photo's own
# colour kept (KEEP), so they read as photographs, not as prints.
COOL = [(0.0, "#0a1424"), (0.3, "#1b2e50"), (0.68, "#8f99ab"), (1.0, "#F4F1EA")]
KEEP = 0.12


def lum(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def tone(rgb, ramp=COOL, keep=KEEP):
    L = np.clip(lum(rgb), 0, 1)
    lo, hi = np.percentile(L, 1), np.percentile(L, 99)
    L = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
    xs = [x for x, _ in ramp]
    cs = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in ramp], np.float32)
    t = np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1)
    return np.clip(t * (1 - keep) + rgb * keep, 0, 1)


# slot: output width (the bands run 1600 px wide for the slow push; the tiles are 282 px, so 640)
SLOTS = {
    "leaders-table": 1600, "sisi-table": 1600, "benban": 1600, "gerd": 1600,
    "talks-france": 640, "talks-india": 640, "talks-japan": 640, "talks-turkiye": 640, "talks-uk": 640,
    "mar-a-lago-reception": 1600,
}

only = set(sys.argv[2:])
for name, width in SLOTS.items():
    if only and name not in only:
        continue
    p = next((src / f"{name}{ext}" for ext in (".jpg", ".jpeg", ".png", ".webp") if (src / f"{name}{ext}").exists()), None)
    if p is None:
        print(f"{name}: not found, skipped")
        continue
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    px = Image.fromarray((tone(np.asarray(im, np.float32) / 255.0) * 255).astype(np.uint8))
    px = px.filter(ImageFilter.UnsharpMask(radius=2, percent=40, threshold=2))
    px.save(OUT / f"{name}.jpg", quality=90)
    print(f"{name}: {px.width}x{px.height}")
