"""Transcribe the voiceover with word timestamps (faster-whisper, medium.en).

    HF_HUB_DISABLE_XET=1 python3 -I tools/transcribe-vo.py <recording> <out.json> medium.en

The prompt nudges Whisper to write out fillers ("umm", "uh") so they can be found and cut.
The first run downloads the model from Hugging Face (needs huggingface.co and
us.aws.cdn.hf.co on the network; HF_HUB_DISABLE_XET=1 avoids the Xet CDN).
"""
import json, sys, time
from faster_whisper import WhisperModel
src, out, model_name = sys.argv[1], sys.argv[2], sys.argv[3]
t = time.time()
m = WhisperModel(model_name, device="cpu", compute_type="int8")
segs, info = m.transcribe(
    src, language="en", word_timestamps=True, beam_size=5, vad_filter=False,
    condition_on_previous_text=False,
    initial_prompt="Umm, uh, so, like, hmm. Uh, I mean, um, here's the, uh, news.",
)
words = []
for s in segs:
    for w in s.words:
        words.append({"text": w.word, "start": round(w.start, 3), "end": round(w.end, 3), "p": round(w.probability, 3)})
json.dump({"model": model_name, "words": words}, open(out, "w"), indent=1)
print(f"{model_name}: {len(words)} words in {time.time()-t:.1f}s")
print("".join(w["text"] for w in words))
