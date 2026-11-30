"""Build the music bed: the song, ducked under the voice.

    python3 -I tools/make-music-bed.py <track> <offset_s> assets/audio/voice-timeline.json assets/audio/music-bed.wav

<offset_s> is where the reel starts in the song. 0.095 s puts the opening riff on the hook and a
beat (122 BPM, `npx hyperframes beats`) on the hard cut to "Here's why." at 2.81 s.
voice-timeline.json is written by tools/build-reel.mjs: the reel's length and when each voice
line plays.

Levels (the voice plays at -14 LUFS in the stereo mix):
  under the voice    -29 LUFS (about 15 dB below it)
  pauses over 1.4 s  -22 LUFS, rising 0.4 s after the voice and dipping 0.3 s before it
  end card           -22 LUFS, then a 1.8 s fade to silence
"""

import json
import re
import subprocess
import sys

import numpy as np

SR = 48000
track, offset, timeline_path, out = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
T = json.load(open(timeline_path))
total, voice = T["total"], T["voice"]

BASE = -16.0   # the segment is first levelled to this
DUCK = -13.0   # dB under the voice  -> about -29 LUFS
OPEN = -6.0    # dB in pauses and under the end card -> about -22 LUFS
MIN_GAP = 1.4  # pauses shorter than this stay ducked
FADE_OUT = 1.8


def lufs(y):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"],
        input=y.astype(np.float32).tobytes(), capture_output=True,
    ).stderr.decode()
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])


raw = subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-ss", str(offset), "-t", str(total), "-i", track, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
    capture_output=True, check=True,
).stdout
x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
n = len(x)
I0, _ = lufs(x)
x *= 10 ** ((BASE - I0) / 20)

# Ducked regions: each voice line, padded, merged across short pauses.
regions = []
for s, e in sorted(voice):
    s, e = s - 0.3, e + 0.25
    if regions and s - regions[-1][1] < MIN_GAP:
        regions[-1][1] = max(regions[-1][1], e)
    else:
        regions.append([s, e])
g_db = np.full(n, OPEN, dtype=np.float64)
for s, e in regions:
    g_db[max(0, int(s * SR)):min(n, int(e * SR))] = DUCK
# Smooth the steps into 0.4 s ramps (a moving average of the dB curve).
k = int(0.4 * SR)
c = np.cumsum(np.concatenate([np.full(k // 2, g_db[0]), g_db, np.full(k - k // 2, g_db[-1])]))
g_db = (c[k:] - c[:-k])[:n] / k
gain = 10 ** (g_db / 20)
fi = int(0.05 * SR)
gain[:fi] *= np.linspace(0, 1, fi)
fo = int(FADE_OUT * SR)
gain[-fo:] *= np.linspace(1, 0, fo) ** 1.5
y = x * gain[:, None]

subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
     "-af", "alimiter=limit=0.84:attack=3:release=50:level=disabled", "-c:a", "pcm_s24le", out],
    input=y.astype(np.float32).tobytes(), check=True,
)
print(f"song segment {offset:.3f}-{offset + total:.3f} s at {I0:.1f} LUFS -> bed {total:.2f} s, "
      f"ducked under {len(regions)} voice stretches: " + ", ".join(f"{s:.1f}-{e:.1f}" for s, e in regions))
