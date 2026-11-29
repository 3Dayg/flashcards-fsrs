import { useEffect, useMemo, useRef, useState } from 'react'

import { formatAccuracy } from '../lib/progress'
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  type Correctness,
  type Difficulty,
  type Flashcard,
  type PracticeSession,
  type SessionSummary,
  type StudyRating,
} from '../types'

type StudySessionProps = {
  session: PracticeSession
  cardsById: Map<string, Flashcard>
  onReview: (
    id: string,
    rating: StudyRating,
    sessionId: string,
  ) => Promise<void>
  onAskAboutCard: (card: Flashcard) => void
  onFinish: (summary: SessionSummary) => void
}

type Phase = 'prompt' | 'grade' | 'summary'

type CompletedReview = {
  cardId: string
  correctness: Correctness
}

function DifficultyChoices({
  busy,
  onSelect,
}: {
  busy: boolean
  onSelect: (difficulty: Difficulty) => void
}) {
  return (
    <div className="difficulty-rating" role="group" aria-label="Difficulty">
      {DIFFICULTIES.map((difficulty) => (
        <button
          key={difficulty}
          type="button"
          className={`difficulty-button difficulty-${difficulty}`}
          disabled={busy}
          onClick={() => onSelect(difficulty)}
        >
          {DIFFICULTY_LABELS[difficulty]}
        </button>
      ))}
    </div>
  )
}

