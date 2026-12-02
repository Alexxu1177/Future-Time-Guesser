# Future Time Guesser

A local, five-scenario game built with Next.js App Router, React, TypeScript and Tailwind CSS. For each pictured future, slide to the year you think it happens and drop a pin on a map of the United States where you think it is. You score up to 1,000 points for the year and 1,000 for the place, then play again. As a background detail, the map’s low-lying coasts flood as the year on the slider advances. It is designed for desktop browsers.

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
- `data/us-map.json` and `data/flood.json` are generated files; see "Map data" below.
- `public/images/` contains all five photos. Replace a photo and its caption and alt text together.
- `app/layout.tsx` and `app/globals.css` define the English document, metadata and responsive layout.

## Surveillance theatre

When the site opens it shows a "293 cookies accepted" notice and the browser asks for the camera and microphone. All of it is part of the piece, in `app/watcher.tsx`:

- The cookie notice is only text. The site sets no cookies.
- The prompts are the browser's real ones. If the visitor allows the camera, nothing appears on the page; only the browser’s own “camera in use” indicator shows.
- With the camera on, the game has a hidden sixth round. The page takes a still of the player while they submit their second guess and shows it as the last image to place. The answer is the current year and the `venue` set in `data/scenarios.ts` (where the game is being presented); while `venue` is unset that round scores the year only. The page never asks for the visitor’s location.
- Nothing is recorded to disk, stored or sent anywhere. The still lives in the page's memory and is gone when the tab closes. Declining any prompt just leaves that part out.
- Browsers only offer the prompts on secure pages (the Pages site and `localhost` both count).

## Map data

The map is self-hosted: no tile server, API key or network request at play time. It covers the lower 48 states and D.C. only, so scenario locations must be inside that area. Alaska and Hawaii are left out because the usual way of showing them, shrunk and moved into a corner, makes distances on the map misleading.

- The coastline and state borders are from the US Census Bureau via the `us-atlas` package (public domain).
- Coastal flooding is deliberately exaggerated. Projected sea-level rise to 2070 is a few tenths of a metre, far too small to see on a national map, so the map raises the sea by 20 times the IPCC AR6 projection for SSP3-7.0 (about 2 m in 2030 and 7.5 m in 2070) and floods ocean-connected land below that level. It changes in five-year steps, uses elevation from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) at about 1 km per cell, and is a visual detail, not a flood forecast. The factor is set at the top of `scripts/fetch-flood.py`.

To regenerate the data files, run `python scripts/fetch-flood.py inputs/flood-rings.json`, then `node scripts/build-map-data.mjs inputs`.
