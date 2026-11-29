import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Flashcard, PracticeSession } from '../types'
import { StudySession } from './StudySession'

const card: Flashcard = {
  id: 'card-1',
  type: 'multiple',
  question: 'Pick the right metric',
  answer: 'Counter',
  tags: ['otel'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  options: [
    { id: 'a', text: 'Counter' },
    { id: 'b', text: 'Gauge' },
  ],
  correctOptionIds: ['a'],
  fsrs: {
    due: '2026-01-01T00:00:00.000Z',
    stability: 1,
    difficulty: 5,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 0,
    lapses: 0,
    state: 0,
    last_review: null,
  },
}

const session: PracticeSession = {
  id: 'session-1',
  cardIds: ['card-1'],
  plannedSize: 1,
  startedAt: '2026-01-01T00:00:00.000Z',
}

describe('StudySession grade scroll', () => {
  const scrollTo = vi.fn()

  beforeEach(() => {
    scrollTo.mockReset()
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: scrollTo,
    })
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get: () => 800,
    })
    vi.stubGlobal(
      'matchMedia',
      () =>
        ({
          matches: false,
          media: '(prefers-reduced-motion: reduce)',
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as MediaQueryList,
    )
    vi.stubGlobal(
      'requestAnimationFrame',
      (cb: FrameRequestCallback) => {
        cb(0)
        return 1
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('scrolls the card stage to the bottom after tapping an answer', async () => {
    const user = userEvent.setup()
    render(
      <StudySession
        session={session}
        cardsById={new Map([[card.id, card]])}
        onReview={vi.fn()}
        onAskAboutCard={vi.fn()}
        onFinish={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Counter' }))

    expect(screen.getByText('Correct.')).toBeInTheDocument()
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({
        top: 800,
        behavior: 'smooth',
      }),
    )
  })
})
