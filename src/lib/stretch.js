// The arithmetic behind the toolbelt: one word widens, the others in its line make room for it.

/** Which words share a line, the way flex-wrap would do it. widths and gap in px. */
export function breakLines(widths, gap, room) {
  const lines = []
  let used = 0
  widths.forEach((w, i) => {
    if (lines.length && used + gap + w <= room) used += gap + w
    else {
      lines.push([])
      used = w
    }
    lines.at(-1).push(i)
  })
  return lines
}

/**
 * How far (0–1) the word `on` can widen, and how far the others must shrink for it.
 * They shrink first, so the line keeps its length; only what is still missing comes from
 * the empty space after the line. It never needs more than `room`.
 */
export function makeRoom({ line, on, width, grow, give, gap, room }) {
  const others = line.filter((i) => i !== on)
  const sum = (list, of) => list.reduce((n, i) => n + of[i], 0)
  const spare = sum(others, give)
  const free = Math.max(0, room - sum(line, width) - gap * (line.length - 1))
  const shrink = Math.min(grow[on], spare)
  const widen = Math.min(grow[on], shrink + free)
  return { widen: grow[on] ? widen / grow[on] : 0, shrink: spare ? shrink / spare : 0 }
}
