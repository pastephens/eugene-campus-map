#!/usr/bin/env python3
"""Pack the raw OSM downloads (osm_raw/) into data/houses.txt and data/paths.txt.

    python3 tools/pack_osm.py --selftest   # check the encoders against the current data files
    python3 tools/pack_osm.py              # rewrite data/houses.txt and data/paths.txt

Formats are described in DATA.md. Standard library only.
Roads, the river, lots and buildings are NOT produced here (see DATA.md).
"""
import glob, json, math, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"
KX = 0.72                      # same longitude shrink the app uses
EXT = dict(x0=-300, x1=3300, y0=300, y1=2550)   # raw units kept (the app crops further)
PATH_TOL = 2.0                 # raw units (about 2 m) for line simplification


def raw(lon, lat):
    return round((lon + 123.09) * 1e5), round((lat - 44.035) * 1e5)


def load(layer):
    seen = {}
    for p in sorted(glob.glob(os.path.join(ROOT, "osm_raw", layer + "_*.json"))):
        for el in json.load(open(p)).get("elements", []):
            if el.get("type") == "way" and el.get("geometry"):
                seen[el["id"]] = el          # tiles overlap: de-duplicate by id
    return list(seen.values())


# ---------- houses: minimum-area rectangle, 7 characters each ----------
def hull(pts):
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


def min_rect(pts):
    """pts in the app's isotropic frame (X = 0.72*x, Y = y).
    Returns centre, width, height, angle in [0, pi): width runs along the angle."""
    h = hull(pts)
    if len(h) < 3:
        return None
    best = None
    for i in range(len(h)):
        a, b = h[i], h[(i+1) % len(h)]
        th = math.atan2(b[1]-a[1], b[0]-a[0])
        c, s = math.cos(th), math.sin(th)
        u = [p[0]*c + p[1]*s for p in h]
        v = [-p[0]*s + p[1]*c for p in h]
        w, hh = max(u)-min(u), max(v)-min(v)
        if best is None or w*hh < best[0]:
            cu, cv = (max(u)+min(u))/2, (max(v)+min(v))/2
            best = (w*hh, th, w, hh, cu*c - cv*s, cu*s + cv*c)
    _, th, w, hh, cx, cy = best
    return cx, cy, w, hh, th % math.pi


def enc_house(cx_raw, cy_raw, w_px, h_px, th):
    qx = max(0, min(4095, round((cx_raw + 300) / 2)))
    qy = max(0, min(4095, round((2550 - cy_raw) / 2)))
    q = lambda px: max(0, min(63, round(px / 0.9 / 1.5)))    # 0.9 px per metre, 1.5 m steps
    a = round(th / math.pi * 64) % 64
    return AL[qx >> 6] + AL[qx & 63] + AL[qy >> 6] + AL[qy & 63] + AL[q(w_px)] + AL[q(h_px)] + AL[a]


def pack_houses():
    out = []
    for el in load("houses"):
        pts = [(raw(g["lon"], g["lat"])) for g in el["geometry"]]
        if not (EXT["x0"] <= sum(p[0] for p in pts)/len(pts) <= EXT["x1"]
                and EXT["y0"] <= sum(p[1] for p in pts)/len(pts) <= EXT["y1"]):
            continue
        r = min_rect([(x*KX, y) for x, y in pts])
        if r:
            cx, cy, w, h, th = r
            out.append(enc_house(cx/KX, cy, w, h, th))
    return "".join(out)


# ---------- footpaths: simplified, delta-encoded ----------
def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2-x1, y2-y1
    L = math.hypot(dx, dy)
    best, k = -1, 0
    for i in range(1, len(pts)-1):
        d = (math.hypot(pts[i][0]-x1, pts[i][1]-y1) if not L
             else abs(dy*(pts[i][0]-x1) - dx*(pts[i][1]-y1)) / L)
        if d > best: best, k = d, i
    if best <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[:k+1], tol)[:-1] + simplify(pts[k:], tol)


def enc_ring(r):
    s, px, py = [], 0, 0
    for i, (x, y) in enumerate(r):
        s.append("%d,%d" % (x, y) if i == 0 else "%d,%d" % (x-px, y-py))
        px, py = x, y
    return " ".join(s)


def pack_paths():
    rings = []
    for el in load("paths"):
        pts = []
        for g in el["geometry"]:
            p = raw(g["lon"], g["lat"])
            if not pts or p != pts[-1]: pts.append(p)
        if not any(EXT["x0"] <= x <= EXT["x1"] and EXT["y0"] <= y <= EXT["y1"] for x, y in pts):
            continue
        pts = simplify(pts, PATH_TOL)
        if len(pts) >= 2:
            rings.append(enc_ring(pts))
    return "|".join(rings)


# ---------- self-test against the files in data/ ----------
def selftest():
    D = open(os.path.join(ROOT, "data", "houses.txt")).read().split()
    D = "".join(D)
    n, bad = len(D)//7, 0
    for i in range(n):
        v = [AL.index(c) for c in D[i*7:i*7+7]]
        cx = -300 + 2*(v[0] << 6 | v[1]); cy = 2550 - 2*(v[2] << 6 | v[3])
        w, h, th = v[4]*1.5*0.9, v[5]*1.5*0.9, v[6]/64*math.pi
        if w < 1 or h < 1: continue               # zero-size records have no corners to re-measure
        c, s = math.cos(th), math.sin(th)
        X, Y = cx*KX, cy
        corners = [(X + a*c - b*s, Y + a*s + b*c) for a, b in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
        r = min_rect(corners)
        got = enc_house(r[0]/KX, r[1], r[2], r[3], r[4])
        # a square-ish box may come back with width and height swapped and the angle turned 90 degrees
        swapped = enc_house(r[0]/KX, r[1], r[3], r[2], (r[4] + math.pi/2) % math.pi)
        if D[i*7:i*7+7] not in (got, swapped) and not near(D[i*7:i*7+7], got):
            bad += 1
    print("houses: %d records, %d not reproduced" % (n, bad))
    P = open(os.path.join(ROOT, "data", "paths.txt")).read().strip()
    back = "|".join(enc_ring(decode_ring(r)) for r in P.split("|"))
    print("paths: delta encoding round-trip", "OK" if back == P else "MISMATCH")
    return bad <= n * 0.02 and back == P


def decode_ring(r):
    out, px, py = [], 0, 0
    for i, p in enumerate(r.split(" ")):
        x, y = map(int, p.split(","))
        if i: x, y = x+px, y+py
        out.append((x, y)); px, py = x, y
    return out


def near(a, b):
    """records equal within one step in any field (rounding at the edges)"""
    A = [AL.index(c) for c in a]; B = [AL.index(c) for c in b]
    A[6] %= 64; B[6] %= 64
    ang = min(abs(A[6]-B[6]), 64-abs(A[6]-B[6]))
    return all(abs(x-y) <= 1 for x, y in zip(A[:6], B[:6])) and ang <= 1


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        sys.exit(0 if selftest() else 1)
    if not glob.glob(os.path.join(ROOT, "osm_raw", "*.json")):
        sys.exit("No osm_raw/*.json found. Run tools/fetch_osm.py first.")
    h, p = pack_houses(), pack_paths()
    open(os.path.join(ROOT, "data", "houses.txt"), "w").write(h)
    open(os.path.join(ROOT, "data", "paths.txt"), "w").write(p)
    print("houses: %d records, paths: %d chars" % (len(h)//7, len(p)))
