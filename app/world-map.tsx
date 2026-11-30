"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import world from "../data/world-map.json";
import seaIce from "../data/sea-ice.json";
import { describePlace, project, unproject, type Place } from "../lib/geo";

export type Mark = { guess: Place; answer: Place; label: string };
type View = { k: number; x: number; y: number };

const maxZoom = 12;
const home: View = { k: 1, x: 0, y: 0 };

function clampView({ k, x, y }: View): View {
  const zoom = Math.max(1, Math.min(maxZoom, k));
  return {
    k: zoom,
    x: Math.max(world.width * (1 - zoom), Math.min(0, x)),
    y: Math.max(world.height * (1 - zoom), Math.min(0, y)),
  };
}

function Pin({ place, kind, zoom, label }: { place: Place; kind: "guess" | "answer"; zoom: number; label?: string }) {
  const [x, y] = project(place);
  return (
    <g className={`pin ${kind}`} transform={`translate(${x} ${y}) scale(${1 / zoom})`}>
      <circle r={6} />
      {kind === "answer" && <path d="M-2.6,0.2 L-0.8,2 L2.8,-1.8" />}
      {label && <text x={9} y={3.5}>{label}</text>}
    </g>
  );
}

// Start zoomed on the given places (used to frame a guess and its answer).
function frame(places: Place[]): View {
  if (places.length === 0) return home;
  const points = places.map(project);
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const k = Math.max(1, Math.min(5, 0.6 * Math.min(world.width / (Math.max(...xs) - Math.min(...xs) || 1), world.height / (Math.max(...ys) - Math.min(...ys) || 1))));
  const centreX = (Math.max(...xs) + Math.min(...xs)) / 2;
  const centreY = (Math.max(...ys) + Math.min(...ys)) / 2;
  return clampView({ k, x: world.width / 2 - centreX * k, y: world.height / 2 - centreY * k });
}

export default function WorldMap({ year, pin, onPin, marks = [], zoomToMarks = false }: {
  year: number;
  pin?: Place | null;
  onPin?: (place: Place) => void;
  marks?: Mark[];
  zoomToMarks?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ startX: number; startY: number; view: View; moved: boolean } | null>(null);
  const [view, setView] = useState<View>(() => (zoomToMarks ? frame(marks.flatMap(mark => [mark.guess, mark.answer])) : home));

  // Screen position -> map coordinates, undoing the SVG scaling and the current pan/zoom.
  function toMap(clientX: number, clientY: number, from: View = view) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { sx: point.x, sy: point.y, x: (point.x - from.x) / from.k, y: (point.y - from.y) / from.k };
  }

  function zoomBy(factor: number, clientX?: number, clientY?: number) {
    setView(current => {
      const at = clientX === undefined || clientY === undefined ? null : toMap(clientX, clientY, current);
      const anchor = at ? { sx: at.sx, sy: at.sy } : { sx: world.width / 2, sy: world.height / 2 };
      const k = Math.max(1, Math.min(maxZoom, current.k * factor));
      const scale = k / current.k;
      return clampView({ k, x: anchor.sx - (anchor.sx - current.x) * scale, y: anchor.sy - (anchor.sy - current.y) * scale });
    });
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startY: event.clientY, view, moved: false };
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current;
    if (!current) return;
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (Math.hypot(dx, dy) > 4) current.moved = true;
    if (current.moved) setView(clampView({ k: current.view.k, x: current.view.x + dx / matrix.a, y: current.view.y + dy / matrix.d }));
  }

  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current;
    drag.current = null;
    if (!current || current.moved || !onPin) return;
    const at = toMap(event.clientX, event.clientY);
    const place = at && unproject(at.x, at.y);
    if (place) onPin(place);
  }

  function onWheel(event: WheelEvent<SVGSVGElement>) {
    zoomBy(Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
  }

  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === "+" || event.key === "=") return zoomBy(1.5);
    if (event.key === "-") return zoomBy(1 / 1.5);
    if (event.key === "0") return setView(home);
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step || !onPin) return;
    event.preventDefault();
    // Move in map space so one press is the same distance on screen at any zoom.
    const size = (event.shiftKey ? 20 : 4) / view.k;
    const [x, y] = pin ? project(pin) : [(world.width / 2 - view.x) / view.k, (world.height / 2 - view.y) / view.k];
    const place = unproject(x + step[0] * size, y + step[1] * size) ?? (pin ? null : unproject(x, y));
    if (place) onPin(place);
  }

  // Each entry holds one outline per year, starting at seaIce.firstYear.
  const iceYear = Math.max(0, Math.min(seaIce.north_min.length - 1, year - seaIce.firstYear));

  return (
    <div className="map">
      <svg
        ref={svg}
        viewBox={`0 0 ${world.width} ${world.height}`}
        tabIndex={0}
        role="application"
        aria-label={onPin
          ? `World map with projected sea ice for ${year}. Click to drop your pin, or use the arrow keys. ${pin ? `Pin at ${describePlace(pin)}.` : "No pin yet."}`
          : `World map with projected sea ice for ${year}.`}
        className={onPin ? "pickable" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <rect className="sea" x={-50} y={-50} width={world.width + 100} height={world.height + 100} />
          {/* Sea ice goes under the land so the coastline trims it. */}
          <path className="ice winter" d={seaIce.north_max[iceYear] + seaIce.south_max[iceYear]} />
          <path className="ice summer" d={seaIce.north_min[iceYear] + seaIce.south_min[iceYear]} />
          <path className="land" d={world.land} />
          <path className="land-ice" d={world.landIce} />
          <path className="borders" d={world.borders} />
          <path className="coast" d={world.land} />
          {marks.map(mark => {
            const [x1, y1] = project(mark.guess);
            const [x2, y2] = project(mark.answer);
            return <line key={mark.label} className="miss" x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
          {marks.map(mark => <Pin key={`guess ${mark.label}`} place={mark.guess} kind="guess" zoom={view.k} />)}
          {marks.map(mark => <Pin key={`answer ${mark.label}`} place={mark.answer} kind="answer" zoom={view.k} label={mark.label} />)}
          {pin && <Pin place={pin} kind="guess" zoom={view.k} />}
        </g>
      </svg>
      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.6)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)}>−</button>
      </div>
      <div className="map-legend">
        <p><strong>{year}</strong> · projected sea ice</p>
        <ul>
          <li><i className="summer" />Left at the end of summer</li>
          <li><i className="winter" />Reached at the end of winter</li>
          <li><i className="land-ice" />Ice sheets and glaciers, as today</li>
        </ul>
        <p className="source">CMIP6 · {seaIce.scenario} · median of {seaIce.models} models</p>
        <p className="source">Coastlines: sea-level rise to 2070 is too small to show</p>
      </div>
    </div>
  );
}
