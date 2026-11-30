"""Clean the voiceover and cut it into the reel's eight lines.

    python3 -I tools/process-vo.py <recording> <whisper-words.json> <out-dir>

<whisper-words.json> comes from faster-whisper (medium.en, word_timestamps=True):
{"words": [{"text", "start", "end", "p"}, ...]}.

What it does, in order:
  1. Cleans the whole take with ffmpeg: high-pass at 80 Hz, FFT denoise, a small cut at
     250 Hz and lift at 4 kHz (clarity on phone speakers), gentle compression.
  2. Splits the take into the script's lines at the anchor words below.
  3. Inside each line, shortens silent stretches longer than 0.28 s to a natural pause
     (0.20 s, or 0.40 s after a question), with short crossfades so no cut clicks.
  4. Sets one gain for all lines so the mono voice sits at -17 LUFS (-14 LUFS once the reel
     plays it on both stereo channels, Instagram's reference), with a -1.5 dBTP limiter.
  5. Writes vo-01.wav ... vo-08.wav (48 kHz, 24-bit) and vo.json: each line's length and
     every word's time inside its clip, which tools/build-reel.mjs uses to time the picture.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000
src, words_path, out_dir = sys.argv[1], sys.argv[2], Path(sys.argv[3])
out_dir.mkdir(parents=True, exist_ok=True)

# The first word(s) of each script line, in order, as Whisper spells them.
ANCHORS = ["US", "Here's", "Since", "Egypt and Europe", "With", "Prices", "Egypt has", "What"]

CLEAN = ",".join([
    "highpass=f=80",
    "afftdn=nr=12:nf=-50:tn=1",
    "equalizer=f=250:t=q:w=1:g=-2",
    "equalizer=f=4000:t=q:w=1.2:g=2.5",
    "acompressor=threshold=-22dB:ratio=3:attack=6:release=150:makeup=3",
])


def ffmpeg_read(path, af=None):
    cmd = ["ffmpeg", "-loglevel", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).copy()


def ffmpeg_write(path, x, af=None):
    cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    if af:
        cmd += ["-af", af]
    cmd += ["-ar", str(SR), "-c:a", "pcm_s24le", str(path)]
    subprocess.run(cmd, input=x.astype(np.float32).tobytes(), check=True)


def lufs(x):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"],
        input=x.astype(np.float32).tobytes(), capture_output=True,
    ).stderr.decode()
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
    tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    return i, tp


clean = ffmpeg_read(src, CLEAN)
words = json.load(open(words_path))["words"]
for w in words:
    w["text"] = w["text"].strip()

# 10 ms RMS envelope in dBFS, for finding speech edges and silent stretches.
HOP = SR // 100
env = np.array([20 * np.log10(np.sqrt(np.mean(clean[i:i + HOP] ** 2)) + 1e-9) for i in range(0, len(clean), HOP)])
# Speech sits above -30 dBFS here; the cleaned room noise between words sits around -45 to -60.
SIL_DB = -40.0
# A 5-frame (50 ms) median of the envelope, so short room-noise blips don't split a pause.
_pad = np.pad(env, 2, mode="edge")
env_s = np.median(np.stack([_pad[i:i + len(env)] for i in range(5)]), axis=0)


def voiced(t):
    i = int(t * 100)
    return 0 <= i < len(env) and env[i] > SIL_DB


# 1 · line windows from the anchors
starts = []
i = 0
for a in ANCHORS:
    parts = a.split()
    while i < len(words):
        if [w["text"].strip(".,?!:").lower() for w in words[i:i + len(parts)]] == [p.lower() for p in parts]:
            starts.append(i)
            break
        i += 1
    else:
        sys.exit(f"anchor not found: {a!r}")
    i += 1
lines = []
for n, s in enumerate(starts):
    e = (starts[n + 1] if n + 1 < len(starts) else len(words)) - 1
    t0, t1 = words[s]["start"], words[e]["end"]
    # widen to the real speech edges (Whisper's word edges can be ~0.1 s off)
    while t0 > 0.01 and voiced(t0 - 0.01):
        t0 -= 0.01
    while voiced(t1 + 0.01):
        t1 += 0.01
    lines.append({"n": n + 1, "w": words[s:e + 1], "t0": max(0.0, t0 - 0.06), "t1": min(len(clean) / SR, t1 + 0.15)})

# 2 · inside each line, shorten long silences
XF = int(0.008 * SR)
out = []
for L in lines:
    a, b = int(L["t0"] * 100), int(L["t1"] * 100)
    runs, k = [], a
    while k < b:
        if env_s[k] <= SIL_DB:
            j = k
            while j < b and env_s[j] <= SIL_DB:
                j += 1
            if (j - k) / 100 > 0.28 and k > a + 5 and j < b - 5:
                runs.append((k / 100, j / 100))
            k = j
        else:
            k += 1
    keep, cur = [], L["t0"]
    for r0, r1 in runs:
        before = next((w for w in reversed(L["w"]) if w["end"] <= r0 + 0.12), None)
        pause = 0.40 if before and before["text"].endswith("?") else 0.20
        cut0 = r0 + pause / 2
        cut1 = r1 - pause / 2
        keep.append((cur, cut0))
        cur = cut1
    keep.append((cur, L["t1"]))

    pieces = []
    for s0, s1 in keep:
        seg = clean[int(s0 * SR):int(s1 * SR)].copy()
        seg[:XF] *= np.linspace(0, 1, XF)
        seg[-XF:] *= np.linspace(1, 0, XF)
        pieces.append(seg)
    y = np.concatenate(pieces)
    fo = int(0.04 * SR)
    y[-fo:] *= np.linspace(1, 0, fo)

    def remap(t):
        acc = 0.0
        for s0, s1 in keep:
            if t < s0:
                return acc
            if t <= s1:
                return acc + (t - s0)
            acc += s1 - s0
        return acc

    L["audio"] = y
    L["keep"] = keep
    L["words_out"] = [{"text": w["text"], "start": round(remap(w["start"]), 3), "end": round(remap(w["end"]), 3)} for w in L["w"]]
    L["removed"] = round((L["t1"] - L["t0"]) - len(y) / SR, 2)
    out.append(L)

# 3 · one gain for every line: mono -17 LUFS (= -14 LUFS as dual-mono stereo), peaks at -1.5 dBTP
TARGET = -17.0
gap = np.zeros(int(0.3 * SR), dtype=np.float32)
joined = np.concatenate([np.concatenate([L["audio"], gap]) for L in out])
I0, _ = lufs(joined)
gain = 10 ** ((TARGET - I0) / 20)
LIMIT = "alimiter=limit=0.84:attack=3:release=50:level=disabled"
manifest = {"lufs_before": I0, "gain_db": round(TARGET - I0, 2), "lines": []}
for L in out:
    p = out_dir / f"vo-{L['n']:02d}.wav"
    ffmpeg_write(p, L["audio"] * gain, LIMIT)
    manifest["lines"].append({
        "n": L["n"],
        "file": f"assets/audio/{p.name}",
        "dur": round(len(L["audio"]) / SR, 3),
        "source": [round(L["t0"], 2), round(L["t1"], 2)],
        "removed_silence_s": L["removed"],
        "text": " ".join(w["text"] for w in L["words_out"]),
        "words": L["words_out"],
    })
json.dump(manifest, open(out_dir / "vo.json", "w"), indent=1)

check = np.concatenate([np.concatenate([ffmpeg_read(out_dir / f"vo-{L['n']:02d}.wav"), gap]) for L in out])
I1, TP1 = lufs(check)
print(f"voice before {I0:.1f} LUFS -> after {I1:.1f} LUFS, true peak {TP1:.1f} dBTP")
for m in manifest["lines"]:
    print(f"  line {m['n']}: {m['dur']:.2f}s (cut {m['removed_silence_s']:.2f}s of silence)  {m['text']}")
