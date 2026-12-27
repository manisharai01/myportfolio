# Portfolio 

**From the socket to the screen.** A hand-built portfolio for a full-stack engineer who works on
real-time systems, mobile apps and the backends underneath them.

Live: https://manisharai01.github.io/myportfolio/

## What's in it:

- **Live contour-field hero.** A raw WebGL2 fragment shader (no libraries) draws a topographic noise map.
  The cursor bends it into a glowing gravity well. The shader adapts its resolution to the device,
  freezes on a still frame for software renderers, and renders once for reduced-motion users.
- **Kinetic name.** A variable font (Anybody, `wdth` 50–150). Letters near the pointer stretch while
  the rest of the line compresses to compensate, so the layout never jumps.
- **Real screens, not mock-ups.** Projects show pictures of the real apps, taken with made-up data. A click
  or tap opens them large.
- **Stacking project cards at every screen size.** Each card publishes its height, and CSS pins it
  with `top: min(deck offset, 100svh − height)`. Short cards stick like a deck; tall cards stick by
  their bottom edge once read. The next card always slides over, and nothing is ever clipped.
- **Signal.** A commit heatmap, a 24-hour commit clock and a language mix, all generated from real
  `git log` data and kept current automatically.
- **Journey as release notes.** Roles ship as versions (v0.0 → v1.0) in a pinned, scroll-stepped
  stage:
  - an odometer version number
  - a ghost codename in the background
  - a typed `git` command
  - a changelog for each role
  - a real monthly-commit track with a moving playhead

  Screens that can't fit the stage get a designed list instead.
- **Halftone portrait.** Ink dots on paper that scatter away from the cursor.
- **Extras:**
  - `Ctrl/⌘ + K` command palette
  - custom cursor
  - Lenis smooth scroll
  - stacking project cards
  - self-hosted variable fonts
  - JSON-LD / Open Graph metadata
  - a full reduced-motion path

