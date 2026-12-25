import { useEffect, useId, useRef, useState } from 'react'
import { startScroll, stopScroll } from '../lib/scroll'
import './Shots.css'

// name.webp is 1600 × 1000 (a phone's: 780 × 1688) and name-s.webp half of that
const files = import.meta.glob('../assets/shots/*.webp', { eager: true, query: '?url', import: 'default' })
const url = (name) => files[`../assets/shots/${name}.webp`]

function Picture({ shot, sizes }) {
  const [w, h] = shot.phone ? [780, 1688] : [1600, 1000]
  // no alt: the button around it, or the caption below it, says what it shows
  return <img src={url(shot.img)} srcSet={`${url(`${shot.img}-s`)} ${w / 2}w, ${url(shot.img)} ${w}w`} sizes={sizes} width={w} height={h} alt="" loading="lazy" decoding="async" draggable="false" />
}

/** All screens of a project, one at a time and large, with a line on what each shows. */
function Viewer({ name, shots, at, setAt }) {
  const box = useRef(null)
  const first = useRef(null)
  const view = useRef(null)
  const say = useId()
  const shot = shots[at]
  const many = shots.length > 1
  const step = (by) => setAt((i) => (i + by + shots.length) % shots.length)

  useEffect(() => {
    box.current.showModal()
    first.current.focus()
    stopScroll()
    return startScroll
  }, [])

  // On a phone the picture is wider than the screen: begin at the part that matters.
  useEffect(() => {
    const el = view.current
    el.scrollLeft = (el.scrollWidth - el.clientWidth) * (shot.start ?? 0)
  }, [shot])

  // Closed here rather than by removing it, so the browser puts the focus back on the picture.
  const close = () => box.current.close()
  const onKey = (e) => {
    if (many && e.key === 'ArrowRight') step(1)
    if (many && e.key === 'ArrowLeft') step(-1)
  }

  return (
    <dialog ref={box} className="viewer" aria-label={`Screens of ${name}`} aria-describedby={say} onClose={() => setAt(null)} onKeyDown={onKey} onClick={(e) => e.target === box.current && close()} data-lenis-prevent>
      <figure className={`viewer__fig ${shot.phone ? 'is-phone' : ''}`}>
        <div className="viewer__bar mono">
          <span className="viewer__name">{name}</span>
          {many && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous screen">
                ←
              </button>
              <span className="viewer__n">
                {at + 1} / {shots.length}
              </span>
              <button ref={first} type="button" onClick={() => step(1)} aria-label="Next screen">
                →
              </button>
            </>
          )}
          <button ref={many ? undefined : first} type="button" onClick={close} aria-label="Close">
            ✕
          </button>
        </div>
        <div ref={view} className="viewer__view" key={shot.img}>
          <Picture shot={shot} sizes={shot.phone ? '400px' : '(max-width: 860px) 860px, 92vw'} />
        </div>
        <figcaption className="viewer__say" id={say} aria-live="polite">
          {shot.say}
        </figcaption>
      </figure>
    </dialog>
  )
}

/**
 * Real screens of a project: a computer screen with phones in front of it, or up to three phones.
 * Each opens large. `width` is how wide all of it is on a computer, for picking a file size.
 */
export default function Shots({ name, shots, width }) {
  const [at, setAt] = useState(null)
  const windows = shots.filter((s) => !s.phone).slice(0, 1)
  const phones = shots.filter((s) => s.phone).slice(0, windows.length ? 2 : 3)
  const sizes = (part) => `(max-width: 680px) calc(92vw * ${part}), calc(${width} * ${part})`

  return (
    <div className="shots" data-look={`${windows.length ? 'w' : ''}${phones.length || ''}`}>
      {[...windows, ...phones].map((s) => (
        <button key={s.img} type="button" className={`shot ${s.phone ? 'shot--phone' : 'shot--window'}`} onClick={() => setAt(shots.indexOf(s))} aria-label={`Enlarge: ${s.say}`} data-cursor="label" data-cursor-label="Enlarge">
          <Picture shot={s} sizes={sizes(s.phone ? 0.28 : 0.92)} />
        </button>
      ))}
      <span className="shots__more mono" aria-hidden="true">
        <svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M7 1h4v4M5 11H1V7M11 1 7 5M1 11l4-4" />
        </svg>
        {shots.length > 1 ? `${shots.length} screens` : 'Enlarge'}
      </span>
      {at !== null && <Viewer name={name} shots={shots} at={at} setAt={setAt} />}
    </div>
  )
}
