# Future Time Guesser

A local, five-scenario game built with Next.js App Router, React, TypeScript and Tailwind CSS. For each pictured future, slide to the year you think it happens and drop a pin on the world map where you think it is. You score up to 1,000 points for the year and 1,000 for the place, then play again. As a background detail, the map’s sea ice and low-lying coasts change with the year on the slider. It is designed for desktop browsers.

## Run locally

Install Git and Node.js 24 LTS (including npm). If you use nvm on macOS or Linux, run `nvm install` in the checkout. With nvm-windows use `nvm install 24` and `nvm use 24`.

These commands work in Windows PowerShell, macOS Terminal (zsh), and Linux bash. The explicit checkout folder keeps its capitalization consistent on case-sensitive systems.

```
git clone https://github.com/Alexxu1177/Future-Time-Guesser.git future-time-guesser
cd future-time-guesser
npm ci
npm run dev
```

Open http://localhost:3000. Keep the terminal open while playing. Press Ctrl+C to stop. If port 3000 is occupied, stop the other process and retry. If PowerShell blocks npm.ps1, use `npm.cmd ci` and `npm.cmd run dev` in that terminal.

Installation needs internet access. The game serves its images, scenario data and styles locally. It requires no account, API key, environment file or database.

## Team checks

Run `npm run typecheck` and `npm run build` with the dev server stopped. Use `npm start` to serve the completed build locally. To smoke-test the game, start a session, slide to a year, drop a pin on the map and submit for each of the five scenarios, verify the years, places and points on the results screen, then play again. Check keyboard navigation: the slider and the map both take arrow keys.

## Project structure and design status

- `app/page.tsx` handles the start screen, year selection, session results and replay. Session state resets on refresh.
- `data/scenarios.ts` holds the year range, scenario descriptions, answer years and answer locations for the five team-provided images. The locations are placeholders until the team assigns real ones. Players receive feedback after each guess and a per-scenario breakdown at the end.
- `app/world-map.tsx` draws the map as an SVG with pan, zoom and pin dropping. `lib/geo.ts` converts between map positions and latitude/longitude and measures distances.
- `data/world-map.json`, `data/sea-ice.json` and `data/flood.json` are generated files; see "Map data" below.
- `public/images/` contains all five photos. Replace a photo and its caption and alt text together.
- `app/layout.tsx` and `app/globals.css` define the English document, metadata and responsive layout.

## Map data

The map is self-hosted: no tile server, API key or network request at play time.

- Coastlines, borders, ice sheets and glaciers are from [Natural Earth](https://www.naturalearthdata.com/) at 1:50m (public domain). Land ice is drawn at its present extent.
- Sea ice is the projected ice edge (15% concentration) from CMIP6 climate models under the high-emissions SSP3-7.0 scenario: the median of 34 models, as a 20-year average around each year from 2030 to 2070. It shows the ice left at the end of summer and the ice reached at the end of winter in each hemisphere. CMIP6 model output is licensed CC BY 4.0 and was read from the public [Pangeo / Google Cloud copy](https://pangeo-data.github.io/pangeo-cmip6-cloud/) of the archive.
- Coastal flooding is deliberately exaggerated. Projected sea-level rise to 2070 is a few tenths of a metre, far too small to see on a world map, so the map raises the sea by 20 times the IPCC AR6 projection for SSP3-7.0 (about 2 m in 2030 and 7.5 m in 2070) and floods ocean-connected land below that level. It changes in five-year steps, uses a coarse elevation model ([Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), about 5 km per cell) and is a visual detail, not a flood forecast. The factor is set at the top of `scripts/fetch-flood.py`.
- The map uses a plain longitude/latitude grid so the polar seas are tall enough to see. That stretches polar areas sideways, so the ice looks larger than its true area.

To regenerate the data files, run `python scripts/fetch-sea-ice.py inputs/sea-ice-grid.json` and `python scripts/fetch-flood.py inputs/flood-rings.json`, download the two Natural Earth files named at the top of `scripts/build-map-data.mjs` into `inputs/`, then run `node scripts/build-map-data.mjs inputs`. The emissions scenario is set at the top of the sea-ice script.
