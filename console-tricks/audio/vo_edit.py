# /// script
# dependencies = ["numpy"]
# ///
"""Tighten each VO phrase, place it on the beat grid, write audio/vo.wav + words.json.
Word timing: syllables spread over voiced time only (no forced aligner available)."""
import json, re, subprocess, wave
from pathlib import Path
import numpy as np

FILM = Path(__file__).resolve().parent.parent
SR = 48000
beats = json.loads((FILM / "beats.json").read_text())
P, OFF = beats["period"], beats["offset"]
DUR = beats["duration"]

PHRASES = [  # caption text (what's shown), as spoken
    "Stop using console.log like this.",
    "Wrap it in curly braces, and it prints the variable name too.",
    "Got an array? console.table turns it into a clean table.",
    "Need speed? console.time and timeEnd tell you exactly how long your code takes.",
    "Bonus: add %c, and you can style your logs with CSS.",
    "Save this so you don't forget. Follow for one dev tip a day.",
]
# syllable weights for words the heuristic gets wrong
SYL = {"console.log": 4, "console.table": 5, "console.time": 4, "timeEnd": 2, "%c": 2,
       "css": 3, "variable": 4, "array": 2, "exactly": 3, "curly": 2, "braces": 2, "bonus": 2,
       "forget": 2, "follow": 2}

def syl(w):
    k = w.strip(".,?:!").lower()
    for key, v in SYL.items():
        if key.lower() == k: return v
    return max(1, len(re.findall(r"[aeiouy]+", k)) - (1 if k.endswith("e") and len(k) > 3 else 0))

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def voiced(x, thr_db=-35, hop=240):
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    on = 20 * np.log10(rms) > thr_db
    segs, s = [], None
    for i, v in enumerate(on):
        if v and s is None: s = i
        if not v and s is not None: segs.append([s * hop, i * hop]); s = None
    if s is not None: segs.append([s * hop, n * hop])
    merged = []  # bridge tiny gaps (stops inside words)
    for a, b in segs:
        if merged and a - merged[-1][1] < 0.09 * SR: merged[-1][1] = b
        else: merged.append([a, b])
    return [(a, b) for a, b in merged if b - a > 0.03 * SR]

GAP = 0.16  # max silence kept inside a phrase
out = np.zeros(int(DUR * SR) + SR, np.float32)
words, phrases = [], []
cursor = 0.0
for i, text in enumerate(PHRASES):
    x = load(FILM / "audio" / "vo" / f"p{i+1}.mp3")
    segs = voiced(x)
    pad = int(0.02 * SR)
    pieces, vmap = [], []  # vmap: (voiced start in new clip, length) seconds
    pos = 0
    for j, (a, b) in enumerate(segs):
        a2, b2 = max(0, a - pad), min(len(x), b + pad)
        if j: pos += int(GAP * SR) if (a - segs[j-1][1]) > GAP * SR else (a - segs[j-1][1])
        pieces.append((pos, x[a2:b2])); vmap.append(((pos + (a - a2)) / SR, (b - a) / SR))
        pos += b2 - a2
    clip = np.zeros(pos + SR // 10, np.float32)
    for p0, seg in pieces:
        clip[p0:p0 + len(seg)] += seg
    # place: first phrase at beat 0; next ones on the next half beat after a short breath
    if i == 0: start_beat = 0.0
    else: start_beat = np.ceil(((cursor + 0.22) - OFF) / (P / 2)) * 0.5
    t0 = OFF + start_beat * P
    n0 = int(t0 * SR)
    out[n0:n0 + len(clip)] += clip
    end = t0 + vmap[-1][0] + vmap[-1][1]
    cursor = end
    # word timing over voiced time
    ws = text.split()
    sy = np.array([syl(w) for w in ws], float)
    cum = np.concatenate([[0], np.cumsum(sy)]) / sy.sum()
    total = sum(l for _, l in vmap)
    def at(frac):
        r = frac * total
        for vs, l in vmap:
            if r <= l + 1e-9: return t0 + vs + r
            r -= l
        return t0 + vmap[-1][0] + vmap[-1][1]
    for k, w in enumerate(ws):
        words.append({"w": w, "t0": round(at(cum[k]), 3), "t1": round(at(cum[k + 1]), 3), "p": i})
    phrases.append({"i": i, "beat": float(start_beat), "t0": round(t0, 3), "t1": round(end, 3), "text": text})
    print(f"p{i+1}: beat {start_beat:5.1f}  {t0:6.2f} -> {end:6.2f}  ({end-t0:.2f}s)  {text}")

out = out[: int(DUR * SR)]
peak = np.abs(out).max()
out = out / peak * 0.89
with wave.open(str(FILM / "audio" / "vo.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
(FILM / "words.json").write_text(json.dumps({"phrases": phrases, "words": words}, indent=1))
print(f"last speech ends {cursor:.2f}s of {DUR:.2f}s -> audio/vo.wav, words.json")
