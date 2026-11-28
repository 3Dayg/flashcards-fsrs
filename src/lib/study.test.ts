import { describe, expect, it } from 'vitest'

import { newFsrsCard } from './fsrs'
import { takeSessionCards } from './study'
import type { Flashcard } from '../types'

const now = new Date('2026-06-01T00:00:00.000Z')

function openCard(id: string, due: string, tags: string[] = []): Flashcard {
  return {
    id,
    type: 'open',
    question: id,
    answer: id,
    tags,
    createdAt: due,
    updatedAt: due,
    fsrs: { ...newFsrsCard(new Date(due)), due },
  }
}

describe('takeSessionCards', () => {
  it('keeps the oldest due cards when the bucket is entirely due', () => {
    const cards = [
      openCard('later', '2026-05-02T00:00:00.000Z'),
      openCard('oldest', '2026-04-01T00:00:00.000Z'),
      openCard('middle', '2026-05-01T00:00:00.000Z'),
    ]

    expect(takeSessionCards(cards, [], 2, now).map((card) => card.id)).toEqual([
      'oldest',
      'middle',
    ])
  })

  it('draws random cards when nothing is due', () => {
    const cards = [
      openCard('a', '2026-12-01T00:00:00.000Z'),
      openCard('b', '2026-12-02T00:00:00.000Z'),
      openCard('c', '2026-12-03T00:00:00.000Z'),
    ]

    const queue = takeSessionCards(cards, [], 2, now, () => 0)
    expect(queue.map((card) => card.id)).toEqual(['b', 'c'])
  })

  it('fills remaining session slots with random cards that are not due', () => {
    const cards = [
      openCard('due', '2026-01-01T00:00:00.000Z'),
      openCard('a', '2026-12-01T00:00:00.000Z'),
      openCard('b', '2026-12-02T00:00:00.000Z'),
      openCard('c', '2026-12-03T00:00:00.000Z'),
    ]

    const queue = takeSessionCards(cards, [], 3, now, () => 0)
    expect(queue.map((card) => card.id)).toEqual(['due', 'b', 'c'])
  })

  it('stays inside the selected tag bucket', () => {
    const cards = [
      openCard('match', '2026-12-01T00:00:00.000Z', ['grammar']),
      openCard('other', '2026-01-01T00:00:00.000Z', ['vocab']),
    ]

    expect(
      takeSessionCards(cards, ['grammar'], 10, now).map((card) => card.id),
    ).toEqual(['match'])
  })

  it('returns every matching card when the bucket is smaller than the preset', () => {
    const cards = [openCard('only', '2026-12-01T00:00:00.000Z')]
    expect(takeSessionCards(cards, [], 10, now)).toHaveLength(1)
  })
})
