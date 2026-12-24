import Lenis from 'lenis'

let lenis = null
let rafId = 0

export function initLenis() {
  if (lenis) return lenis
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: !reduce,
    touchMultiplier: 1.4,
  })
  const raf = (time) => {
    lenis?.raf(time)
    rafId = requestAnimationFrame(raf)
  }
  rafId = requestAnimationFrame(raf)
  return lenis
}

export function destroyLenis() {
  cancelAnimationFrame(rafId)
  lenis?.destroy()
  lenis = null
}

export const getLenis = () => lenis

/**
 * Document Y of an element's in-flow position. Sticky ancestors (the stacking
 * work cards) report wherever they're currently stuck, so measure with them
 * briefly un-stuck — synchronous, so nothing ever paints in that state.
 */
export function staticTop(el) {
  const stuck = []
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (getComputedStyle(n).position === 'sticky') {
      stuck.push([n, n.style.position])
      n.style.position = 'static'
    }
  }
  // measure the (untransformed) sticky wrapper itself — the card inside may be scaled down
  const anchor = stuck.length ? stuck[0][0] : el
  const top = anchor.getBoundingClientRect().top + window.scrollY
  stuck.forEach(([n, v]) => (n.style.position = v))
  return top
}

/** Glides to a section ('#work'), or to the top of the page (0). */
export function scrollToTarget(target) {
  const el = document.querySelector(target || '#top')
  const y = target && el ? staticTop(el) : 0
  const immediate = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (lenis) lenis.scrollTo(y, { duration: 1.6, immediate })
  else window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' })
  // the keyboard goes along, as with an ordinary link: Tab carries on from there
  if (el) {
    el.tabIndex = -1
    el.focus({ preventScroll: true })
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true })
  }
}

/** For a dialog's keydown: Tab goes round the things inside it instead of leaving. */
export function trapTab(e, dialog) {
  const items = [...dialog.querySelectorAll('a[href], button, input')]
  const at = items.indexOf(document.activeElement)
  const next = items[at + (e.shiftKey ? -1 : 1)]
  if (at >= 0 && next) return
  e.preventDefault()
  items.at(e.shiftKey ? -1 : 0).focus()
}

export const stopScroll = () => lenis?.stop()
export const startScroll = () => lenis?.start()
