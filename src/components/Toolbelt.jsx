import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toolbelt } from '../data/content'
import { useVisible } from '../lib/hooks'
import { useSignal } from '../lib/signal'
import { breakLines, makeRoom } from '../lib/stretch'
import { Reveal, SectionHead } from './ui/Primitives.jsx'
import './Toolbelt.css'

// The display face's width and weight: at rest, pointed at, and as small as a neighbour may get
const REST = [92, 650]
const WIDE = [130, 860]
const SMALL = [58, 540]
const GAP = 4 // px between two words, as in the CSS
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
 * One group of tools. Its words sit in real lines: when one widens, the others in that line get
 * narrower by as much, so words can't overlap and no line ever breaks differently.
 */
function Row({ g, n, hot, setHot }) {
  const box = useRef(null)
  const near = useVisible(box, '400px')
  const [fit, setFit] = useState(null)
  const on = g.items.findIndex((it) => `${g.group}-${it.n}` === hot)
  const [last, setLast] = useState(0) // keeps the phone's answer readable while it fades out
  if (on >= 0 && on !== last) setLast(on)
  // What is being pressed right now. A tap moves the focus before it clicks; reacting to that would
  // shift the line, and the click would land beside the word.
  const pointer = useRef('')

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

  // Where the pointer is on the line *at rest*. Going by the moving words instead would make them
  // slip away from under the pointer and flicker.
  const point = (e, line) => {
    if (e.pointerType !== 'mouse' || !fit) return
    let x = e.clientX - e.currentTarget.getBoundingClientRect().left
    const i = line.find((k) => (x -= fit.width[k] + GAP) < 0)
    setHot(i === undefined ? null : `${g.group}-${g.items[i].n}`)
  }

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

  const tap = (id) => {
    const kind = pointer.current
    pointer.current = ''
    if (kind !== 'mouse') setHot((h) => (h === id ? null : id)) // a mouse already shows it by pointing
  }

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
          <div key={l} className={`tb__line ${fit ? 'is-set' : ''} ${l === active ? 'has-on' : ''}`} onPointerMove={(e) => point(e, line)}>
            {line.map((i) => {
              const it = g.items[i]
              const id = `${g.group}-${it.n}`
              const [wdth, wght] = i === on ? between(REST, WIDE, widen) : l === active ? between(REST, SMALL, shrink) : REST
              return (
                <div key={it.n} role="listitem" className="tb__cell">
                  <button
                    type="button"
                    className={`tb__item ${i === on ? 'is-on' : ''}`}
                    data-side={l > 0 && l === lines.length - 1 ? 'below' : 'above'}
                    style={{ '--wdth': wdth, '--wght': wght }}
                    onPointerDown={(e) => (pointer.current = e.pointerType)}
                    onPointerCancel={() => (pointer.current = '')}
                    onFocus={(e) => {
                      if (!e.target.matches(':focus-visible')) return
                      pointer.current = ''
                      setHot(id)
                    }}
                    onBlur={() => !pointer.current && setHot((h) => (h === id ? null : h))}
                    onClick={() => tap(id)}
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

  // A tap elsewhere puts the word back. iOS never focuses a tapped button, so it can't blur either.
  useEffect(() => {
    if (!hot) return
    const away = (e) => e.pointerType !== 'mouse' && !e.target.closest?.('.tb__item') && setHot(null)
    document.addEventListener('pointerup', away)
    return () => document.removeEventListener('pointerup', away)
  }, [hot])

  return (
    <section id="toolbelt" className="section toolbelt" aria-label="Toolbelt">
      <div className="container">
        <SectionHead label="— Toolbelt" title={['Tools I', 'reach for']} aside="Not a logo wall — hover (or tap) anything to see where I actually used it." />
        <div className="tb">
          {toolbelt(signal).map((g, i) => (
            <Row key={g.group} g={g} n={i + 1} hot={hot} setHot={setHot} />
          ))}
        </div>
      </div>
    </section>
  )
}
