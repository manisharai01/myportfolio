/** Opens and closes the rest of a long list. It stays in place, so the keyboard focus does too. */
export default function ShowAll({ open, onToggle, total, what }) {
  return (
    <button type="button" className="btn btn--ghost show-all" aria-expanded={open} onClick={onToggle}>
      {open ? 'Show fewer' : `Show all ${total} ${what}`}
    </button>
  )
}