export function StudySession({
  session,
  cardsById,
  onReview,
  onAskAboutCard,
  onFinish,
}: StudySessionProps) {
  const [index, setIndex] = useState(0)
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([])
  const [selectedBoolean, setSelectedBoolean] = useState<boolean | null>(null)
  const [phase, setPhase] = useState<Phase>('prompt')
  const [correctness, setCorrectness] = useState<Correctness | null>(null)
  const [busy, setBusy] = useState(false)
  const [completed, setCompleted] = useState<CompletedReview[]>([])
  const [endedEarly, setEndedEarly] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)

  const plannedSize = session.plannedSize
  const cardId = session.cardIds[index] ?? null
  const card = cardId ? (cardsById.get(cardId) ?? null) : null
  const progressPct =
    plannedSize === 0
      ? 0
      : Math.min(100, Math.round((completed.length / plannedSize) * 100))

  useEffect(() => {
    if (phase !== 'grade') return
    const stage = stageRef.current
    if (!stage) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    const scrollToGrade = () => {
      stage.scrollTo({
        top: stage.scrollHeight,
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }

    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(scrollToGrade)
    })
    return () => cancelAnimationFrame(frame)
  }, [phase, correctness])

  const summary: SessionSummary = useMemo(
    () => ({
      sessionId: session.id,
      plannedSize,
      completed: completed.length,
      correct: completed.filter((item) => item.correctness === 'right').length,
      endedEarly,
    }),
    [session.id, plannedSize, completed, endedEarly],
  )

  function resetPrompt(nextPhase: Phase = 'prompt') {
    setSelectedOptionIds([])
    setSelectedBoolean(null)
    setCorrectness(null)
    setPhase(nextPhase)
  }

  function buildSummary(
    reviews: CompletedReview[],
    early: boolean,
  ): SessionSummary {
    return {
      sessionId: session.id,
      plannedSize,
      completed: reviews.length,
      correct: reviews.filter((item) => item.correctness === 'right').length,
      endedEarly: early,
    }
  }

  function finishSession(reviews: CompletedReview[], early: boolean) {
    const next = buildSummary(reviews, early)
    setEndedEarly(early)
    setCompleted(reviews)
    if (reviews.length === 0) {
      onFinish(next)
      return
    }
    setPhase('summary')
  }

  async function submitRating(difficulty: Difficulty) {
    if (!card || !correctness) return
    setBusy(true)
    try {
      await onReview(card.id, { correctness, difficulty }, session.id)
      const nextCompleted = [...completed, { cardId: card.id, correctness }]
      setCompleted(nextCompleted)

      if (nextCompleted.length >= plannedSize) {
        finishSession(nextCompleted, false)
        return
      }

      setIndex((current) => current + 1)
      resetPrompt('prompt')
    } finally {
      setBusy(false)
    }
  }

  function endSessionEarly() {
    if (busy) return
    finishSession(completed, true)
  }

  function chooseOption(optionId: string) {
    if (!card || card.type !== 'multiple' || phase !== 'prompt') return
    if (card.correctOptionIds.length > 1) {
      setSelectedOptionIds((prev) =>
        prev.includes(optionId)
          ? prev.filter((id) => id !== optionId)
          : [...prev, optionId],
      )
      return
    }
    setSelectedOptionIds([optionId])
    const wasRight =
      card.correctOptionIds.length === 1 && optionId === card.correctOptionIds[0]
    setCorrectness(wasRight ? 'right' : 'wrong')
    setPhase('grade')
  }

  function checkMultipleAnswer() {
    if (!card || card.type !== 'multiple' || phase !== 'prompt') return
    if (card.correctOptionIds.length <= 1 || selectedOptionIds.length === 0)
      return
    const selected = new Set(selectedOptionIds)
    const wasRight =
      selected.size === card.correctOptionIds.length &&
      card.correctOptionIds.every((id) => selected.has(id))
    setCorrectness(wasRight ? 'right' : 'wrong')
    setPhase('grade')
  }

  function chooseBoolean(value: boolean) {
    if (!card || card.type !== 'trueFalse' || phase !== 'prompt') return
    setSelectedBoolean(value)
    const wasRight = value === card.correctBoolean
    setCorrectness(wasRight ? 'right' : 'wrong')
    setPhase('grade')
  }

  function revealOpenAnswer() {
    if (!card || card.type !== 'open' || phase !== 'prompt') return
    setPhase('grade')
  }

  function markOpenCorrectness(value: Correctness) {
    if (!card || card.type !== 'open' || phase !== 'grade') return
    setCorrectness(value)
  }

  if (phase === 'summary') {
    const accuracy =
      summary.completed === 0 ? null : summary.correct / summary.completed
    return (
      <section className="study-layout study-layout-session">
        <div className="session-summary">
          <p className="muted">
            {summary.endedEarly ? 'Ended early' : 'Session complete'}
          </p>
          <p className="hero-num">{formatAccuracy(accuracy)}</p>
          <p className="hero-cap">
            {summary.completed === 0
              ? 'No cards were finished, so nothing was counted.'
              : `${summary.correct} of ${summary.completed} correct`}
          </p>
          <button
            type="button"
            className="button primary cta"
            onClick={() => onFinish(summary)}
          >
            Done
          </button>
        </div>
      </section>
    )
  }

  const cardNumber = Math.min(completed.length + 1, plannedSize)

  return (
    <section className="study-layout study-layout-session">
      <header className="session-bar">
        <button
          type="button"
          className="page-link"
          disabled={busy}
          onClick={endSessionEarly}
        >
          End
        </button>
        <span className="page-title">
          {cardNumber} of {plannedSize}
        </span>
        <button
          type="button"
          className="page-link"
          disabled={!card || busy}
          onClick={() => {
            if (card) onAskAboutCard(card)
          }}
        >
          Tutor
        </button>
      </header>
      <div
        className="session-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPct}
        aria-label="Session progress"
      >
        <span style={{ width: `${progressPct}%` }} />
      </div>

      <div ref={stageRef} className="panel study-stage session-stage">
        {!card ? (
          <div className="empty-state">
            <h2>Session interrupted</h2>
            <p className="muted">
              A card from this session is no longer available.
            </p>
            <button
              type="button"
              className="button primary"
              onClick={endSessionEarly}
            >
              End
            </button>
          </div>
        ) : (
          <>
            <div className="session-stage-body">
              <h2 className="question">{card.question}</h2>

              {card.type === 'multiple' ? (
                <>
                  <div
                    className="choices"
                    role="group"
                    aria-label="Answer choices"
                  >
                    {card.options.map((option) => {
                      const multiSelect = card.correctOptionIds.length > 1
                      const selected = selectedOptionIds.includes(option.id)
                      const showResult = phase === 'grade'
                      const isCorrect = card.correctOptionIds.includes(
                        option.id,
                      )
                      let className = 'choice'
                      if (showResult && isCorrect) className += ' choice-correct'
                      if (showResult && selected && !isCorrect) {
                        className += ' choice-wrong'
                      }
                      if (selected) className += ' choice-selected'
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={className}
                          aria-pressed={multiSelect ? selected : undefined}
                          disabled={phase !== 'prompt'}
                          onClick={() => chooseOption(option.id)}
                        >
                          {option.text}
                        </button>
                      )
                    })}
                  </div>
                  {card.correctOptionIds.length > 1 && phase === 'prompt' ? (
                    <div className="open-prompt">
                      <button
                        type="button"
                        className="button primary"
                        disabled={selectedOptionIds.length === 0}
                        onClick={checkMultipleAnswer}
                      >
                        Check answer
                      </button>
                    </div>
                  ) : null}
                </>
              ) : null}

              {card.type === 'trueFalse' ? (
                <div
                  className="choices true-false-choices"
                  role="group"
                  aria-label="True or false"
                >
                  {([true, false] as const).map((value) => {
                    const selected = selectedBoolean === value
                    const showResult = phase === 'grade'
                    const isCorrect = value === card.correctBoolean
                    let className = 'choice'
                    if (showResult && isCorrect) className += ' choice-correct'
                    if (showResult && selected && !isCorrect) {
                      className += ' choice-wrong'
                    }
                    if (selected) className += ' choice-selected'
                    return (
                      <button
                        key={value ? 'true' : 'false'}
                        type="button"
                        className={className}
                        disabled={phase !== 'prompt'}
                        onClick={() => chooseBoolean(value)}
                      >
                        {value ? 'True' : 'False'}
                      </button>
                    )
                  })}
                </div>
              ) : null}

              {card.type === 'open' && phase === 'prompt' ? (
                <div className="open-prompt">
                  <button
                    type="button"
                    className="button primary"
                    onClick={revealOpenAnswer}
                  >
                    Reveal answer
                  </button>
                </div>
              ) : null}
            </div>

            <div className="session-stage-actions">
              {phase === 'grade' ? (
                <div className="grade-panel">
                  {card.type === 'open' ? (
                    <>
                      <p className="answer-reveal">{card.answer}</p>
                      {correctness === null ? (
                        <div className="grade-actions self-grade-actions">
                          <button
                            type="button"
                            className="button primary"
                            onClick={() => markOpenCorrectness('right')}
                          >
                            Right
                          </button>
                          <button
                            type="button"
                            className="button danger"
                            onClick={() => markOpenCorrectness('wrong')}
                          >
                            Wrong
                          </button>
                        </div>
                      ) : (
                        <>
                          <p
                            className={
                              correctness === 'right' ? 'ok' : 'error'
                            }
                          >
                            {correctness === 'right' ? 'Correct.' : 'Not quite.'}
                          </p>
                          <DifficultyChoices
                            busy={busy}
                            onSelect={(difficulty) => submitRating(difficulty)}
                          />
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <p className={correctness === 'right' ? 'ok' : 'error'}>
                        {correctness === 'right' ? 'Correct.' : 'Not quite.'}
                      </p>
                      <p className="answer-reveal">{card.answer}</p>
                      <DifficultyChoices
                        busy={busy}
                        onSelect={(difficulty) => submitRating(difficulty)}
                      />
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
