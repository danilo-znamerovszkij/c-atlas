import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { getAdjacentTheories } from '../src/utils/theoryNavigation.ts'
import { generateSlug } from '../src/utils/slugUtils.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const taxonomy = JSON.parse(
  readFileSync(join(__dirname, '..', 'src', 'config', 'taxonomy.json'), 'utf8')
)

function extractAllTheoryNames(nodes: any[]): string[] {
  const names: string[] = []
  const walk = (items: any[]) => {
    for (const item of items) {
      if (!item.children) {
        names.push(item.name)
      } else {
        walk(item.children)
      }
    }
  }
  walk(nodes)
  return names
}

const allTheories = extractAllTheoryNames(taxonomy)

describe('theoryNavigation', () => {
  it('returns to the starting theory when navigating left then right (and right then left) from Wittgenstein', () => {
    const startSlug = 'wittgenstein'
    const fromStart = getAdjacentTheories(allTheories, startSlug)
    assert.ok(fromStart.prev, 'expected a previous theory before Wittgenstein')
    assert.ok(fromStart.next, 'expected a next theory after Wittgenstein')
    assert.notEqual(generateSlug(fromStart.prev), startSlug)
    assert.notEqual(generateSlug(fromStart.next), startSlug)

    // Left then right -> back to Wittgenstein
    const afterLeft = getAdjacentTheories(allTheories, generateSlug(fromStart.prev))
    assert.equal(generateSlug(afterLeft.next!), startSlug)

    // Right then left -> back to Wittgenstein
    const afterRight = getAdjacentTheories(allTheories, generateSlug(fromStart.next))
    assert.equal(generateSlug(afterRight.prev!), startSlug)
  })

  it('preserves left-then-right and right-then-left round-trip for every theory on the chart', () => {
    assert.ok(allTheories.length > 400, 'expected full taxonomy of theories')

    for (let i = 0; i < allTheories.length; i++) {
      const theory = allTheories[i]
      const slug = generateSlug(theory)
      const expectedPrev = allTheories[(i - 1 + allTheories.length) % allTheories.length]
      const expectedNext = allTheories[(i + 1) % allTheories.length]

      const adj = getAdjacentTheories(allTheories, slug)
      assert.equal(adj.index, i, `index mismatch for ${theory} (${slug})`)
      assert.equal(adj.prev, expectedPrev, `prev mismatch for ${theory}`)
      assert.equal(adj.next, expectedNext, `next mismatch for ${theory}`)

      const backFromPrev = getAdjacentTheories(allTheories, generateSlug(adj.prev!))
      assert.equal(backFromPrev.next, theory, `left->right failed for ${theory}`)

      const backFromNext = getAdjacentTheories(allTheories, generateSlug(adj.next!))
      assert.equal(backFromNext.prev, theory, `right->left failed for ${theory}`)
    }
  })

  it('wraps around cleanly at the first and last theories on the chart', () => {
    const first = allTheories[0]
    const last = allTheories[allTheories.length - 1]

    const fromFirst = getAdjacentTheories(allTheories, generateSlug(first))
    assert.equal(fromFirst.prev, last)
    assert.equal(fromFirst.next, allTheories[1])

    const fromLast = getAdjacentTheories(allTheories, generateSlug(last))
    assert.equal(fromLast.next, first)
    assert.equal(fromLast.prev, allTheories[allTheories.length - 2])
  })

  it('steps only through filtered theories when an implications filter is active', () => {
    const subset = new Set([allTheories[2], allTheories[10], allTheories[50]])

    const fromMiddle = getAdjacentTheories(allTheories, generateSlug(allTheories[10]), subset)
    assert.equal(fromMiddle.prev, allTheories[2])
    assert.equal(fromMiddle.next, allTheories[50])

    // Left then right within filtered subset returns to starting theory
    const back = getAdjacentTheories(allTheories, generateSlug(fromMiddle.prev!), subset)
    assert.equal(back.next, allTheories[10])

    // When current theory is outside the filter, steps to nearest matching neighbors
    const outside = getAdjacentTheories(allTheories, generateSlug(allTheories[20]), subset)
    assert.equal(outside.prev, allTheories[10])
    assert.equal(outside.next, allTheories[50])
  })

  it('disables navigation when fewer than two theories are navigable', () => {
    const single = new Set([allTheories[0]])
    const adj = getAdjacentTheories(allTheories, generateSlug(allTheories[0]), single)
    assert.equal(adj.prev, null)
    assert.equal(adj.next, null)
  })
})
