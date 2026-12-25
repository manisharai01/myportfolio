import { useState } from 'react'
import { LAB } from '../data/content'
import { useSignal } from '../lib/signal'
import { ArrowUpRight, Reveal, SectionHead } from './ui/Primitives.jsx'
import ShowAll from './ui/ShowAll.jsx'
import Shots from './Shots.jsx'
import './Lab.css'

const FIRST = 8 // full rows, both three and two to a row

export default function Lab() {
  const [all, setAll] = useState(false)
  const signal = useSignal()
  return (
    <section id="lab" className="section lab" aria-label="Lab — personal projects">
      <div className="lab__glow" aria-hidden="true" />
      <div className="container">
        <SectionHead
          label="04 — Lab / after hours"
          title={['After', 'hours']}
          aside={`${Math.round(signal.outsideShare * 100)}% of my commits land outside 9-to-6. Some become these: local-first AI, developer tools, and apps I wanted to exist.`}
        />
        <div className="lab__grid">
          {(all ? LAB : LAB.slice(0, FIRST)).map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 0.06} className={`lcard ${p.live ? 'lcard--live' : ''}`}>
              <div className="lcard__preview">
                {p.shots ? (
                  <Shots name={p.name} shots={p.shots} width={p.live ? '48vw' : '31vw'} />
                ) : (
                  <ul className="lcard__signs" aria-label="The signs it reads">
                    {p.signs.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="lcard__body">
                <div className="lcard__head">
                  <h3 className="lcard__name">{p.name}</h3>
                  <span className="lcard__status mono">
                    {p.live && <span className="live-dot live-dot--volt" />} {p.status}
                  </span>
                </div>
                <p className="lcard__what">{p.what}</p>
                <p className="lcard__stat mono">
                  <span>▸</span> {p.stat}
                </p>
                <ul className="lcard__stack mono">
                  {p.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                {(p.href || p.live) && (
                  <div className="lcard__links">
                    {p.live && (
                      <a href={p.live} target="_blank" rel="noreferrer" className="mono" data-cursor="label" data-cursor-label="Live">
                        Live demo <ArrowUpRight width={11} height={11} />
                      </a>
                    )}
                    {p.href && (
                      <a href={p.href} target="_blank" rel="noreferrer" className="mono" data-cursor="label" data-cursor-label="Code">
                        Source <ArrowUpRight width={11} height={11} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>
        <ShowAll open={all} onToggle={() => setAll(!all)} total={LAB.length} what="experiments" />
      </div>
    </section>
  )
}
