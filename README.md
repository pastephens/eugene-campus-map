# UO Campus Parking

A phone-first, installable (PWA) map of parking on the University of Oregon Eugene campus, for drivers who don't know campus.

**Live app: https://pastephens.github.io/eugene-campus-map/**

**Unofficial.** Rates and rules were read from UO Transportation Services (transportation.uoregon.edu) on 2026-12-01.
Lot outlines, zones and space counts come from UO's official campus map (map.uoregon.edu). Streets, buildings, houses, sidewalks and the river are from OpenStreetMap contributors; terrain shading uses AWS Terrain Tiles (USGS 3DEP / SRTM). Posted signs and the
[official parking map](https://mapapps.uoregon.edu/campusmaps/parkingmap.pdf) always win.

Sources, licenses and how to refresh the data: see [DATA.md](DATA.md). Source and build files are in `source/`.

Static site: `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`. No build step.
All map data is embedded in `index.html` (generated from `source/`, so edit the source rather than the output). Bump `VERSION` in `sw.js` after changes.
