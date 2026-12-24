import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { fmtDay, fmtMonth, useSignal } from '../lib/signal'
import { Counter, Reveal, SectionHead } from './ui/Primitives.jsx'
import './Signal.css'

const DAY = 86400000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const level = (c) => (c === 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 9 ? 3 : 4)
const fmtDate = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`

function Heatmap() {
  const signal = useSignal()
  const hostRef = useRef(null)
  const wrapRef = useRef(null)
  const tipRef = useRef(null)
  const inView = useInView(wrapRef, { once: true, margin: '0px 0px -15% 0px' })
  const [tip, setTip] = useState(null)
  const open = tip !== null
  const start = Date.parse(signal.start + 'T00:00:00Z')
  const weeks = Math.ceil(signal.series.length / 7)
  const C = 12
  const G = 3
  const W = weeks * (C + G)
  const H = 7 * (C + G) + 22

  const months = useMemo(() => {
    const out = []
    let last = -1
    for (let w = 0; w < weeks; w++) {
      const d = new Date(start + w * 7 * DAY)
      if (d.getUTCMonth() !== last) {
        last = d.getUTCMonth()
        out.push({ w, label: d.getUTCMonth() === 0 ? `${MONTHS[0]} ’${String(d.getUTCFullYear()).slice(2)}` : MONTHS[last] })
      }
    }
    return out.filter((m, i, arr) => i === 0 || m.w - arr[i - 1].w > 2)
  }, [start, weeks])

  useEffect(() => {
    // on narrow screens, start scrolled to the most recent weeks (again if fresher stats add one)
    const el = wrapRef.current
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = el.scrollWidth
  }, [weeks])

  // Hover with a mouse or pen, tap on touch. The tip lives outside the scrolling strip, so the
  // strip's overflow can't clip it; positions are relative to the non-scrolling host.
  const pointer = useRef(null) // where a mouse or pen last was (null after a tap)
  const show = (e) => {
    const t = e.target
    pointer.current = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY }
    if (!(t instanceof SVGRectElement) || t.dataset.i == null) return setTip(null)
    const i = +t.dataset.i
    const r = t.getBoundingClientRect()
    const host = hostRef.current.getBoundingClientRect()
    setTip((p) =>
      p?.i === i && p.room === r.top
        ? p
        : { i, x: r.left - host.left + r.width / 2, top: r.top - host.top, bottom: r.bottom - host.top, room: r.top, n: signal.series[i], d: fmtDate(new Date(start + i * DAY)) }
    )
  }
  // After a scroll (the page's or the strip's), a mouse's tip moves to the square now under the
  // pointer, or closes; a tapped tip just closes.
  const recheck = () => {
    const p = pointer.current
    const el = p && document.elementFromPoint(p.x, p.y)
    if (el && wrapRef.current?.contains(el)) show({ target: el, pointerType: 'mouse', clientX: p.x, clientY: p.y })
    else setTip(null)
  }
  const latestRecheck = useRef(recheck) // the scroll listener below outlives a stats refresh
  latestRecheck.current = recheck

  // Place it before paint, once its size is known: centred on the square but kept inside the
  // heatmap's edges (the first and last weeks used to lose half the label), and above the square
  // unless that would tuck it under the fixed nav, then below.
  useLayoutEffect(() => {
    const el = tipRef.current
    if (!tip || !el) return
    const GAP = 10
    const { width: w, height: h } = el.getBoundingClientRect() // fractional: offsetWidth rounds, and could poke 1px out
    const maxLeft = hostRef.current.getBoundingClientRect().width - w
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0
    el.style.left = `${Math.max(0, Math.min(tip.x - w / 2, maxLeft))}px`
    el.style.top = `${tip.room - h - GAP < nav + 8 ? tip.bottom + GAP : tip.top - h - GAP}px`
  }, [tip])

  // While a tip is up: recheck it on page scroll, close it on resize or on a tap elsewhere.
  useEffect(() => {
    if (!open) return
    const hide = () => setTip(null)
    const away = (e) => {
      if (!wrapRef.current?.contains(e.target)) hide()
    }
    const onScroll = () => latestRecheck.current()
    document.addEventListener('pointerdown', away)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', hide)
    }
  }, [open])

  return (
    <div className="heat__host" ref={hostRef}>
      <div
        className="hm-wrap"
        ref={wrapRef}
        onScroll={recheck}
        onPointerLeave={(e) => e.pointerType !== 'touch' && setTip(null)}
        data-lenis-prevent-horizontal
      >
        <svg className={`heat ${inView ? 'is-in' : ''}`} viewBox={`-30 0 ${W + 30} ${H}`} style={{ minWidth: 980 }} onPointerMove={show} onPointerDown={show} role="img" aria-label={`Commit heatmap: ${signal.commits} commits on ${signal.activeDays} active days since ${signal.first}`}>
          {months.map((m) => (
            <text key={m.w} x={m.w * (C + G)} y={10} className="heat__month">
              {m.label}
            </text>
          ))}
          {['Mon', 'Wed', 'Fri'].map((d, i) => (
            <text key={d} x={-6} y={22 + (i * 2) * (C + G) + C - 2} className="heat__day" textAnchor="end">
              {d}
            </text>
          ))}
          {signal.series.map((c, i) => {
            const w = Math.floor(i / 7)
            const d = i % 7
            return (
              <rect
                key={i}
                data-i={i}
                x={w * (C + G)}
                y={18 + d * (C + G)}
                width={C}
                height={C}
                rx={2.5}
                className={`heat__c l${level(c)}`}
                style={{ '--d': `${w * 9}ms` }}
              />
            )
          })}
        </svg>
      </div>
      {tip && (
        <div className="heat__tip mono" ref={tipRef}>
          <b>{tip.n || 'No'} commit{tip.n === 1 ? '' : 's'}</b> · {tip.d}
        </div>
      )}
    </div>
  )
}

function Clock() {
  const signal = useSignal()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const max = Math.max(...signal.hours)
  const R0 = 46
  const R1 = 100
  const arc = (a0, a1, r) => {
    const p = (a) => [110 + r * Math.sin(a), 110 - r * Math.cos(a)]
    const [x0, y0] = p(a0)
    const [x1, y1] = p(a1)
    return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`
  }
  const A = (h) => (h / 24) * Math.PI * 2
  return (
    <figure className="panel clock" ref={ref}>
      <figcaption>
        <p className="mono panel__k">When I ship</p>
        <p className="panel__v">
          Peak at <b>{String(signal.peakHour).padStart(2, '0')}:00</b> IST
        </p>
      </figcaption>
      <svg viewBox="0 0 220 220" className="clock__svg" role="img" aria-label={`Commits by hour of day, peaking at ${signal.peakHour}:00`}>
        <path d={arc(A(9), A(18), 106)} className="clock__office" />
        <circle cx="110" cy="110" r={R0 - 6} className="clock__face" />
        {signal.hours.map((v, h) => {
          const a = A(h + 0.5)
          const len = (v / max) * (R1 - R0)
          const x0 = 110 + R0 * Math.sin(a)
          const y0 = 110 - R0 * Math.cos(a)
          const x1 = 110 + (R0 + Math.max(2, len)) * Math.sin(a)
          const y1 = 110 - (R0 + Math.max(2, len)) * Math.cos(a)
          return (
            <motion.line
              key={h}
              x1={x0}
              y1={y0}
              x2={x1}
              y2={y1}
              className={`clock__bar ${h === signal.peakHour ? 'is-peak' : ''} ${h < 9 || h >= 18 ? 'is-after' : ''}`}
              initial={{ pathLength: 0 }}
              animate={inView ? { pathLength: 1 } : {}}
              transition={{ duration: 0.9, delay: 0.2 + h * 0.03, ease: [0.16, 1, 0.3, 1] }}
            />
          )
        })}
        {[0, 6, 12, 18].map((h) => (
          <text key={h} x={110 + 30 * Math.sin(A(h))} y={113 - 30 * Math.cos(A(h))} className="clock__lbl" textAnchor="middle">
            {String(h).padStart(2, '0')}
          </text>
        ))}
      </svg>
      <p className="mono panel__foot">
        <span className="swatch swatch--office" /> 9–6 office hours · <b>{Math.round(signal.outsideShare * 100)}%</b> of commits land outside them
      </p>
    </figure>
  )
}

