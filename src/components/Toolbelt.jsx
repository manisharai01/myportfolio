import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toolbelt } from '../data/content'
import { useMedia, useVisible } from '../lib/hooks'
import { useSignal } from '../lib/signal'
import { breakLines, makeRoom } from '../lib/stretch'
import { Reveal, SectionHead } from './ui/Primitives.jsx'
import './Toolbelt.css'

// The display face's width and weight: at rest, pointed at, and as small as a neighbour may get
const REST = [92, 650]
const WIDE = [130, 860]
const SMALL = [58, 540]
const GAP = 4 // px between two words, as in the CSS
const HOLD = 90 // ms a finger stays on a word before it opens: one that scrolls the page has moved by then
const SLIP = 10 // px a finger may wander and still be tapping
const between = (a, b, t) => a.map((v, i) => +(v + (b[i] - v) * t).toFixed(1))

/** Reads each word's width in all three states. It ends at rest, so nothing moves on screen. */
function measure(box) {
  const names = [...box.querySelectorAll('.tb__name')]
  const widths = ([wdth, wght]) => {
    box.style.setProperty('--m-wdth', wdth)
    box.style.setProperty('--m-wght', wght)
    return names.map((n) => n.getBoundingClientRect().width)
  }
  box.dataset.measuring = ''
  const wide = widths(WIDE)
  const small = widths(SMALL)
  const rest = widths(REST)
  const width = [...box.querySelectorAll('.tb__cell')].map((c) => c.getBoundingClientRect().width)
  delete box.dataset.measuring
  const room = box.clientWidth
  return {
    room,
    width,
    grow: rest.map((w, i) => Math.max(0, wide[i] - w)),
    give: rest.map((w, i) => Math.max(0, w - small[i])),
    lines: breakLines(width, GAP, room),
  }
}

/**
 * A finger can't hover, so touching does the same: a word opens while the finger is still on it, and
 * sliding along opens one after another. A swipe that scrolls the page opens nothing.
 */
function useFinger(hot, setHot) {
  const touch = useRef(null) // the finger on the words: where it came down, on which word, was that open
  const lifted = useRef(-Infinity)
  const moved = (e, t) => [Math.abs(e.clientX - t.x), Math.abs(e.clientY - t.y)]

  useEffect(() => {
    const end = (e) => {
      if (e.pointerType === 'mouse' || !e.isPrimary) return
      const t = touch.current
      touch.current = null
      clearTimeout(t?.timer)
      if (e.type === 'pointercancel') return // the browser took it over to scroll
      lifted.current = e.timeStamp
      if (t && (t.slides || Math.max(...moved(e, t)) > SLIP)) return
      setHot(t && !t.open ? t.id : null) // a second tap, or one elsewhere, puts the word back
    }
    document.addEventListener('pointerup', end)
    document.addEventListener('pointercancel', end)
    return () => {
      clearTimeout(touch.current?.timer)
      document.removeEventListener('pointerup', end)
      document.removeEventListener('pointercancel', end)
    }
  }, [setHot])

  return {
    down(e, id) {
      if (e.pointerType === 'mouse' || !e.isPrimary) return
      // A touch reports to the element it began on. Let go of that, so each word it passes hears of it.
      if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId)
      touch.current = { id, open: id === hot, x: e.clientX, y: e.clientY, timer: id && setTimeout(setHot, HOLD, id) }
    },
    /** Is it sliding along the words? Up or down first is a scroll, which the browser takes over. */
    slides(e) {
      const t = touch.current
      if (!t || !e.isPrimary) return false
      const [x, y] = moved(e, t)
      if (Math.max(x, y) > SLIP) clearTimeout(t.timer)
      t.slides ||= x > SLIP && x > y
      return t.slides
    },
    /** Is this the click that browsers send after a touch? */
    clicked: (e) => e.timeStamp - lifted.current < 500,
  }
}

/**
 * One group of tools. Its words sit in real lines: when one widens, the others in that line get
 * narrower by as much, so words can't overlap and no line ever breaks differently.
 */
