# Future Time Guesser

A local, five-scenario game built with Next.js App Router, React, TypeScript and Tailwind CSS. Slide to the year you think each pictured future happens, score up to 1,000 points per scenario for how close you get, then play again.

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

Run `npm run typecheck` and `npm run build` with the dev server stopped. Use `npm start` to serve the completed build locally. To smoke-test the game, start a session, slide to a year and submit it for each of the five scenarios, verify the five years and points on the results screen, then play again. Check keyboard navigation and a narrow browser window.

## Project structure and design status

- `app/page.tsx` handles the start screen, year selection, session results and replay. Session state resets on refresh.
- `data/scenarios.ts` holds the allowed years, scenario descriptions and answer years for the five team-provided images. Players receive feedback after each guess and a per-scenario breakdown at the end.
- `public/images/` contains all five photos. Replace a photo and its caption and alt text together.
- `app/layout.tsx` and `app/globals.css` define the English document, metadata and responsive layout.
