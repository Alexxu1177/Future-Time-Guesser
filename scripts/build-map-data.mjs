// Regenerates data/us-map.json (coastline and state borders) and data/flood.json
// (exaggerated coastal flooding in five-year steps).
//
// Usage: node scripts/build-map-data.mjs <inputs folder>
// The inputs folder needs flood-rings.json from scripts/fetch-flood.py.
// The coastline and state borders come from the US Census Bureau via the `us-atlas`
// package (public domain).
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";

const WIDTH = 1000;

const inputs = process.argv[2];
if (!inputs) throw new Error("Pass the folder holding the input files (see the top of this script).");
const require = createRequire(import.meta.url);
const read = file => JSON.parse(readFileSync(join(inputs, file), "utf8"));

// The usual US map: the lower 48 states with Alaska and Hawaii set in below them.
const us = require("us-atlas/states-10m.json");
const nation = feature(us, us.objects.nation);
const projection = geoAlbersUsa().fitWidth(WIDTH, nation);
const path = geoPath(projection).digits(1);
const height = Math.ceil(path.bounds(nation)[1][1]);

// ---- Flooding --------------------------------------------------------------
const flood = read("flood-rings.json");
// Keep only the parts of each outline that fall on the map, thinned to the detail the map can show.
const SPACING = 0.5;
function ringPath(ring) {
  const points = [];
  for (const position of ring) {
    const point = projection(position);
    if (!point) continue;
    const last = points[points.length - 1];
    if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) >= SPACING) points.push(point);
  }
  if (points.length < 4) return "";
  return `M${points.map(([x, y]) => `${Number(x.toFixed(1))},${Number(y.toFixed(1))}`).join("L")}Z`;
}
// Elevations are coarse, so neighbouring periods can share a shape: store each once.
const floodShapes = [];
const floodSteps = flood.levels.map(level => {
  const d = level.rings.map(ringPath).join("");
  if (!floodShapes.includes(d)) floodShapes.push(d);
  return floodShapes.indexOf(d);
});

writeFileSync("data/flood.json", JSON.stringify({
  firstYear: flood.levels[0].year,
  step: flood.levels[1].year - flood.levels[0].year,
  steps: floodSteps,
  shapes: floodShapes,
}));
writeFileSync("data/us-map.json", JSON.stringify({
  width: WIDTH,
  height,
  scale: projection.scale(),
  translate: projection.translate(),
  land: path(nation),
  borders: path(mesh(us, us.objects.states, (a, b) => a !== b)),
}));
console.log(`map ${WIDTH}x${height}; land ${path(nation).length} chars`);
console.log("flood steps", floodSteps.join(" "), "shape sizes", floodShapes.map(d => d.length).join(" "));
