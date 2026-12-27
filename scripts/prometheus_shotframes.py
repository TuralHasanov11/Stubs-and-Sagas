"""Print each shot's start/end frame of the Prometheus short (mirrors story.ts START) and a mid frame list for stills.
Usage: py -3.12 scripts/prometheus_shotframes.py <words json with {"words": [...], "end": s}> """
import json, re, sys
d = json.load(open(sys.argv[1], encoding="utf8")); W = d["words"]
norm = lambda w: re.sub(r"^'+|'+$", "", re.sub(r"[^a-z0-9']", "", w.lower()))
def T(ph: str, nth: int = 1):
    p = [norm(x) for x in ph.split() if norm(x)]; seen = 0
    for i in range(len(W) - len(p) + 1):
        if all(norm(W[i + k]["w"]) == w for k, w in enumerate(p)):
            seen += 1
            if seen == nth: return W[i]["s"]
    raise SystemExit("missing " + ph)
starts = [None, "Every single day", "Prometheus, whose name", "took earth", "and shaped", "He made them", "His brother", "had one job", "Claws for some",
  "Then he got", "Naked", "Luckily", "He stole fire", "Then came a feast", "In one pile", "In the other", "Zeus picked", "That's why", "Zeus was furious",
  "and took fire", "So Prometheus stole", "This time", "Every day, an eagle", "Every night", "Until Heracles", "But Zeus had", "Prometheus had warned",
  "Epimetheus accepted", "Afterthought. Again"]
import math
total = math.ceil((d["end"] + 1.0) * 30)
a = [0 if s is None else max(0, round(T(s) * 30) - 2) for s in starts]
mids = []
for i, x in enumerate(a):
    b = a[i + 1] if i + 1 < len(a) else total
    print(f"shot {i+1:2d}: {x:5d} - {b:5d}  ({(b-x)/30:.1f}s)  {starts[i]}")
    mids.append((x + b) // 2)
print("total", total)
print(",".join(map(str, mids)))
