"""Download projected sea-ice concentration from the public CMIP6 cloud archive.

Writes a small lon/lat grid file that scripts/build-map-data.mjs turns into map shapes.

Source: CMIP6 ScenarioMIP monthly sea-ice concentration (`siconc`, table SImon), one run
per model, read from the Pangeo / Google Cloud copy of the archive
(https://storage.googleapis.com/cmip6). CMIP6 model output is licensed CC BY 4.0.

For every year 2030-2070 the value is the 20-year mean around that year (2021-2040 for
2030, and so on), then the median across models, on a 1 x 2 degree grid poleward of 40
degrees, taking the nearest ocean cell of each model. "min" is the late-summer month and "max" the late-winter month of each hemisphere.

Usage:  pip install xarray zarr fsspec aiohttp requests pandas scipy cftime
        python scripts/fetch-sea-ice.py <output.json> [cache folder]
"""
import json, os, sys, traceback
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd, xarray as xr
from scipy.spatial import cKDTree

SCENARIO = "ssp370"
FIRST_YEAR, LAST_YEAR, WINDOW = 2030, 2070, (-9, 10)
MONTHS = (2, 3, 9)
LAYERS = {"north_min": ("north", 9), "north_max": ("north", 3), "south_min": ("south", 2), "south_max": ("south", 9)}
MAX_CELLS = 450_000  # Skip the very high resolution ocean grids.
CATALOG = "https://storage.googleapis.com/cmip6/pangeo-cmip6.csv"

LATS = {"north": np.arange(40.5, 90, 1.0), "south": np.arange(-89.5, -40, 1.0)}
LONS = np.arange(-179.0, 180, 2.0)

def unit(lat, lon):
    lat, lon = np.radians(lat), np.radians(lon)
    return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], axis=-1)

def coords(ds):
    for lat_name, lon_name in (("lat", "lon"), ("latitude", "longitude"), ("nav_lat", "nav_lon")):
        if lat_name in ds.variables and lon_name in ds.variables:
            lat, lon = ds[lat_name].values, ds[lon_name].values
            if lat.ndim == 1:
                lon, lat = np.meshgrid(lon, lat)
            return lat, lon
    raise ValueError(f"no lat/lon in {list(ds.variables)}")

def one_model(row, cache):
    name = row.source_id
    cached = os.path.join(cache, f"{name}.npz")
    if os.path.exists(cached):
        return name, dict(np.load(cached))
    url = row.zstore.replace("gs://", "https://storage.googleapis.com/")
    ds = xr.open_zarr(url, consolidated=True, decode_times=xr.coders.CFDatetimeCoder(use_cftime=True), chunks=None)
    ice = ds["siconc"]
    lat, lon = coords(ds)
    if lat.size > MAX_CELLS:
        raise ValueError(f"grid too large ({lat.size} cells)")
    years, months = ice.time.dt.year.values, ice.time.dt.month.values
    first, last = FIRST_YEAR + WINDOW[0], LAST_YEAR + WINDOW[1]
    # Only ocean cells take part, so each target point (including ones the map draws as
    # land) takes the nearest ocean value and the ice meets the drawn coastline cleanly.
    sample = ice.isel(time=0).values
    ok = np.isfinite(lat) & np.isfinite(lon) & (np.abs(lat) <= 90) & np.isfinite(sample) & (np.abs(sample) < 1e3)
    tree = cKDTree(unit(lat[ok], lon[ok]))
    index = {}
    for hemisphere, lats in LATS.items():
        target_lon, target_lat = np.meshgrid(LONS, lats)
        index[hemisphere] = tree.query(unit(target_lat, target_lon).reshape(-1, 3))[1].reshape(target_lat.shape)
    series = {}
    for month in MONTHS:
        picks = np.where((months == month) & (years >= first) & (years <= last))[0]
        if len(picks) != last - first + 1:
            raise ValueError(f"month {month}: {len(picks)} of {last - first + 1} years")
        values = ice.isel(time=picks).values.reshape(len(picks), -1)[:, ok.ravel()]
        series[month] = np.nan_to_num(np.where(np.abs(values) > 1e3, 0, values))
    if max(v.max() for v in series.values()) <= 1.5:  # Stored as a fraction, not a percentage.
        series = {month: v * 100 for month, v in series.items()}
    span = WINDOW[1] - WINDOW[0] + 1
    out = {}
    for layer, (hemisphere, month) in LAYERS.items():
        grid = series[month][:, index[hemisphere]]  # (years, lat, lon)
        running = np.cumsum(np.concatenate([np.zeros((1,) + grid.shape[1:]), grid]), axis=0)
        out[layer] = ((running[span:] - running[:-span]) / span).astype(np.float32)
    np.savez_compressed(cached, **out)
    return name, out

def main():
    output = sys.argv[1]
    cache = sys.argv[2] if len(sys.argv) > 2 else "sea-ice-cache"
    os.makedirs(cache, exist_ok=True)
    catalog_file = os.path.join(cache, "catalog.csv")
    catalog = pd.read_csv(catalog_file if os.path.exists(catalog_file) else CATALOG)
    runs = catalog[(catalog.variable_id == "siconc") & (catalog.table_id == "SImon") & (catalog.experiment_id == SCENARIO)]
    # One run per model: the lowest-numbered member, on the regridded copy when the model offers one.
    runs = runs.assign(regridded=runs.grid_label != "gn",
                       member=runs.member_id.str.extract(r"r(\d+)i")[0].astype(int)).sort_values(
        ["source_id", "regridded", "member", "member_id", "version"], ascending=[True, False, True, True, False])
    runs = runs.drop_duplicates("source_id")

    def attempt(row):
        try:
            result = one_model(row, cache)
            print("ok  ", row.source_id, row.member_id, flush=True)
            return result
        except Exception as error:
            print("skip", row.source_id, row.member_id, type(error).__name__, str(error)[:120], flush=True)
            return None

    with ThreadPoolExecutor(8) as pool:
        models = dict(filter(None, pool.map(attempt, [row for row in runs.itertuples()])))
    layers = {layer: np.median(np.stack([m[layer] for m in models.values()]), axis=0) for layer in LAYERS}
    with open(output, "w") as file:
        json.dump({
            "scenario": SCENARIO, "models": sorted(models), "firstYear": FIRST_YEAR, "lastYear": LAST_YEAR,
            "lons": LONS.tolist(), "lats": {k: v.tolist() for k, v in LATS.items()},
            "layers": {layer: np.rint(values).astype(int).tolist() for layer, values in layers.items()},
        }, file, separators=(",", ":"))
    print(f"{len(models)} models -> {output}")

if __name__ == "__main__":
    try:
        main()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
