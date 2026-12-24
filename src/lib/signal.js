import { useSyncExternalStore } from 'react'
import baked from '../data/signal.json'
import { LIVE_URL, stampOf, validSignal } from './signal-check'

/**
 * Git stats behind the Signal section, hero, ticker, journey track and footer.
 *
 * The build ships a snapshot (src/data/signal.json). On load we also fetch the copy that
 * scripts/publish-stats.mjs keeps current on the repo's `stats` branch, and swap it in
 * when it's newer, so new commits show up without a code change or a redeploy.
 * Offline, blocked or malformed: the snapshot stays. (The build refuses a malformed snapshot.)
 */
const derive = (s) => ({
  ...s,
  repos: s.reposWork + s.reposPersonal,
  peakHour: s.hours.indexOf(Math.max(...s.hours)),
})

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** '2026-11-25' (or its timestamp) → '25 Nov 2026' */
export const fmtDay = (day) => {
  const d = new Date(day)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}
/** '2026-11-25' → 'November 2026' */
export const fmtMonth = (iso) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

let current = derive(baked)
const subs = new Set()
const subscribe = (fn) => {
  subs.add(fn)
  return () => subs.delete(fn)
}
const snapshot = () => current

/** The freshest stats we have; re-renders when newer ones arrive. */
export function useSignal() {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

let started = false
/** Fetch the published stats once. Call as early as possible (main.jsx). */
export function syncSignal() {
  if (started || typeof fetch !== 'function') return
  started = true
  fetch(LIVE_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((s) => {
      if (!validSignal(s) || stampOf(s) <= stampOf(current)) return
      current = derive(s)
      subs.forEach((fn) => fn())
    })
    .catch(() => {})
}