function Row({ g, n, hot, setHot, finger }) {
  const box = useRef(null)
  const near = useVisible(box, '400px')
  const [fit, setFit] = useState(null)
  const on = g.items.findIndex((it) => `${g.group}-${it.n}` === hot)
  const [last, setLast] = useState(0) // keeps the phone's answer readable while it fades out
  if (on >= 0 && on !== last) setLast(on)

  useEffect(() => {
    if (!near) return
    const el = box.current
    let width = 0
    let gone = false
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      setFit(measure(el))
    })
    ro.observe(el)
    document.fonts?.ready.then(() => !gone && setFit(measure(el)))
    return () => {
      gone = true
      ro.disconnect()
    }
  }, [near])

  const lines = fit?.lines ?? [g.items.map((_, i) => i)]
  const active = on < 0 ? -1 : lines.findIndex((l) => l.includes(on))
  const { widen, shrink } = fit && on >= 0 ? makeRoom({ ...fit, line: lines[active], on, gap: GAP }) : { widen: 0, shrink: 0 }

  const name = (i) => (i === undefined ? null : `${g.group}-${g.items[i].n}`)
  // Which word is at the pointer on the line *at rest*. Going by the moving words instead would make
  // them slip away from under the pointer and flicker.
  const at = (e, line) => {
    let x = e.clientX - e.currentTarget.getBoundingClientRect().left
    return line.find((k) => (x -= fit.width[k] + GAP) < 0)
  }
  const move = (e, line) => {
    if (!fit) return
    if (e.pointerType === 'mouse') setHot(name(at(e, line)))
    else if (finger.slides(e)) setHot(name(at(e, line) ?? line.at(-1))) // past the end it keeps the last word
  }
  // A finger aims at the words as they are now, so it opens the one it touches.
  const down = (e, line) => {
    const i = [...e.currentTarget.children].indexOf(e.target.closest('.tb__cell'))
    finger.down(e, name(i < 0 && fit ? at(e, line) : line[i]))
  }
  // For the keyboard and screen readers: a mouse has opened the word by pointing, a finger by touching.
  const click = (e, id) => finger.clicked(e) || setHot((h) => (h === id && !e.detail ? null : id))

  // Moves the tooltip sideways if it would leave the screen once the words have settled.
  useLayoutEffect(() => {
    const btn = box.current.querySelector('.tb__item.is-on')
    if (!fit || !btn) return
    const line = fit.lines.find((l) => l.includes(on))
    const start = line.slice(0, line.indexOf(on)).reduce((x, k) => x + fit.width[k] - shrink * fit.give[k] + GAP, box.current.getBoundingClientRect().left)
    const slash = btn.parentElement.offsetWidth - btn.offsetWidth
    const middle = start + (fit.width[on] - slash + widen * fit.grow[on]) / 2
    const half = btn.querySelector('.tb__where').offsetWidth / 2
    const right = document.documentElement.clientWidth - 12
    btn.style.setProperty('--tip-dx', `${Math.round(Math.max(12 + half - middle, Math.min(0, right - half - middle)))}px`)
  }, [on, fit, widen, shrink])

  return (
    <Reveal className="tb__row" delay={(n - 1) * 0.03}>
      <p className={`tb__group mono ${on >= 0 ? 'is-on' : ''}`}>
        <span className="tb__label" id={`tb-${n}`}>
          <span>{String(n).padStart(2, '0')}</span> {g.group}
        </span>
        <span className="tb__note" aria-hidden="true">
          {g.items[last].where}
        </span>
      </p>
      <div ref={box} className="tb__items" role="list" aria-labelledby={`tb-${n}`} data-cursor="hide" onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}>
        {lines.map((line, l) => (
          <div key={l} className={`tb__line ${fit ? 'is-set' : ''} ${l === active ? 'has-on' : ''}`} onPointerDown={(e) => down(e, line)} onPointerMove={(e) => move(e, line)}>
            {line.map((i) => {
              const it = g.items[i]
              const id = name(i)
              const [wdth, wght] = i === on ? between(REST, WIDE, widen) : l === active ? between(REST, SMALL, shrink) : REST
              return (
                <div key={it.n} role="listitem" className="tb__cell">
                  <button
                    type="button"
                    className={`tb__item ${i === on ? 'is-on' : ''}`}
                    data-side={l > 0 && l === lines.length - 1 ? 'below' : 'above'}
                    style={{ '--wdth': wdth, '--wght': wght }}
                    onFocus={(e) => e.target.matches(':focus-visible') && setHot(id)}
                    onBlur={() => setHot((h) => (h === id ? null : h))}
                    onClick={(e) => click(e, id)}
                    aria-describedby={`${id}-where`}
                  >
                    <span className="tb__name">{it.n}</span>
                    <span className="tb__where mono" id={`${id}-where`} role="tooltip">
                      {it.where}
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Reveal>
  )
}

export default function Toolbelt() {
  const signal = useSignal()
  const [hot, setHot] = useState(null)
  const finger = useFinger(hot, setHot)
  const how = useMedia('(hover: none)') ? 'touch a word, or slide along a line,' : 'hover (or tap) anything'

  return (
    <section id="toolbelt" className="section toolbelt" aria-label="Toolbelt">
      <div className="container">
        <SectionHead label="— Toolbelt" title={['Tools I', 'reach for']} aside={`Not a logo wall — ${how} to see where I actually used it.`} />
        <div className="tb">
          {toolbelt(signal).map((g, i) => (
            <Row key={g.group} g={g} n={i + 1} hot={hot} setHot={setHot} finger={finger} />
          ))}
        </div>
      </div>
    </section>
  )
}
