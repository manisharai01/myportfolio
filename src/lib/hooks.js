import { useEffect, useState, useSyncExternalStore } from 'react'

export function useMedia(query) {
  const subscribe = (cb) => {
    const m = window.matchMedia(query)
    m.addEventListener('change', cb)
    return () => m.removeEventListener('change', cb)
  }
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

export const useFinePointer = () => useMedia('(hover: hover) and (pointer: fine)')
export const useReducedMotionPref = () => useMedia('(prefers-reduced-motion: reduce)')

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

/** Live wall-clock time in Gurugram (IST). */
export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return fmt.format(now)
}

/** Is the element on screen, in a tab that is showing? */
export function useVisible(ref, margin = '0px') {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let near = false
    const update = () => setVisible(near && !document.hidden)
    const io = new IntersectionObserver((entries) => {
      near = entries.at(-1).isIntersecting
      update()
    }, { rootMargin: margin })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [ref, margin])
  return visible
}

/** setInterval that only ticks while `active` is true. */
export function useTicker(fn, ms, active = true) {
  useEffect(() => {
    if (!active) return
    const id = setInterval(fn, ms)
    return () => clearInterval(id)
  }, [fn, ms, active])
}

/** `${w}x${h}` of the viewport, debounced — re-run layout checks when it changes. */
export function useViewportKey(delay = 160) {
  const get = () => `${window.innerWidth}x${window.innerHeight}`
  const [key, setKey] = useState(get)
  useEffect(() => {
    let t = 0
    const on = () => {
      clearTimeout(t)
      t = setTimeout(() => setKey(get()), delay)
    }
    window.addEventListener('resize', on)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', on)
    }
  }, [delay])
  return key
}

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
