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
import { geoAlbers, geoPath } from "d3-geo";
import { merge, mesh } from "topojson-client";

const WIDTH = 1000;

const inputs = process.argv[2];
if (!inputs) throw new Error("Pass the folder holding the input files (see the top of this script).");
const require = createRequire(import.meta.url);
const read = file => JSON.parse(readFileSync(join(inputs, file), "utf8"));

// The lower 48 states and D.C. only. Alaska and Hawaii are left out because the usual
// way of showing them, shrunk and moved into a corner, makes distances on the map lie:
// a pin in the Alaska inset looks close to Texas but is scored as thousands of km away.
const us = require("us-atlas/states-10m.json");
const LEFT_OUT = new Set(["02", "15"]); // Alaska, Hawaii. Ids of 60 and up are territories.
const states = us.objects.states.geometries.filter(state => !LEFT_OUT.has(state.id) && Number(state.id) < 60);
const nation = merge(us, states);
const MARGIN = 18; // A little sea around the coast.
const projection = geoAlbers().fitWidth(WIDTH - 2 * MARGIN, nation);
projection.translate(projection.translate().map(value => value + MARGIN));
const path = geoPath(projection).digits(1);
const height = Math.ceil(path.bounds(nation)[1][1] + MARGIN);

// ---- Flooding --------------------------------------------------------------
const flood = read("flood-rings.json");
// Keep only the parts of each outline that fall on the map, thinned to the detail the map can show.
const SPACING = 0.5;
function ringPath(ring) {
  const points = [];
  for (const position of ring) {
    const point = projection(position);
    if (!point || point[0] < -5 || point[0] > WIDTH + 5 || point[1] < -5 || point[1] > height + 5) continue;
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
  borders: path(mesh(us, { type: "GeometryCollection", geometries: states }, (a, b) => a !== b)),
}));
console.log(`map ${WIDTH}x${height}; land ${path(nation).length} chars`);
console.log("flood steps", floodSteps.join(" "), "shape sizes", floodShapes.map(d => d.length).join(" "));
