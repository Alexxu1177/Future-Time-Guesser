import { geoAlbers } from "d3-geo";
import map from "../data/us-map.json";

export type Place = { lat: number; lon: number };

// The same projection scripts/build-map-data.mjs drew the map with.
const projection = geoAlbers().scale(map.scale).translate(map.translate as [number, number]);
const inFrame = ([x, y]: [number, number]) => x >= 0 && x <= map.width && y >= 0 && y <= map.height;

/** Map position of a place. */
export function project({ lat, lon }: Place): [number, number] {
  return projection([lon, lat]) as [number, number];
}

/** Whether the map shows this place. It covers the lower 48 states and their surroundings. */
export function onMap(place: Place) {
  return inFrame(project(place));
}

/** Map coordinates back to a place, or null when the point is outside the map. */
export function unproject(x: number, y: number): Place | null {
  const inverted = inFrame([x, y]) && projection.invert?.([x, y]);
  if (!inverted) return null;
  const [lon, lat] = inverted;
  return Number.isFinite(lon) && Number.isFinite(lat) ? { lat, lon } : null;
}

export function distanceKm(a: Place, b: Place) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(b.lat - a.lat);
  const dLon = radians(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function describePlace({ lat, lon }: Place) {
  return `${Math.abs(lat).toFixed(0)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(0)}°${lon >= 0 ? "E" : "W"}`;
}
