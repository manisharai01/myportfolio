import { Component } from 'react'
import { PROFILE } from '../data/content'

/**
 * Contains a crash: without it, one error while rendering blanks the whole page.
 * fallback: what to show instead (nothing, for decoration). onError: undo what the part had started.
 */
export default class Boundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError?.()
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}

/** Stands in for a section that crashed. Plain markup only, so it can't fail the same way. */
export function Fallback({ id, title, as: Tag = 'section', heading: Heading = 'h2' }) {
  return (
    <Tag id={id} className="section fallback" aria-label={title}>
      <div className="container">
        <Heading className="fallback__title">{title}</Heading>
        <p>This part of the page didn’t load. Reloading may fix it, or reach me here:</p>
        <p className="fallback__links">
          <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
          <a href={PROFILE.linkedin}>LinkedIn</a>
          <a href={PROFILE.github}>GitHub</a>
        </p>
      </div>
    </Tag>
  )
}
