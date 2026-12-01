import { geoAlbersUsa } from "d3-geo";
import map from "../data/us-map.json";

export type Place = { lat: number; lon: number };

// The same projection scripts/build-map-data.mjs drew the map with.
const projection = geoAlbersUsa().scale(map.scale).translate(map.translate as [number, number]);

/** Map position of a place. Places the US map does not cover land far off-screen. */
export function project({ lat, lon }: Place): [number, number] {
  return projection([lon, lat]) ?? [-9999, -9999];
}

/** Whether the US map can show this place at all. */
export function onMap({ lat, lon }: Place) {
  return projection([lon, lat]) !== null;
}

/** Map coordinates back to a place, or null when the point is outside the map's coverage. */
export function unproject(x: number, y: number): Place | null {
  const inverted = projection.invert?.([x, y]);
  if (!inverted) return null;
  const [lon, lat] = inverted;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  const [backX, backY] = project({ lat, lon });
  return Math.hypot(backX - x, backY - y) < 0.5 ? { lat, lon } : null;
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
