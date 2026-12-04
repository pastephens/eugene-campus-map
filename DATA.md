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

OSM layers were queried through Overpass (bounding box around the campus, late 2026), then simplified and packed by hand-run scripts that are not in this repo. UO lot and building data was read from map.uoregon.edu in the same period. The exact query text was not kept, so a refresh means re-querying: take highways, `building=*`, and the river from OSM for the extent below, and lots from the UO map.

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
