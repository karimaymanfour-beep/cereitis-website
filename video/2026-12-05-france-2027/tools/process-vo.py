"""Fit the ElevenLabs voiceover to the reel and cut it into the script's lines.

    python3 -I tools/process-vo.py <recording> <whisper-words.json> <out-dir> [tempo]

<whisper-words.json> comes from tools/transcribe-vo.py (faster-whisper medium.en, word times).

What it does, in order:
  1. A high-pass at 60 Hz and light compression: the take is synthetic, so no denoising.
  2. Splits the take into the script's paragraphs at the anchor words below.
  3. Cuts the phrase the brief marks as the first to go when the take runs long, and any
     phrase inside a line that the fixed script doesn't have (SNIP).
  4. Shortens pauses: 0.30 s after a sentence, 0.20 s after a comma, and a little more after
     the lines where the script asks for a [pause].
  5. Optional time-stretch (tempo > 1 = faster, pitch unchanged) to land the brief's length.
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
ANCHORS = ["Who's", "What's", "First, the", "Marine", "Jean", "And the man", "His obstacle", "If they", "So far, these"]
# A phrase that ends a paragraph and is cut whole: none in this take.
CUT = []
# Phrases inside a line that the brief's timed script doesn't have, as (word before, first word,
# last word, word after). The cut falls in the quietest 10 ms near each end.
#   Le Pen: "would bypass Parliament [and human rights]": not in the brief, no source.
#   Mélenchon: "using the Palestinian cause [and minority groups] to win votes": in the brief's
#   ElevenLabs block but not in its timed script ("the exact text read"), its on-screen text or
#   its sources, which cite the Palestinian cause only. Empty a tuple here to put it back.
SNIP = [("parliament", "and", "rights", "and"), ("cause", "and", "groups", "to")]
# Pauses the script asks for ([pause], [long pause] and the "..." beats), in seconds; and one
# for reading: after "Russia." (the critics on screen) and after "So far: 15%." (the line chart
# of his rise and its sources), the screen stays up a moment before the voice moves on.
PAUSE_AFTER = {"budget.": 0.42, "decision,": 0.3, "chasing.": 0.4, "immigration.": 0.42, "April.": 0.42,
               "Russia.": 0.8, "policy.": 0.4, "service.": 0.42, "nowhere?": 1.3, "2%.": 0.42, "wages,": 0.3,
               "servants.": 0.42, "15.": 1.0, "January.": 0.42, "race.": 0.4, "points.": 1.0}
SENTENCE_PAUSE, COMMA_PAUSE, MIN_RUN = 0.28, 0.18, 0.2
TARGET = -17.0
SIL_DB = -40.0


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
    # 2 · the phrase cut: a phrase at the end of a paragraph ends the paragraph early
    for first, last in CUT:
        a = next((k for k, w in enumerate(ws) if w["text"] == first), None)
        b = next((k for k, w in enumerate(ws) if w["text"] == last), None)
        if a is not None and b is not None and b == len(ws) - 1:
            print(f"  cut from line {n + 1}: {' '.join(w['text'] for w in ws[a:])}")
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
    t0, t1 = ws[0]["start"], ws[-1]["end"]
    while t0 > 0.01 and voiced(t0 - 0.01):
        t0 -= 0.01
    while voiced(t1 + 0.01) and t1 < ws[-1]["end"] + 0.4:
        t1 += 0.01
    lines.append({"n": n + 1, "w": ws, "t0": max(0.0, t0 - 0.05), "t1": min(len(clean) / SR, t1 + 0.12), "snips": snips})

# 3 · shorten pauses
XF = int(0.008 * SR)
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
    keep, cur, inserts = [], L["t0"], []
    for r0, r1 in runs:
        before = next((w for w in reversed(L["w"]) if w["end"] <= r0 + 0.15), None)
        txt = before["text"] if before else ""
        pause = PAUSE_AFTER.get(txt, SENTENCE_PAUSE if txt.endswith((".", "?", ":")) else COMMA_PAUSE)
        if r1 - r0 <= pause:
            # a listed pause longer than the recorded gap: add silence in the middle of the gap
            if txt in PAUSE_AFTER and pause - (r1 - r0) > 0.05:
                inserts.append(((r0 + r1) / 2, pause - (r1 - r0)))
            continue
        keep.append((cur, r0 + pause / 2))
        cur = r1 - pause / 2
    keep.append((cur, L["t1"]))
    for c0, c1 in L["snips"]:
        keep = [iv for s0, s1 in keep for iv in ([(s0, s1)] if s1 <= c0 or s0 >= c1 else [(s0, c0), (c1, s1)]) if iv[1] - iv[0] > 0.005]
    for ti, _ in inserts:
        keep = [iv for s0, s1 in keep for iv in ([(s0, ti), (ti, s1)] if s0 < ti < s1 else [(s0, s1)])]
    added = lambda t: sum(d for ti, d in inserts if abs(ti - t) < 1e-9)
    pieces = []
    for s0, s1 in keep:
        seg = clean[int(s0 * SR):int(s1 * SR)].copy()
        seg[:XF] *= np.linspace(0, 1, XF)
        seg[-XF:] *= np.linspace(1, 0, XF)
        pieces.append(seg)
        if added(s1):
            pieces.append(np.zeros(int(round(added(s1) * SR)), dtype=np.float32))
    y = np.concatenate(pieces)

    def remap(t, keep=keep):
        acc = 0.0
        for s0, s1 in keep:
            if t < s0:
                return acc
            if t <= s1:
                return acc + (t - s0)
            acc += s1 - s0 + added(s1)
        return acc

    # 4 · optional time-stretch, pitch unchanged
    if abs(TEMPO - 1.0) > 1e-3:
        y = ffmpeg_pipe(y, f"atempo={TEMPO}")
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
