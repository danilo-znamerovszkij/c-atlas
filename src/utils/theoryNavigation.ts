import { generateSlug } from './slugUtils.ts'

export interface AdjacentTheories {
  prev: string | null
  next: string | null
  index: number
  total: number
}

export function getNavigableTheories(
  allTheories: readonly string[],
  activeFilter: ReadonlySet<string> | null = null
): string[] {
  if (!activeFilter) return [...allTheories]
  return allTheories.filter(name => activeFilter.has(name))
}

export function resolveTheoryIndex(
  theories: readonly string[],
  slugOrName: string
): number {
  const exact = theories.indexOf(slugOrName)
  if (exact !== -1) return exact
  const normalized = generateSlug(slugOrName)
  return theories.findIndex(name => generateSlug(name) === normalized)
}

/**
 * Returns the previous (counter-clockwise) and next (clockwise) theories in
 * chart order, wrapping around the circular sunburst. When an implications
 * filter is active, steps only through matching theories.
 */
export function getAdjacentTheories(
  allTheories: readonly string[],
  currentSlugOrName: string | null,
  activeFilter: ReadonlySet<string> | null = null
): AdjacentTheories {
  const list = getNavigableTheories(allTheories, activeFilter)
  const total = list.length
  if (total === 0) {
    return { prev: null, next: null, index: -1, total: 0 }
  }

  if (!currentSlugOrName) {
    return {
      prev: list[total - 1],
      next: list[0],
      index: -1,
      total
    }
  }

  const idx = resolveTheoryIndex(list, currentSlugOrName)
  if (idx !== -1) {
    if (total === 1) {
      return { prev: null, next: null, index: 0, total: 1 }
    }
    return {
      prev: list[(idx - 1 + total) % total],
      next: list[(idx + 1) % total],
      index: idx,
      total
    }
  }

  // Current theory is excluded by an active filter: step to the nearest
  // matching theory before/after its position on the full chart.
  const fullIdx = resolveTheoryIndex(allTheories, currentSlugOrName)
  if (fullIdx === -1) {
    return {
      prev: list[total - 1],
      next: list[0],
      index: -1,
      total
    }
  }

  const fullLen = allTheories.length
  let next: string | null = null
  let prev: string | null = null

  for (let step = 1; step < fullLen; step++) {
    const candidate = allTheories[(fullIdx + step) % fullLen]
    if (activeFilter?.has(candidate)) {
      next = candidate
      break
    }
  }

  for (let step = 1; step < fullLen; step++) {
    const candidate = allTheories[(fullIdx - step + fullLen) % fullLen]
    if (activeFilter?.has(candidate)) {
      prev = candidate
      break
    }
  }

  return { prev, next, index: -1, total }
}
