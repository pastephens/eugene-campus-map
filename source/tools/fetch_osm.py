#!/usr/bin/env python3
"""Download the OpenStreetMap layers the map uses into osm_raw/ (JSON, cached).

    python3 tools/fetch_osm.py            # fetch anything not already cached
    python3 tools/fetch_osm.py --force    # re-fetch everything

Needs network access to an Overpass API server (standard library only).
Set OVERPASS=<url> to use another server. Be polite: the script goes one tile
at a time and backs off when the server says it is busy.
"""
import json, os, sys, time, urllib.parse, urllib.request

SERVERS = [os.environ["OVERPASS"]] if os.environ.get("OVERPASS") else [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
# Whole area the map can show, including the margin used for the house grid.
SOUTH, NORTH, WEST, EAST = 44.0385, 44.0605, -123.0930, -123.0570
COLS, ROWS = 3, 2     # split into tiles so each request stays small
LAYERS = {
    "houses": 'way["building"]({b});',
    "paths": 'way["highway"~"^(footway|path|pedestrian|steps|cycleway)$"]({b});',
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "osm_raw")


def tiles():
    for r in range(ROWS):
        for c in range(COLS):
            s = SOUTH + (NORTH - SOUTH) * r / ROWS
            n = SOUTH + (NORTH - SOUTH) * (r + 1) / ROWS
            w = WEST + (EAST - WEST) * c / COLS
            e = WEST + (EAST - WEST) * (c + 1) / COLS
            yield r, c, "%.5f,%.5f,%.5f,%.5f" % (s, w, n, e)


def query(q):
    data = urllib.parse.urlencode({"data": q}).encode()
    last = None
    for attempt in range(6):
        for url in SERVERS:
            try:
                req = urllib.request.Request(url, data, {"User-Agent": "eugene-campus-map data refresh"})
                with urllib.request.urlopen(req, timeout=120) as f:
                    return json.load(f)
            except Exception as ex:          # 429/504 and timeouts are routine
                last = ex
        time.sleep(10 * (attempt + 1))
    raise SystemExit("Overpass kept failing: %s" % last)


def main():
    force = "--force" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    for layer, body in LAYERS.items():
        for r, c, b in tiles():
            path = os.path.join(OUT, "%s_%d%d.json" % (layer, r, c))
            if os.path.exists(path) and not force:
                continue
            q = "[out:json][timeout:90];(%s);out geom;" % body.format(b=b)
            res = query(q)
            res["_fetched"] = time.strftime("%Y-%m-%d")
            json.dump(res, open(path, "w"))
            print(layer, r, c, len(res.get("elements", [])), "ways")
            time.sleep(3)


if __name__ == "__main__":
    main()
