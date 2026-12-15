"""Tape-measure style circumferences on a triangle mesh: cut the mesh with a horizontal plane and measure the loop."""
import math


def section_loops(verts, tris, y0):
    """Closed loops (lists of (x, z)) where the plane y = y0 cuts the mesh."""
    pts = {}   # edge (a, b) -> point
    segs = []

    def cut(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in pts:
            va, vb = verts[k[0]], verts[k[1]]
            t = (y0 - va[1]) / (vb[1] - va[1])
            pts[k] = (va[0] + (vb[0] - va[0]) * t, va[2] + (vb[2] - va[2]) * t)
        return k

    for a, b, c in tris:
        s = [verts[a][1] > y0, verts[b][1] > y0, verts[c][1] > y0]
        if s[0] == s[1] == s[2]:
            continue
        e = [(a, b), (b, c), (c, a)]
        hit = [cut(*e[i]) for i in range(3) if s[i] != s[(i + 1) % 3]]
        if len(hit) == 2:
            segs.append(hit)
    adj = {}
    for p, q in segs:
        adj.setdefault(p, []).append(q)
        adj.setdefault(q, []).append(p)
    seen, loops = set(), []
    for start in adj:
        if start in seen:
            continue
        comp, stack = [], [start]
        seen.add(start)
        while stack:
            n = stack.pop()
            comp.append(n)
            for m in adj[n]:
                if m not in seen:
                    seen.add(m)
                    stack.append(m)
        loops.append([pts[k] for k in comp])
    return loops


def hull(points):
    p = sorted(set(points))
    if len(p) < 3:
        return p
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for q in p:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(p):
        while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]


def perimeter(poly):
    return sum(math.dist(poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))


def loop_at(verts, tris, y0, cx, side=None):
    """Loop of the body part whose centre is nearest to x = cx (side: unused, for readability)."""
    best, bd = None, 1e9
    for lp in section_loops(verts, tris, y0):
        mx = sum(p[0] for p in lp) / len(lp)
        d = abs(mx - cx)
        if d < bd:
            best, bd = lp, d
    return best


def girth(verts, tris, y0, cx=0.0, use_hull=True):
    """Circumference (same unit as the mesh) of the part nearest x = cx at height y0."""
    lp = loop_at(verts, tris, y0, cx)
    if not lp:
        return 0.0
    return perimeter(hull(lp)) if use_hull else perimeter_of_cloud(lp)


def perimeter_of_cloud(lp):
    return perimeter(hull(lp))
