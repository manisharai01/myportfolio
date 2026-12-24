# How to start myportfolio
Manisha Rai's personal portfolio site (React 18 + Vite 6), deployed to GitHub Pages at https://manisharai01.github.io/myportfolio/.

## One-time setup
- Node 22 + npm (the deploy workflow uses Node 22; Vite 6 needs Node 18, 20 or 22+). Check with `node --version`.
- Git (the stats scripts call `git`).
- Install dependencies:
  ```powershell
  cd C:\projects\myportfolio
  npm install
  ```
- Config: the site itself needs no `.env` or env vars.
  - Local stats scripts (`npm run stats*`) need `scripts\stats.config.json`. It is git-ignored, so it won't exist on a fresh clone. The file layout is described at the top of `scripts\collect-stats.mjs`.
  - GitHub Actions secrets for the daily stats job: `STATS_TOKENS`, `STATS_CONFIG` (setup steps: README, section "Git stats").

## Start it
```powershell
cd C:\projects\myportfolio
npm run dev
```
What you should see: Vite serves on http://localhost:5173 and opens your browser by itself (`server.open` in `vite.config.js`). Stop with `Ctrl+C`.

To change the text on the site, edit `src\data\content.js`.

## Everyday commands
| Task | Command (from C:\projects\myportfolio) |
|---|---|
| Dev server | `npm run dev` |
| Production build (to `dist\`) | `npm run build` |
| Everything the deploy checks: lint, tests, build, built page | `npm run check` (needs Chrome or Edge installed) |
| Serve the built `dist\` locally | `npm run preview` (prints its URL) |
| Deploy | `git push origin master`. `.github/workflows/static.yml` checks, builds and publishes to GitHub Pages; if a check fails, the live site stays as it was. You can also go to GitHub, Actions, "Deploy to GitHub Pages", Run workflow |
| Pull the latest published stats into `src\data\signal.json` | `npm run stats:bake` |
| Rebuild `src\data\signal.json` from your local repos | `npm run stats` |
| Publish stats from this PC (compare only) | `npm run stats:publish -- --dry-run` |
| Hourly publish from this PC / remove it | `npm run stats:schedule` / `npm run stats:unschedule` |
| Rebuild the `STATS_CONFIG` secret | `npm run stats:cloud-config` (writes `.signal\STATS_CONFIG.json` and copies it to the clipboard) |

Parts of `check` on their own: `npm run lint`, `npm test` (stats scripts), `npm run test:page` (the built page; run `npm run build` first).

## If it doesn't start
- **Port 5173 is busy** (for example, another Vite app is running). Vite moves to the next free port, so use the URL printed in the terminal.
- **`npm run stats`, `stats:publish` or `stats:cloud-config` fail on a fresh clone.** `scripts\stats.config.json` is missing; recreate it using the layout at the top of `scripts\collect-stats.mjs`. `dev` and `build` don't need it.
- **The live site's git stats stopped updating.** The daily "Refresh git stats" workflow is failing, usually because a token in `STATS_TOKENS` expired. Make a new token and update the secret (README, "Git stats").
- **`stats:publish` says "not published: commits fell…"** It refuses when the count drops by more than 10%. If the drop is real, run `npm run stats:publish -- --force`.
