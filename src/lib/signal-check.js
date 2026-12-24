/**
 * What the page, the build and the stats scripts must agree on about signal.json.
 * No imports, so plain Node can load it too.
 */

/** Where scripts/publish-stats.mjs publishes it. */
export const LIVE_URL = 'https://raw.githubusercontent.com/manisharai01/myportfolio/stats/signal.json'

const day = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))
const count = (n) => Number.isInteger(n) && n >= 0
const counts = (a, len) => Array.isArray(a) && (len ? a.length === len : a.length > 0) && a.every(count)
const share = (n) => typeof n === 'number' && n >= 0 && n <= 1

/** Is it complete, with every field the page reads? */
export function validSignal(s) {
  return (
    !!s &&
    [s.start, s.first, s.last, s.generated].every(day) &&
    (s.updatedAt === undefined || (typeof s.updatedAt === 'string' && !Number.isNaN(Date.parse(s.updatedAt)))) &&
    [s.commits, s.nonMerge, s.merges, s.workCommits, s.reposWork, s.reposPersonal, s.activeDays, s.bestStreak].every(count) &&
    s.commits > 0 &&
    counts(s.series) &&
    counts(s.hours, 24) &&
    counts(s.dows, 7) &&
    Array.isArray(s.langs) &&
    s.langs.every((l) => !!l && typeof l.name === 'string' && share(l.share)) &&
    share(s.outsideShare) &&
    share(s.weekendShare)
  )
}

/** When these stats were made, for telling which copy is newer. */
export const stampOf = (s) => Date.parse(s.updatedAt ?? s.generated)
