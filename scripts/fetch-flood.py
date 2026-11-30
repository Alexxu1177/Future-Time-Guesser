"""Work out which low-lying land the map shows as flooded in each period.

THE FLOODING IS DELIBERATELY EXAGGERATED. Projected sea-level rise to 2070 is a few
tenths of a metre, which cannot be seen on a world map, and the coarse elevation model
used here reads a few metres high along built-up and forested coasts. So the sea is
raised by EXAGGERATION times the projection, which is enough for low-lying coasts to
visibly go under by 2070 once the map is zoomed in. It is a visual detail, not a flood
forecast.

Sea level: a curve through the IPCC AR6 WG1 (Table 9.9) median projections for SSP3-7.0,
0.22 m in 2050 and 0.68 m in 2100 relative to 1995-2014.
Elevation: Terrain Tiles on AWS (https://registry.opendata.aws/terrain-tiles/), zoom 5,
about 5 km per cell. Land floods when it is at or below the raised sea level and
connected to the ocean (so inland basins such as the Caspian shore stay dry).

Usage:  pip install numpy scipy pillow contourpy
        python scripts/fetch-flood.py <output.json> [cache folder]
"""
import json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from contourpy import contour_generator
from PIL import Image
from scipy import ndimage

EXAGGERATION = 20
YEARS = range(2030, 2071, 5)
ZOOM = 5
MIN_CELLS = 40   # Ignore flooded patches smaller than this (roughly 1,000 km2).
TILES = "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png"

def sea_level_rise(year):
    """Metres above the 1995-2014 mean: a quadratic through 0 in 2005, 0.22 in 2050, 0.68 in 2100."""
    t = year - 2005
    return 0.002847 * t + 4.539e-5 * t * t

def elevation(cache):
    count = 2 ** ZOOM
    def tile(xy):
        x, y = xy
        file = os.path.join(cache, f"{ZOOM}_{x}_{y}.png")
        if not os.path.exists(file):
            urllib.request.urlretrieve(TILES.format(z=ZOOM, x=x, y=y), file)
        rgb = np.asarray(Image.open(file).convert("RGB"), dtype=np.float32)
        return x, y, rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
    grid = np.empty((count * 256, count * 256), np.float32)
    with ThreadPoolExecutor(16) as pool:
        for x, y, values in pool.map(tile, [(x, y) for x in range(count) for y in range(count)]):
            grid[y * 256:(y + 1) * 256, x * 256:(x + 1) * 256] = values
    return grid

def main():
    output = sys.argv[1]
    cache = sys.argv[2] if len(sys.argv) > 2 else "flood-cache"
    os.makedirs(cache, exist_ok=True)
    height = elevation(cache)
    size = height.shape[0]
    labels, _ = ndimage.label(height <= 0)
    counts = np.bincount(labels.ravel()); counts[0] = 0
    ocean = labels == counts.argmax()

    def lon_lat(points):  # Web-Mercator pixel positions -> degrees.
        lon = (points[:, 0] + 0.5) / size * 360 - 180
        lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (points[:, 1] + 0.5) / size))))
        return np.round(np.stack([lon, lat], axis=1), 3).tolist()

    levels = []
    for year in YEARS:
        metres = EXAGGERATION * sea_level_rise(year)
        labels, _ = ndimage.label(height <= metres)
        flooded = np.isin(labels, np.unique(labels[ocean])) & ~ocean
        labels, _ = ndimage.label(flooded)
        counts = np.bincount(labels.ravel()); counts[0] = 0
        flooded = (counts >= MIN_CELLS)[labels]
        # Reach a little way out to sea so the shape fully covers the map's own coastline.
        flooded |= ndimage.binary_dilation(flooded, iterations=2) & (height <= 0)
        smooth = ndimage.gaussian_filter(flooded.astype(np.float32), 0.7)
        rings = [lon_lat(line) for line in contour_generator(z=smooth).lines(0.5) if len(line) >= 4]
        levels.append({"year": year, "metres": round(metres, 2), "rings": rings})
        print(year, f"{metres:.2f} m", f"{int(flooded.sum())} cells", f"{len(rings)} shapes", flush=True)
    with open(output, "w") as file:
        json.dump({"exaggeration": EXAGGERATION, "levels": levels}, file, separators=(",", ":"))

if __name__ == "__main__":
    main()
