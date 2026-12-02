"""Turn the three official logos into one-colour cream marks for the navy frame.

    python3 -I tools/make-logos.py        (from this reel's folder; needs Pillow)

Reads assets/logos/{rheinmetall,lockheed-martin,booz-allen}.png and writes *-mono.png beside
them: cream (#F4F1EA) on transparent, cropped to the mark. The shapes are the companies' own;
only the colour changes, so each still reads as its logo.

- Rheinmetall: the light-blue part is full cream, the dark-blue part 72% (one colour, two
  tones, as the logo has), and the thin navy divider between them stays a gap.
- Lockheed Martin: the white star only, without the blue disc.
- Booz Allen: the black wordmark, recoloured.
"""
import os

from PIL import Image

LOGOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "logos")
CREAM = (244, 241, 234)


def save(name, alpha):
    """alpha: an L image; writes a cream mark cropped to it."""
    box = alpha.getbbox()
    out = Image.new("RGBA", alpha.size, CREAM + (0,))
    out.putalpha(alpha)
    out = out.crop(box)
    out.save(os.path.join(LOGOS, f"{name}-mono.png"))
    print(f"{name}-mono.png {out.size[0]}x{out.size[1]}")


def rheinmetall():
    im = Image.open(os.path.join(LOGOS, "rheinmetall.png")).convert("RGB")
    a = Image.new("L", im.size)
    px, ap = im.load(), a.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b = px[x, y]
            cover = 1 - r / 255  # the logo's blues have no red; white has all of it
            if cover <= 0.02:
                continue
            bu = (b - 255 * (1 - cover)) / cover  # blue channel of the unmixed colour
            # 36 = divider (gap), 110 = dark blue (72%), 193 = light blue (100%)
            tone = 0 if bu <= 36 else 0.72 * (bu - 36) / 74 if bu <= 110 else min(1, 0.72 + 0.28 * (bu - 110) / 83)
            ap[x, y] = round(255 * cover * tone)
    save("rheinmetall", a)


def lockheed():
    im = Image.open(os.path.join(LOGOS, "lockheed-martin.png")).convert("RGBA")
    r, _, _, alpha = im.split()
    # The star is white on a disc whose red channel is 0: red measures the star's coverage.
    a = Image.eval(r, lambda v: v).point(lambda v: v)
    a = Image.composite(a, Image.new("L", im.size, 0), alpha)
    save("lockheed-martin", a)


def booz():
    im = Image.open(os.path.join(LOGOS, "booz-allen.png")).convert("RGBA")
    save("booz-allen", im.split()[3])


if __name__ == "__main__":
    rheinmetall()
    lockheed()
    booz()
