"""Draw the reel's three footage placeholders, clearly marked, until the licensed stock arrives.

    python3 -I tools/make-placeholders.py        (from this reel's folder; needs Pillow)

Each says what the shot should be, so the frame reads as a slot, not as footage. Replace the
files in assets/footage/ with the licensed shots under the same names (or change the names in
tools/build-reel.mjs), then rebuild.
"""
import os

from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "footage")
SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
SERIF_B = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SHOTS = [
    # file, size, beat, what to shoot, what to avoid
    ("hook-canal-aerial.jpg", (1080, 1920), "Hook", "aerial: a container ship entering the canal", "no naval escorts, no warships"),
    ("what-terminal.jpg", (540, 1240), "What could happen", "a European container terminal", "Rotterdam, Antwerp or Hamburg"),
    ("egypt-canal-sunset.jpg", (1080, 1920), "For Egypt", "the canal at sunset", "no officials, no flags"),
]


def font(path, px):
    return ImageFont.truetype(path, px)


def centred(d, y, text, f, fill):
    w = d.textlength(text, font=f)
    d.text(((d.im.size[0] - w) / 2, y), text, font=f, fill=fill)


os.makedirs(OUT, exist_ok=True)
for name, (w, h), beat, what, avoid in SHOTS:
    im = Image.new("RGB", (w, h))
    px = im.load()
    cx, cy = w / 2, h * 0.36
    for y in range(h):
        for x in range(w):
            r = min(1.0, (((x - cx) / w) ** 2 + ((y - cy) / h) ** 2) ** 0.5 * 1.6)
            px[x, y] = (round(58 - 40 * r), round(98 - 70 * r), round(100 - 64 * r))
    d = ImageDraw.Draw(im)
    bw = min(480, w - 80)
    box = ((w - bw) / 2, h * 0.36 - 280, (w + bw) / 2, h * 0.36 + 280)
    d.rectangle(box, outline=(150, 170, 172), width=3)
    head = 46 if w >= 1000 else 36
    y = box[1] + 200
    centred(d, y, "YOUR FOOTAGE HERE", font(SERIF_B, head), (226, 232, 230))
    lines = [f"{beat} ·", what] if w < 1000 else [f"{beat} · {what}"]
    y += head + 30
    for line in lines:
        centred(d, y, line, font(SERIF, 30 if w < 1000 else 34), (214, 222, 220))
        y += 44
    centred(d, y + 4, avoid, font(SERIF, 26 if w < 1000 else 30), (170, 186, 186))
    im.save(os.path.join(OUT, name), quality=90)
    print(name, w, h)
