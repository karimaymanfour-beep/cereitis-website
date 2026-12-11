"""Fit the ElevenLabs voiceover (Travis, eleven v4) to the reel and cut it into the script's lines.

    python3 -I tools/process-vo.py <recording> <whisper-words.json> <out-dir> [tempo]

<whisper-words.json> comes from tools/transcribe-vo.py (faster-whisper medium.en, word times).

What it does, in order:
  1. A high-pass at 60 Hz and light compression: the take is synthetic, so no denoising.
  2. Splits the take into the script's paragraphs at the anchor words below. Each line starts and
     ends in the silence between the paragraphs, found in the take itself: Whisper's word times
     run up to 0.6 s early, and cutting on them clipped "billion" and left the end of "price" at
     the start of the critics line (the client's notes on cut 3).
  3. The brief's two optional cuts ("yes" and "in Ohio and near Baltimore") are NOT made: the
     take runs straight on through both ("drones, yes," and "factories in Ohio"), so neither can
     be cut without clipping a word. The machinery stays (CUT, SNIP), empty.
  4. Shortens pauses: 0.2 s after a sentence, 0.12 s after a comma, and a little more after
     the lines where the script asks for a [pause]. Pauses only ever get shorter: no silence is
     added to the voice. Only true silence counts as pause (below -55 dBFS; the synthetic take's
     silence sits near -90): breaths and the soft ends of words ("s", "f", "n") are always kept
     whole. Each cut falls where the take is quietest inside the pause, and the two sides are
     crossfaded over 20 ms.
  5. Optional time-stretch (tempo > 1 = faster, pitch unchanged) to land the brief's length,
     with Rubber Band (ffmpeg's rubberband filter, "mixed" transients for speech): ffmpeg's
     atempo smeared some consonants.
  6. One gain for every line: the mono voice at -17 LUFS (-14 LUFS once the reel plays it on
     both stereo channels), peaks limited to -1.5 dBTP.
  7. Writes vo-01.wav ... and vo.json (each line's length and every word's time in its clip).
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000
src, words_path, out_dir = sys.argv[1], sys.argv[2], Path(sys.argv[3])
TEMPO = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
out_dir.mkdir(parents=True, exist_ok=True)

# First words of each paragraph of the ElevenLabs script, as Whisper spells them.
ANCHORS = ["Why", "Palmer", "It builds", "Its core", "Underwater", "Revenue", "Critics", "Its name", "Is AI"]
# The brief: "If the read runs over 58 seconds, cut 'yes' and 'in Ohio and near Baltimore' first."
# A phrase that ends its paragraph is cut from its first word to the paragraph's end; the cut falls
# in the quietest 10 ms between the last kept word and the phrase (no voiced tail is kept).
CUT = []  # was ["in ohio and near baltimore"]: see 3 above
# Phrases inside a paragraph, as (word before, first word, last word, word after): "yes,".
SNIP = []  # was [("drones", "yes", "yes", "but")]: see 3 above
# Pauses the script asks for ([pause], [long pause] and the "..." beats), in seconds: at most
# the take's own pause (a longer value leaves the take's pause as it is). The three things to
# watch get a little air so each tick lands on its word.
# Since test cut 4 these count only true silence: a breath or a word's soft end around a pause is
# kept as well, so the pause heard is longer than the number (about 0.1 s).
PAUSE_AFTER = {"2014.": 0.34, "wasn't.": 0.34, "years.": 0.34, "2025,": 0.22,
               "things,": 0.22, "profits,": 0.2, "boom?": 0.32, "Stones.": 0.34}
SENTENCE_PAUSE, COMMA_PAUSE, MIN_RUN = 0.2, 0.12, 0.15
TARGET = -17.0
SIL_DB = -55.0  # silence: the take's pauses sit near -90 dBFS, its softest sounds above -55


def ffmpeg_read(path, af=None):
    cmd = ["ffmpeg", "-loglevel", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).copy()


def ffmpeg_pipe(x, af):
    r = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", af, "-f", "f32le", "-"],
        input=x.astype(np.float32).tobytes(), capture_output=True, check=True,
    )
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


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
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])


# Light compression evens the synthetic voice's spiky peaks, so it can reach the target level.
clean = ffmpeg_read(src, "highpass=f=60,acompressor=threshold=-24dB:ratio=2.5:attack=5:release=120:makeup=2")
# Pauses are found on the uncompressed take: compression lifts breaths above the threshold.
plain = ffmpeg_read(src, "highpass=f=60")
words = json.load(open(words_path))["words"]
for w in words:
    w["text"] = w["text"].strip()
# Whisper splits "12.7", "421,000" and "53-47" into two tokens (".7", ",000", "-47"): glue them back.
merged = []
for w in words:
    if merged and re.fullmatch(r"[.,]\d+[.,]?|-\d+[.,]?", w["text"]) and re.search(r"\d$", merged[-1]["text"]):
        merged[-1] = {**merged[-1], "text": merged[-1]["text"] + w["text"], "end": w["end"]}
    else:
        merged.append(dict(w))
words = merged

HOP = SR // 100
env = np.array([20 * np.log10(np.sqrt(np.mean(plain[i:i + HOP] ** 2)) + 1e-9) for i in range(0, len(plain), HOP)])
_pad = np.pad(env, 2, mode="edge")
env_s = np.median(np.stack([_pad[i:i + len(env)] for i in range(5)]), axis=0)
norm = lambda s: s.strip(".,?!:;").lower()


def voiced(t):
    i = int(t * 100)
    return 0 <= i < len(env) and env[i] > SIL_DB


# 1 · paragraphs
starts, i = [], 0
for a in ANCHORS:
    parts = a.split()
    while i < len(words) and [norm(w["text"]) for w in words[i:i + len(parts)]] != [norm(p) for p in parts]:
        i += 1
    if i >= len(words):
        sys.exit(f"anchor not found: {a!r}")
    starts.append(i)
    i += 1
lines = []
for n, s in enumerate(starts):
    e = (starts[n + 1] if n + 1 < len(starts) else len(words)) - 1
    ws = words[s:e + 1]
    hard_end = None
    # 2 · the sentence cuts: a sentence that ends the paragraph ends it early
    for phrase in CUT:
        ph = phrase.split()
        a = next((k for k in range(1, len(ws)) if [norm(w["text"]) for w in ws[k:k + len(ph)]] == ph), None)
        if a is not None:
            print(f"  cut from line {n + 1}: {' '.join(w['text'] for w in ws[a:])}")
            lo, hi = ws[a - 1]["end"] - 0.06, ws[a]["start"] + 0.08
            hard_end = (int(lo * 100) + int(np.argmin(env[int(lo * 100):int(hi * 100)]))) / 100
            ws = ws[:a]
    snips = []
    for before, first, last, after in SNIP:
        for k in range(len(ws) - 1):
            if norm(ws[k]["text"]) == before and norm(ws[k + 1]["text"]) == first:
                m = next((j for j in range(k + 1, len(ws) - 1) if norm(ws[j]["text"]) == last and norm(ws[j + 1]["text"]) == after), None)
                if m is None:
                    continue
                quiet = lambda a, b: (int(a * 100) + int(np.argmin(env[int(a * 100):int(b * 100)]))) / 100
                c0 = quiet(ws[k]["end"] - 0.05, ws[k + 1]["start"] + 0.15)
                c1 = quiet(ws[m]["end"] - 0.02, ws[m + 1]["start"] + 0.12)
                print(f"  snip from line {n + 1} ({c0:.2f}-{c1:.2f} s): {' '.join(w['text'] for w in ws[k + 1:m + 1])}")
                snips.append((c0, c1))
                ws = ws[:k + 1] + ws[m + 1:]
                break
    lines.append({"n": n + 1, "w": ws, "snips": snips, "hard_end": hard_end})

# Where each line starts and ends: in the longest stretch of silence between the paragraphs
# (searched from the last word's start to just past the next line's first word, since Whisper
# places words early), 0.08 s of it kept on each side. The first line starts and the last ends at
# the take's own first and last sound.
EDGE = 0.08


def silent_runs(a, b):
    runs, k = [], int(a * 100)
    while k < int(b * 100):
        if env_s[k] <= SIL_DB:
            j = k
            while j < min(int(b * 100), len(env_s)) and env_s[j] <= SIL_DB:
                j += 1
            runs.append((k / 100, j / 100))
            k = j
        else:
            k += 1
    return runs


voiced_idx = np.where(env_s > SIL_DB)[0]
lines[0]["t0"] = max(0.0, voiced_idx[0] / 100 - EDGE)
lines[-1]["t1"] = min(len(clean) / SR, (voiced_idx[-1] + 1) / 100 + EDGE)
for A, B in zip(lines, lines[1:]):
    lo, hi = A["w"][-1]["start"], B["w"][0]["end"] + 0.8
    gap = max(silent_runs(lo, hi), key=lambda r: r[1] - r[0], default=None)
    if gap is None or gap[1] - gap[0] < 0.1:
        sys.exit(f"no silence found between line {A['n']} and line {B['n']}")
    A["t1"] = A["hard_end"] if A["hard_end"] is not None else gap[0] + EDGE
    B["t0"] = gap[1] - EDGE
    print(f"  between lines {A['n']} and {B['n']}: silence {gap[0]:.2f}-{gap[1]:.2f} s")

# 3 · shorten pauses
XF = int(0.008 * SR)  # the fade-in at a line's start
XC = int(0.02 * SR)  # the crossfade at each cut
# the take's level in 5 ms steps (dB), on the processed voice the reel plays
H5 = SR // 200
lev5 = np.array([20 * np.log10(np.sqrt(np.mean(clean[i:i + H5] ** 2)) + 1e-9) for i in range(0, len(clean), H5)])


def quietest_cut(r0, r1, rem, margin=0.03):
    """Where to remove `rem` seconds inside the pause r0..r1: the place whose two edges (and the
    crossfade after the first) are the quietest."""
    lo, hi = r0 + margin, r1 - margin - rem - XC / SR
    if hi <= lo:
        return r0 + (r1 - r0 - rem) / 2
    best, bc = None, lo
    for c in np.arange(lo, hi, 0.005):
        a, b = int(c * 200), int((c + rem) * 200)
        score = max(lev5[a - 2:a + 5].max(), lev5[b - 1:b + 3].max())
        if best is None or score < best:
            best, bc = score, c
    return float(bc)
for L in lines:
    a, b = int(L["t0"] * 100), int(L["t1"] * 100)
    runs, k = [], a
    while k < b:
        if env_s[k] <= SIL_DB:
            j = k
            while j < b and env_s[j] <= SIL_DB:
                j += 1
            if (j - k) / 100 > MIN_RUN and k > a + 5 and j < b - 5:
                runs.append((k / 100, j / 100))
            k = j
        else:
            k += 1
    keep, cur = [], L["t0"]
    for r0, r1 in runs:
        before = next((w for w in reversed(L["w"]) if w["end"] <= r0 + 0.15), None)
        txt = before["text"] if before else ""
        pause = PAUSE_AFTER.get(txt, SENTENCE_PAUSE if txt.endswith((".", "?", ":")) else COMMA_PAUSE)
        if r1 - r0 <= pause:
            continue
        c = quietest_cut(r0, r1, (r1 - r0) - pause)
        keep.append((cur, c))
        cur = c + (r1 - r0) - pause
    keep.append((cur, L["t1"]))
    for c0, c1 in L["snips"]:
        keep = [iv for s0, s1 in keep for iv in ([(s0, s1)] if s1 <= c0 or s0 >= c1 else [(s0, c0), (c1, s1)]) if iv[1] - iv[0] > 0.005]
    # Every piece but the last runs on 20 ms into the cut-out part, which the crossfade then
    # lays over the next piece's start: the line keeps its exact length. Where the cut-out part
    # isn't silent there (the snipped "yes" starts right after its cut), the two sides get 8 ms
    # fades instead, so nothing of the cut-out word is heard.
    y, ext = None, []
    for n_, (s0, s1) in enumerate(keep):
        last = n_ == len(keep) - 1
        quiet_after = not last and lev5[int(s1 * 200):int(s1 * 200) + XC // H5 + 1].max() < -55
        seg = clean[int(s0 * SR):int(s1 * SR) + (XC if quiet_after else 0)].copy()
        if y is None:
            seg[:XF] *= np.linspace(0, 1, XF)
            y = seg
        elif ext[-1]:
            fo, fi = np.cos(np.linspace(0, np.pi / 2, XC)), np.sin(np.linspace(0, np.pi / 2, XC))
            y = np.concatenate([y[:-XC], y[-XC:] * fo + seg[:XC] * fi, seg[XC:]])
        else:
            y[-XF:] *= np.linspace(1, 0, XF)
            seg[:XF] *= np.linspace(0, 1, XF)
            y = np.concatenate([y, seg])
        ext.append(quiet_after)

    def remap(t, keep=keep):
        acc = 0.0
        for s0, s1 in keep:
            if t < s0:
                return acc
            if t <= s1:
                return acc + (t - s0)
            acc += s1 - s0
        return acc

    # 4 · optional time-stretch, pitch unchanged
    if abs(TEMPO - 1.0) > 1e-3:
        y = ffmpeg_pipe(y, f"rubberband=tempo={TEMPO}:pitchq=quality:transients=mixed:window=standard")
    fo = int(0.04 * SR)
    y[-fo:] *= np.linspace(1, 0, fo)
    L["audio"] = y
    L["words_out"] = [{"text": w["text"], "start": round(remap(w["start"]) / TEMPO, 3), "end": round(remap(w["end"]) / TEMPO, 3)} for w in L["w"]]
    L["removed"] = round((L["t1"] - L["t0"]) - sum(s1 - s0 for s0, s1 in keep), 2)

# 5 · one gain for every line
gap = np.zeros(int(0.3 * SR), dtype=np.float32)
I0, _ = lufs(np.concatenate([np.concatenate([L["audio"], gap]) for L in lines]))
gain = 10 ** ((TARGET - I0) / 20)
manifest = {"tempo": TEMPO, "lufs_before": I0, "gain_db": round(TARGET - I0, 2), "lines": []}
for L in lines:
    p = out_dir / f"vo-{L['n']:02d}.wav"
    ffmpeg_write(p, L["audio"] * gain, "alimiter=limit=0.84:attack=3:release=50:level=disabled")
    manifest["lines"].append({
        "n": L["n"], "file": f"assets/audio/{p.name}", "dur": round(len(L["audio"]) / SR, 3),
        "source": [round(L["t0"], 2), round(L["t1"], 2)], "removed_silence_s": L["removed"],
        "text": " ".join(w["text"] for w in L["words_out"]), "words": L["words_out"],
    })
json.dump(manifest, open(out_dir / "vo.json", "w"), indent=1)
chk = np.concatenate([np.concatenate([ffmpeg_read(out_dir / f"vo-{L['n']:02d}.wav"), gap]) for L in lines])
I1, TP1 = lufs(chk)
total = sum(m["dur"] for m in manifest["lines"])
print(f"tempo {TEMPO}: voice {I0:.1f} -> {I1:.1f} LUFS, true peak {TP1:.1f} dBTP, {total:.2f} s of voice in {len(lines)} lines")
for m in manifest["lines"]:
    print(f"  line {m['n']}: {m['dur']:.2f}s (pauses cut {m['removed_silence_s']:.2f}s)  {m['text']}")
