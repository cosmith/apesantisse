"""compare.py OLD NEW [tape...]: compares the pictures dumped by two versions (KEEP=folder EVERY=37 run.sh).
Quads that nobody sees (off screen, invisible) do not count. Those that moved, turned, grew or faded a little are CLOSE: what one
frame of difference explains. The others are printed with their first frames: MISSING was drawn before, NEW is drawn now.
"moved in front" counts frames where only the order changed."""
import sys, collections, multiprocessing as mp, os
old, new = sys.argv[1:3]
tapes = sys.argv[3:] or sorted(f[:-5] for f in os.listdir(old) if f.endswith('.dump'))
def frames(path):
    cur, rows = None, []
    for line in open(path):
        f, rest = line.split(' ', 1)
        if f != cur:
            if cur is not None: yield cur, rows
            cur, rows = f, []
        rows.append(rest)
    if cur is not None: yield cur, rows
def seen(q):
    a, b, c, d, e, f, x0, y0, x1, y1 = q[1][:10]
    if q[1][13] < 0.01: return False
    if q[0] == 'k10': return -60 < e < 1980 and -60 < f < 1140
    xs = [a*x + c*y + e for x in (x0, x1) for y in (y0, y1)]; ys = [b*x + d*y + f for x in (x0, x1) for y in (y0, y1)]
    return max(xs) > 0 and min(xs) < 1920 and max(ys) > 0 and min(ys) < 1080
def parse(r): p = r.split(); return p[0], [float(v) for v in p[1:]]
def gap(p, q):
    if p[0] != q[0] or p[1][12] != q[1][12]: return None
    p, q = p[1], q[1]
    move = max(abs(p[4]-q[4]), abs(p[5]-q[5])); size = max(abs(p[i]-q[i]) for i in range(4)); fade = abs(p[13]-q[13])
    part = max(abs(p[i]-q[i]) for i in (6, 7, 8, 9))
    return None if move > 45 or size > .35 or fade > .35 or part > 25 else move + 100*size + 100*fade + part
def one(tape):
    n = same = order = 0; close = collections.Counter(); worst = collections.defaultdict(float); left = collections.defaultdict(list)
    for (f, a), (g, b) in zip(frames(f'{old}/{tape}.dump'), frames(f'{new}/{tape}.dump')):
        assert f == g; n += 1
        if a == b: same += 1; continue
        ca, cb = collections.Counter(a), collections.Counter(b)
        ra = [q for q in map(parse, (ca - cb).elements()) if seen(q)]; rb = [q for q in map(parse, (cb - ca).elements()) if seen(q)]
        if not ra and not rb:
            va = [r for r in a if seen(parse(r))]; vb = [r for r in b if seen(parse(r))]
            if va != vb: order += 1
            continue
        for q in ra:
            best = min(((g2, i) for i, r in enumerate(rb) if (g2 := gap(q, r)) is not None), default=None)
            if best: close[q[0]] += 1; worst[q[0]] = max(worst[q[0]], best[0]); rb.pop(best[1])
            else: left['MISSING ' + q[0]].append((f, q[1]))
        for q in rb: left['NEW ' + q[0]].append((f, q[1]))
    return tape, n, same, order, dict(close), dict(worst), left
if __name__ == '__main__':
    with mp.Pool(4) as pool:
        for tape, n, same, order, close, worst, left in pool.imap(one, tapes):
            print(f'{tape}: {n} frames, {same} identical, {order} moved in front. CLOSE', {k: (v, round(worst[k], 1)) for k, v in close.items() if worst[k] > .001})
            for k, v in left.items(): print(f'    {k} x{len(v)}, frames', ' '.join(f for f, _ in v[:6]), [round(x, 2) for x in v[0][1]])
