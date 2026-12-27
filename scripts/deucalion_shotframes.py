"""Print each shot's start/end frame of a cartoon short by reading its story.ts START table and timing.ts words.
Usage: py -3.12 scripts/deucalion_shotframes.py [src/videos/deucalion]   (prints a mid-frame list for stills.mjs)"""
import json, math, re, sys
d = sys.argv[1] if len(sys.argv) > 1 else "src/videos/deucalion"
tim = open(f"{d}/timing.ts", encoding="utf8").read()
W = [json.loads(m) for m in re.findall(r"^\s*(\{.*\}),?\s*$", tim, re.M)]
end = float(re.findall(r"VOICE_END = ([\d.]+)", tim)[0])
story = open(f"{d}/story.ts", encoding="utf8").read()
rows = [(i, l, "", p) for i, l, p in re.findall(r'^\s*\[(\d+), "(\w+)", (null|"[^"]*")\],', story, re.M)]
norm = lambda w: re.sub(r"^'+|'+$", "", re.sub(r"[^a-z0-9']", "", w.lower()))
def T(ph: str, nth: int = 1):
    p = [norm(x) for x in ph.split() if norm(x)]; seen = 0
    for i in range(len(W) - len(p) + 1):
        if all(norm(W[i + k]["w"]) == w for k, w in enumerate(p)):
            seen += 1
            if seen == nth: return W[i]["s"]
    raise SystemExit("missing " + ph)
total = math.ceil((end + 1.0) * 30)
def TS(ph: str):
    w, _, n = ph.strip('"').partition("#"); return T(w, int(n) if n else 1)
a = [0 if ph == "null" else max(0, round(TS(ph) * 30) - 2) for _, _, _, ph in rows]
mids = []
for i, x in enumerate(a):
    b = a[i + 1] if i + 1 < len(a) else total
    print(f"shot {i+1:2d}: {x:5d} - {b:5d}  ({(b-x)/30:.1f}s)  {rows[i][1]:6s} {rows[i][2]:7s} {rows[i][3]}")
    mids.append((x + b) // 2)
print("total", total)
print(",".join(map(str, mids)))
