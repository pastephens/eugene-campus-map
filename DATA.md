# Data sources

Unofficial map. Posted signs and UO's [official parking map](https://mapapps.uoregon.edu/campusmaps/parkingmap.pdf) always win.

## Where each layer comes from

| Layer | Source | Notes |
|---|---|---|
| Parking lot outlines, zone, space counts | UO campus map, map.uoregon.edu | Zone colors follow the legend on that map. File: `source/data/lots.json` |
| Academic building footprints | UO campus map, map.uoregon.edu | `source/data/buildings.json` |
| Other landmarks, venues | UO campus map and OpenStreetMap | `source/data/landmarks.json`, `autzen.json`. Jane Sanders and PK Park pins are approximate |
| Rates, hours, rules (Rules sheet, live status) | UO Transportation Services, transportation.uoregon.edu | Read 2026-12-01. Typed by hand in `source/src/index.v1-schematic.html` and `source/tpl/assemble.py`. Lot 37 weekday rules are unconfirmed |
| Streets | OpenStreetMap | `source/data/roads.json` |
| Houses ("town" surface) | OpenStreetMap building footprints | `source/data/houses.txt`, packed (see below) |
| Sidewalks and footpaths | OpenStreetMap | `source/data/paths.txt`, simplified |
| River | OpenStreetMap | `source/data/river.json` |
| Terrain shading | AWS Terrain Tiles (USGS 3DEP / SRTM) | `source/data/relief.txt`, a coarse 80 m grid |

Trees are decorative and generated; they are not data.

## Licenses and attribution

- OpenStreetMap data is © OpenStreetMap contributors, available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). The app footer credits it. Anyone reusing the extracted layers needs to keep that credit and share-alike terms.
- Terrain: AWS Terrain Tiles; see the [dataset page](https://registry.opendata.aws/terrain-tiles/) for upstream credits.
- UO map data (lots, zones, building footprints) belongs to the University of Oregon. This project reads it for a free public map. Check UO's terms before using it commercially or accepting money for the app.

## How the data was pulled

Houses and footpaths can be refreshed from OpenStreetMap with two scripts in `source/tools/` (Python standard library only):

```
python3 tools/fetch_osm.py      # downloads building and footpath ways from Overpass into osm_raw/
python3 tools/pack_osm.py       # packs them into data/houses.txt and data/paths.txt
python3 tools/pack_osm.py --selftest   # checks the encoders against the current data files
```

These scripts were written after the fact to match the existing files, not the ones used originally, so a refresh will not reproduce the current data exactly. The self-test confirms the packing formats round-trip: all 5,857 current house records and the path encoding. The download step was not run against a live server when it was written, so expect to adjust it if Overpass changes. The path filter is `highway=footway|path|pedestrian|steps|cycleway`, simplified to about 2 m.

Not covered by the scripts: streets (`roads.json`), the river (`river.json`), landmarks, and everything from the UO map (lots, building footprints). Those were extracted by hand. For streets and the river, query OSM for the same area and match the existing JSON structure. For lots and buildings, re-read map.uoregon.edu. After any refresh, rebuild (below) and look at the map before publishing.

The original pulls were in late 2026; exact dates were not kept.

## Coordinates and packing

- Raw coordinates are integers: `x = round((lon + 123.09) * 1e5)`, `y = round((lat - 44.035) * 1e5)`.
- Visible extent (raw units): `x 150..3120`, `y 350..1950`. The northern edge follows the river's north bank.
- Paths and outlines are delta-encoded: `x0,y0 dx,dy dx,dy ...`, rings separated by `|`.
- Houses are 7 characters each (alphabet `0-9A-Za-z-_`): 2 for x, 2 for y, 1 each for width, height and angle. About 5,850 records.

## Rebuilding

From `source/`:

```
python3 tpl/assemble.py        # writes src/index.html
cp src/index.html ../index.html
```

Then bump `VERSION` in `sw.js` so installed copies refresh. A rebuild from the files here reproduces the published `index.html` byte for byte.

`src/index.v1-schematic.html` is the original hand-drawn version. The build still reads its CSS, rules text and script tail, so keep it.
