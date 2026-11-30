// Regenerates data/world-map.json (coastlines, borders, land ice), data/sea-ice.json
// (projected sea-ice edge for every year of the game) and data/flood.json (exaggerated
// coastal flooding in five-year steps).
//
// Usage: node scripts/build-map-data.mjs <inputs folder>
// The inputs folder needs:
//   sea-ice-grid.json                         from scripts/fetch-sea-ice.py
//   flood-rings.json                          from scripts/fetch-flood.py
//   ne_50m_glaciated_areas.geojson            } Natural Earth (public domain), from
//   ne_50m_antarctic_ice_shelves_polys.geojson } github.com/nvkelso/natural-earth-vector/tree/master/geojson
// Coastlines and borders come from Natural Earth 1:50m via the `world-atlas` package.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { contours } from "d3-contour";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";

const WIDTH = 1000;
const ICE_EDGE = 15; // Percent concentration; the usual definition of sea-ice extent.

const inputs = process.argv[2];
if (!inputs) throw new Error("Pass the folder holding the input files (see the top of this script).");
const require = createRequire(import.meta.url);
const read = file => JSON.parse(readFileSync(join(inputs, file), "utf8"));
const round = value => Number(value.toFixed(1));

// A plain longitude/latitude grid: unlike equal-area projections it leaves the polar seas
// tall enough for the sea-ice changes to be seen, at the cost of stretching them sideways.
const projection = geoEquirectangular().fitWidth(WIDTH, { type: "Sphere" });
const path = geoPath(projection).digits(1);
const height = Math.ceil(path.bounds({ type: "Sphere" })[1][1]);
const world = require("world-atlas/countries-50m.json");

// These shapes are defined in plain longitude/latitude space, so project each vertex
// directly instead of treating edges as great-circle arcs.
function ringPath(ring, minGap) {
  let out = "";
  let last = null;
  ring.forEach(([lon, lat], i) => {
    const [x, y] = projection([Math.max(-180, Math.min(180, lon)), Math.max(-90, Math.min(90, lat))]);
    if (last && i < ring.length - 1 && Math.hypot(x - last[0], y - last[1]) < minGap) return;
    out += `${last ? "L" : "M"}${round(x)},${round(y)}`;
    last = [x, y];
  });
  return `${out}Z`;
}
const polygonsPath = (polygons, minGap) => polygons.map(polygon => polygon.map(ring => ringPath(ring, minGap)).join("")).join("");
const geometryPolygons = geometry => (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates);

// ---- Land ice (drawn at its present extent) --------------------------------
const landIce = ["ne_50m_glaciated_areas.geojson", "ne_50m_antarctic_ice_shelves_polys.geojson"]
  .flatMap(file => read(file).features).map(({ geometry }) => polygonsPath(geometryPolygons(geometry), 0.4)).join("");

// ---- Sea ice ---------------------------------------------------------------
const ice = read("sea-ice-grid.json");
const lonStep = ice.lons[1] - ice.lons[0];
function iceEdge(grid, lats) {
  const latStep = lats[1] - lats[0];
  // Pad with an ice-free ring so every shape closes, then contour at the edge threshold.
  const columns = ice.lons.length + 2;
  const rows = lats.length + 2;
  const values = new Float64Array(columns * rows);
  const poleRow = Math.abs(lats[0]) > Math.abs(lats[lats.length - 1]) ? 0 : lats.length - 1;
  for (let row = 0; row < lats.length; row++) for (let column = 0; column < ice.lons.length; column++) values[(row + 1) * columns + column + 1] = grid[row][column];
  // Repeat the edge cells outward so ice that reaches the pole or the date line is not cut short of it.
  for (let row = 1; row <= lats.length; row++) { values[row * columns] = values[row * columns + 1]; values[row * columns + columns - 1] = values[row * columns + columns - 2]; }
  const from = (poleRow + 1) * columns;
  const to = (poleRow === 0 ? 0 : rows - 1) * columns;
  for (let column = 0; column < columns; column++) values[to + column] = values[from + column];
  const [shape] = contours().size([columns, rows]).thresholds([ICE_EDGE])(values);
  const toLonLat = ([x, y]) => [ice.lons[0] + (x - 1.5) * lonStep, lats[0] + (y - 1.5) * latStep];
  return polygonsPath(shape.coordinates.map(polygon => polygon.map(ring => ring.map(toLonLat))), 0.5);
}
const years = Array.from({ length: ice.lastYear - ice.firstYear + 1 }, (_, i) => ice.firstYear + i);
const seaIce = {};
for (const [layer, grids] of Object.entries(ice.layers)) {
  const lats = ice.lats[layer.split("_")[0]];
  seaIce[layer] = years.map((_, i) => iceEdge(grids[i], lats));
}

// ---- Flooding --------------------------------------------------------------
const flood = read("flood-rings.json");
// Elevations are whole metres, so neighbouring periods can share a shape: store each once.
const floodShapes = [];
const floodSteps = flood.levels.map(level => {
  const d = level.rings.map(ring => ringPath(ring, 0.3)).join("");
  if (!floodShapes.includes(d)) floodShapes.push(d);
  return floodShapes.indexOf(d);
});

writeFileSync("data/flood.json", JSON.stringify({
  firstYear: flood.levels[0].year,
  step: flood.levels[1].year - flood.levels[0].year,
  steps: floodSteps,
  shapes: floodShapes,
}));
writeFileSync("data/world-map.json", JSON.stringify({
  width: WIDTH,
  height,
  land: path(feature(world, world.objects.land)),
  borders: path(mesh(world, world.objects.countries, (a, b) => a !== b)),
  landIce,
}));
writeFileSync("data/sea-ice.json", JSON.stringify({
  scenario: { ssp370: "SSP3-7.0", ssp585: "SSP5-8.5" }[ice.scenario] ?? ice.scenario,
  models: ice.models.length,
  firstYear: ice.firstYear,
  ...seaIce,
}));
console.log(`${ice.models.length} models, ${years.length} years, map ${WIDTH}x${height}`);
console.log("flood steps", floodSteps.join(" "), "shape sizes", floodShapes.map(d => d.length).join(" "));
for (const [layer, paths] of Object.entries(seaIce)) console.log(layer, "path sizes", [0, 10, 20, 30, 40].map(i => paths[i].length).join(" "));
