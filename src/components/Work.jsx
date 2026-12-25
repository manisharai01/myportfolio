import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ALSO, HARD, WORK } from '../data/content'
import { getLenis, staticTop } from '../lib/scroll'
import { ArrowUpRight, Reveal, SectionHead } from './ui/Primitives.jsx'
import ShowAll from './ui/ShowAll.jsx'
import Shots from './Shots.jsx'
import './Work.css'

/**
 * Stacking cards that work at every screen size:
 * each card publishes its height (--h), and CSS pins it with
 *   top: min(deck offset, 100svh − height)
 * so a card shorter than the screen sticks near the top like a deck, and a taller
 * card sticks by its bottom edge once you've read it. Either way the next card
 * slides over it, and nothing is ever cut off.
 *
 * Single-column screens (tablets, phones) get a compact card — name, the top of the
 * screenshots and the numbers — so every card fits the screen and the deck really
 * stacks; "Read the full story" opens the rest in place.
 */
function WorkCard({ w, i, selfRef, nextRef }) {
  const reduce = useReducedMotion()
  const articleRef = useRef(null)
  const [open, setOpen] = useState(false)
  const ids = ['summary', 'role', 'highlights', 'stack', 'links'].map((k) => `work-${w.id}-${k}`)

  // Expanding/collapsing changes the card's height, which changes where a sticky card
  // sits. Re-anchor the scroll so the card stays exactly where the reader's eye is.
  const toggle = () => {
    const wrap = selfRef.current
    const next = !open
    if (!wrap) return setOpen(next)
    const before = wrap.getBoundingClientRect().top
    flushSync(() => setOpen(next))
    const pin = 14 + i * 12
    const keep = next || before > 0 ? before : pin
    const y = Math.max(0, staticTop(wrap) - keep)
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
    else window.scrollTo(0, y)
  }

  useLayoutEffect(() => {
    const art = articleRef.current
    const wrap = selfRef.current
    if (!art || !wrap) return
    const publish = () => wrap.style.setProperty('--h', `${art.offsetHeight}px`) // offsetHeight ignores transforms
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(art)
    return () => ro.disconnect()
  }, [selfRef])

  // Recede only while the *next* card slides over this one.
  // layoutEffect:false → subscribe after commit, once the next sibling's ref is attached.
  const covered = !!nextRef && !reduce
  const { scrollYProgress: cover } = useScroll({ target: nextRef ?? selfRef, offset: ['start end', 'start start'], layoutEffect: false })
  const scale = useTransform(cover, [0, 1], [1, 0.93])
  const shade = useTransform(cover, [0.25, 1], [0, 0.6])

  return (
    <div ref={selfRef} className="wcard-wrap" style={{ '--i': i }}>
      <motion.article
        ref={articleRef}
        id={`work-${w.id}`}
        className={`wcard ${open ? 'is-open' : ''}`}
        style={{ scale: covered ? scale : 1, '--acc': w.accent, '--tint': w.tint }}
        aria-labelledby={`work-${w.id}-title`}
      >
        <div className="wcard__info">
          <div className="wcard__top">
            <span className="wcard__index mono">{String(i + 1).padStart(2, '0')}</span>
            <span className="wcard__status mono">
              <span className="wcard__status-dot" /> {w.status}
            </span>
            <span className="wcard__years mono">{w.years}</span>
          </div>
          <p className="wcard__kicker mono">{w.kicker}</p>
          <h3 className="wcard__name" id={`work-${w.id}-title`}>
            {w.name}
          </h3>
          <p className="wcard__headline">{w.headline}</p>
          <p className="wcard__summary" id={ids[0]}>
            {w.summary}
          </p>
          <p className="wcard__role" id={ids[1]}>
            <span className="mono">My part</span> {w.role}
          </p>
          <dl className="wcard__metrics">
            {w.metrics.map((m) => (
              <div key={m.k}>
                <dt className="mono">{m.k}</dt>
                <dd>{m.v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="wcard__more mono" onClick={toggle} aria-expanded={open} aria-controls={(w.links ? ids : ids.slice(0, 4)).join(' ')}>
            <span>{open ? 'Hide the details' : 'Read the full story'}</span>
            <span className="wcard__more-i" aria-hidden="true" />
          </button>
          {w.links && (
            <div className="wcard__links" id={ids[4]}>
              {w.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="wcard__link mono" data-cursor="label" data-cursor-label="Open">
                  {l.label} <ArrowUpRight width={12} height={12} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="wcard__right">
          <div className="wcard__visual">
            <Shots name={w.name} shots={w.shots} width="46vw" />
          </div>
          <ul className="wcard__highlights" id={ids[2]}>
            {w.highlights.map((h, k) => (
              <motion.li
                key={k}
                initial={reduce ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.7, delay: k * 0.07, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="mono">{String(k + 1).padStart(2, '0')}</span>
                <p>{h}</p>
              </motion.li>
            ))}
          </ul>
          <ul className="wcard__stack" aria-label="Stack" id={ids[3]}>
            {w.stack.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <motion.div className="wcard__shade" style={{ opacity: covered ? shade : 0 }} aria-hidden="true" />
      </motion.article>
    </div>
  )
}

const STATUS = { live: 'Live', internal: 'Internal', unlaunched: 'Not launched' }

function Hard() {
  return (
    <div className="hard">
      <Reveal>
        <h3 className="also__label mono">Three problems I enjoyed solving</h3>
      </Reveal>
      <div className="hard__grid">
        {HARD.map((h, i) => (
          <Reveal as="article" key={h.of} delay={i * 0.06} className="hard__item">
            <p className="hard__of mono">{h.of}</p>
            <h4 className="hard__title">{h.title}</h4>
            <dl>
              <dt className="mono">Problem</dt>
              <dd>{h.problem}</dd>
              <dt className="mono">What I did</dt>
              <dd>{h.did}</dd>
              <dt className="mono">Result</dt>
              <dd className="hard__result">{h.result}</dd>
            </dl>
          </Reveal>
        ))}
      </div>
    </div>
  )
}

function More() {
  const [all, setAll] = useState(false)
  return (
    <div className="also">
      <Reveal>
        <p className="also__label mono">More work</p>
      </Reveal>
      <ul className="also__list">
        {(all ? ALSO : ALSO.filter((a) => a.status === 'live')).map((a, i) => (
          <Reveal as="li" key={a.name} delay={(i % 4) * 0.04} className={`also__row is-${a.status} ${a.href ? 'has-link' : ''}`}>
            <div className="also__shot">{a.shots && <Shots name={a.name} shots={a.shots} width="160px" />}</div>
            <span className="also__name">
              {a.href ? (
                <a href={a.href} target="_blank" rel="noreferrer" className="also__hit" data-cursor="label" data-cursor-label="Visit">
                  {a.name}
                </a>
              ) : (
                a.name
              )}
            </span>
            <span className="also__what">{a.what}</span>
            <span className="also__stack mono">{a.stack}</span>
            <span className="also__meta mono">
              <span className={`also__status is-${a.status}`}>
                {a.status === 'live' && <span className="live-dot live-dot--volt" />} {STATUS[a.status]}
              </span>
              {a.href ? (
                <span className="also__link">
                  {a.linkLabel} <ArrowUpRight width={11} height={11} />
                </span>
              ) : (
                <span className="also__year">{a.year}</span>
              )}
            </span>
          </Reveal>
        ))}
      </ul>
      <ShowAll open={all} onToggle={() => setAll(!all)} total={ALSO.length} what="projects" />
    </div>
  )
}

export default function Work() {
  const refs = useMemo(() => WORK.map(() => ({ current: null })), [])
  return (
    <section id="work" className="section work" aria-label="Selected work">
      <div className="container">
        <SectionHead
          label="01 — Selected work"
          title={['Proof of', 'work']}
          aside="Five products I built, or built whole parts of — from apps live on both stores to a complete island tourism platform. These are their real screens, filled with made-up data."
        />
      </div>
      <div className="work__stack container">
        {WORK.map((w, i) => (
          <WorkCard key={w.id} w={w} i={i} selfRef={refs[i]} nextRef={refs[i + 1]} />
        ))}
      </div>
      <div className="container">
        <Hard />
        <More />
      </div>
    </section>
  )
}