## Run locally

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview
npm run check     # lint, tests, build, then the built page in your installed Chrome or Edge
```

The built page may only load its own files and the published stats. To use another site's script, image,
font or API, allow it in `vite.config.js` (`contentSecurityPolicy`), or browsers will block it.

Pushing to `master` deploys to GitHub Pages via `.github/workflows/static.yml`, but only if the same
checks pass. Pull requests run them too, without deploying.

## Editing content

All copy lives in **`src/data/content.js`**:

| Section | Constant |
|---|---|
| Profile and links | `PROFILE` |
| Case studies | `WORK` |
| Engineering stories | `HARD` |
| Smaller projects | `ALSO` |
| Experience | `RELEASES` |
| Skills | `toolbelt` |
| Side projects | `LAB` |
| Ticker | `ticker` |

In `WORK`, `ALSO` and `LAB`, keep live work first and anything not launched last: a test checks the order.
The résumé buttons serve `src/assets/resume/Manisha-Rai-Resume.pdf`. Anyone can download it, so leave out your phone number.
Pictures go in `src/assets/shots`, each in two sizes (see `src/components/Shots.jsx`).

Components only render it. Figures from git (commits, repositories, streaks, language shares) are live, so
they aren't typed there. The ticker's pull request and test counts can't come from git: when you update
one, update the month in its `asOf` too.

## Git stats (they update themselves)

`signal.json` contains only aggregates: daily counts, hours, weekdays and language shares.
No repository names, commit messages or paths are included.

1. **Collect.** Once a day, GitHub Actions (`.github/workflows/stats.yml`) reads your repos with
   read-only `git log`. No PC has to be on.
2. **Publish.** If the numbers changed, just `signal.json` is pushed to the `stats` branch.
3. **Show.** On load, the page fetches `signal.json` from the `stats` branch and swaps it in if it
   is newer than the bundled copy (`src/lib/signal.js`). Offline, it keeps the bundled copy. Each
   Pages build also bakes in the latest published copy (`scripts/bake-stats.mjs`).

### One-time setup

1. **Create one read-only token per owner.** A fine-grained token covers a single account or
   organisation, so make one for each owner of the repos you count:
   - **Your own account:** [start here](https://github.com/settings/personal-access-tokens/new?name=portfolio-git-stats&contents=read&user_events=read).
     It needs **Contents: Read-only**, plus the account permission **Events: Read-only**, which lets
     the job notice new repos.
   - **Each organisation:** [start here](https://github.com/settings/personal-access-tokens/new?name=portfolio-git-stats-org&contents=read)
     and pick it under **Resource owner**. It needs only **Contents: Read-only**. The organisation may
     have to approve the token first.
   - Under **Repository access**, choose **Only select repositories** and pick the ones to count.
   - Pick an expiry. When a token runs out, the job fails and emails you; make a new one and update
     the secret.
2. **Build the repo list.** On your PC, run `npm run stats:cloud-config`. It writes
   `.signal/STATS_CONFIG.json` (git-ignored) and copies the same JSON to your clipboard. It's one
   12,000-character line, so paste from the clipboard rather than selecting it in an editor.
3. **Add the secrets.** Go to
   [Settings → Secrets and variables → Actions](https://github.com/manisharai01/myportfolio/settings/secrets/actions)
   and click **New repository secret** for each:
   - `STATS_TOKENS`: the tokens as JSON, by owner:
     `{"your-account": "github_pat_…", "some-org": "github_pat_…"}`
   - `STATS_CONFIG`: paste from the clipboard (step 2).
   - `STATS_TOKEN` (avoid if you can): one classic token with the `repo` scope, used only for owners
     that aren't in `STATS_TOKENS`. You need it where fine-grained tokens don't work: repos you can
     reach only as an outside collaborator, or organisations that block them. The job only reads with
     it, but **the token itself can change every repo your account can write to**, so give it a short
     expiry and delete it when nothing needs it.

   If a run fails, its error says what's wrong (a paste cut off, two secrets swapped, a token
   expired) without printing anything private.
4. **Run it once.** Open
   [Actions → Refresh git stats](https://github.com/manisharai01/myportfolio/actions/workflows/stats.yml)
   and click **Run workflow**. Each run clones everything from scratch, which takes a minute or two.
   Nothing is kept between runs.

**New repos show up by themselves, but only for a while.** `STATS_CONFIG` is a snapshot of your repos
from the day you built it. On every run the job also checks your GitHub activity for repos you've
pushed to since, then reads those too. Two limits:
- A private repo only counts once its owner's token covers it, so add new ones to the token.
- GitHub's activity only goes back 30 days, so a repo that isn't in `STATS_CONFIG` drops out of the
  totals about a month after your last push there.

Re-run step 2 and update `STATS_CONFIG`:
- when a run warns that some repos aren't in it (the warning says how many, not which)
- to change what counts

For example, after you add a folder to `exclude` in `scripts/stats.config.json`, the rebuilt secret
lists that repo under `skip` and the job leaves it out even when you push to it.

**A commit counts if its email address is in `emails`** in `scripts/stats.config.json`. Your name alone
isn't enough, because someone else can have it. If a run says that some commits have your name but
another address, and the address is yours, add it to `emails` and re-run step 2.

How the secrets are used:
- **No npm packages in the job.** The tokens are only used by a job that installs nothing from npm.
- **Reading and publishing are separate jobs.** The one with the tokens can't write to this repo. It
  hands over `signal.json`, and a second job without the tokens pushes it.
- **The job only reads.** It clones your repos and asks GitHub's API who you are, what you've
  pushed to recently and when your repos were created. Each token is sent only for its own owner's
  repos.
- **The logs name repos only by number.** The repo is public, so its Actions logs are too.
  `.signal/cloud-repos.txt` on your PC says which number is which. Repos found from your activity
  show up as "new repo #1" and so on.
- **Commits GitHub can't see are carried in `STATS_CONFIG` as totals.** These are branches deleted on
  GitHub, unpushed work and repos that aren't on GitHub, so the site matches what your PC counts.

### On your PC

The same pipeline can run on your PC. Once GitHub Actions publishes, the PC task stands down on its
own.

| Command | What it does |
|---|---|
| `npm run stats:cloud-config` | Build the `STATS_CONFIG` secret from the repos on this PC |
| `npm run stats:schedule` | Publish hourly from this PC via Windows Task Scheduler |
| `npm run stats:unschedule` | Remove that scheduled task |
| `npm run stats:publish` | Publish from this PC now; add `-- --dry-run` to only compare |
| `npm run stats` | Regenerate the bundled copy, `src/data/signal.json` |
| `npm run stats:bake` | Copy the published stats into `src/data/signal.json` |

The PC task logs each run to `.signal/refresh.log`. If the commit count suddenly drops by more than
10%, publishing is refused, because that usually means a repo went missing. Run the publisher once
with `--force` if the drop is real.

### Tech Stack 

- React 18 + Vite 6
- Framer Motion and Lenis
- Raw WebGL2
- Fonts from Fontsource: Anybody, Hanken Grotesk, Martian Mono, Fraunces