function Week() {
  const signal = useSignal()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const max = Math.max(...signal.dows)
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const weekday = signal.dows.slice(0, 5).reduce((a, b) => a + b) / 5
  const pace = (n) => (n >= weekday / 2 ? 'stay busy' : n >= weekday / 4 ? 'are quieter' : 'mostly rest')
  return (
    <figure className="panel week" ref={ref}>
      <figcaption>
        <p className="mono panel__k">Shape of a week</p>
        <p className="panel__v">
          <b>{Math.round(signal.weekendShare * 100)}%</b> on weekends
        </p>
      </figcaption>
      <div className="week__bars">
        {signal.dows.map((v, i) => (
          <div key={i} className={`week__col ${i >= 5 ? 'is-weekend' : ''}`}>
            <span className="mono week__n">{v}</span>
            <motion.span
              className="week__bar"
              initial={{ scaleY: 0 }}
              animate={inView ? { scaleY: v / max } : {}}
              transition={{ duration: 1, delay: 0.15 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            />
            <span className="mono week__d">{names[i]}</span>
          </div>
        ))}
      </div>
      <p className="mono panel__foot">
        Busiest on {['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][signal.dows.indexOf(max)]} · Saturdays {pace(signal.dows[5])} · Sundays {pace(signal.dows[6])}
      </p>
    </figure>
  )
}

function Langs() {
  const signal = useSignal()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const top = signal.langs.slice(0, 6)
  const other = 1 - top.reduce((s, l) => s + l.share, 0)
  const rows = [...top, { name: 'Other', share: other }]
  return (
    <figure className="panel langs" ref={ref}>
      <figcaption>
        <p className="mono panel__k">What I write</p>
        <p className="panel__v">
          <b>{Math.round(rows[0].share * 100)}%</b> {rows[0].name}
        </p>
      </figcaption>
      <div className="langs__bar" aria-hidden="true">
        {rows.map((l, i) => (
          <motion.span
            key={l.name}
            className={`langs__seg s${i}`}
            initial={{ scaleX: 0 }}
            animate={inView ? { scaleX: 1 } : {}}
            transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            style={{ flexGrow: l.share }}
          />
        ))}
      </div>
      <ul className="langs__list">
        {rows.map((l, i) => (
          <li key={l.name}>
            <span className={`swatch s${i}`} />
            <span>{l.name}</span>
            <span className="mono">{(l.share * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
      <p className="mono panel__foot">Share of lines added · lockfiles, generated &amp; vendored code excluded</p>
    </figure>
  )
}

export default function Signal() {
  const signal = useSignal()
  return (
    <section id="signal" className="section signal" aria-label="Signal — commit history">
      <div className="container">
        <SectionHead
          label="02 — Signal"
          title={[signal.commits.toLocaleString('en-IN'), 'commits later']}
          aside={`Every square is a day since ${fmtMonth(signal.first)} — pulled straight from git across ${signal.repos} repositories, work and personal. No estimates.`}
        />
        <div className="signal__stats">
          {[
            { v: signal.commits, k: 'Commits', note: `incl. merges · ${signal.nonMerge.toLocaleString('en-IN')} without` },
            { v: signal.activeDays, k: 'Active days', note: `since ${signal.first.slice(0, 7)}` },
            { v: signal.repos, k: 'Repositories', note: `${signal.reposWork} work · ${signal.reposPersonal} personal` },
            { v: signal.bestStreak, k: 'Day best streak', note: 'consecutive' },
          ].map((s, i) => (
            <Reveal key={s.k} delay={i * 0.06} className="stat">
              <Counter value={s.v} className="stat__v" />
              <p className="stat__k">{s.k}</p>
              <p className="mono stat__note">{s.note}</p>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <Heatmap />
        </Reveal>
        <div className="heat__legend mono">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className={`heat__c l${l}`} />
          ))}
          <span>More</span>
          <span className="heat__src">
            Source: git log · {fmtDay(signal.first)} → {fmtDay(signal.last)}
          </span>
        </div>
        <div className="signal__panels">
          <Clock />
          <Week />
          <Langs />
        </div>
      </div>
    </section>
  )
}
