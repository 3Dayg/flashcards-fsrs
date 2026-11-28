import type { Flashcard } from '../types'
import { isDue } from './fsrs'

function matchesSelectedTags(card: Flashcard, selectedTags: string[]): boolean {
  if (selectedTags.length === 0) return true
  const tagSet = new Set(selectedTags.map((tag) => tag.toLowerCase()))
  return card.tags.some((tag) => tagSet.has(tag))
}

/** Cards in the current tag bucket, due or not. */
export function buildPracticePool(
  cards: Flashcard[],
  selectedTags: string[],
): Flashcard[] {
  return cards.filter((card) => matchesSelectedTags(card, selectedTags))
}

/** Due cards, optionally limited to selected tags (OR match). */
export function buildStudyPool(
  cards: Flashcard[],
  selectedTags: string[],
  now = new Date(),
): Flashcard[] {
  return buildPracticePool(cards, selectedTags)
    .filter((card) => isDue(card.fsrs, now))
    .sort((a, b) => a.fsrs.due.localeCompare(b.fsrs.due))
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const current = next[i]
    next[i] = next[j]
    next[j] = current
  }
  return next
}

/**
 * Session queue of up to `limit` cards from the tag bucket.
 * Due cards come first (oldest due date first). Any remaining slots
 * are a random draw of cards that are not due.
 */
export function takeSessionCards(
  cards: Flashcard[],
  selectedTags: string[],
  limit: number,
  now = new Date(),
  random: () => number = Math.random,
): Flashcard[] {
  if (limit <= 0) return []
  const due = buildStudyPool(cards, selectedTags, now).slice(0, limit)
  if (due.length >= limit) return due
  const chosen = new Set(due.map((card) => card.id))
  const rest = buildPracticePool(cards, selectedTags).filter(
    (card) => !chosen.has(card.id),
  )
  return [...due, ...shuffle(rest, random).slice(0, limit - due.length)]
}

export function collectTags(cards: Flashcard[]): string[] {
  const tags = new Set<string>()
  for (const card of cards) {
    for (const tag of card.tags) tags.add(tag)
  }
  return [...tags].sort((a, b) => a.localeCompare(b))
}
