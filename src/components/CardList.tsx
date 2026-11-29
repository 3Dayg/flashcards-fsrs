import { formatDue } from '../lib/fsrs'
import type { Flashcard } from '../types'

type CardListProps = {
  cards: Flashcard[]
  onEdit: (card: Flashcard) => void
}

export function CardList({ cards, onEdit }: CardListProps) {
  if (cards.length === 0) {
    return (
      <p className="muted empty-copy">
        No flashcards yet. Use New to add one.
      </p>
    )
  }

  return (
    <ul className="card-list group">
      {cards.map((card) => {
        const topic =
          card.tags.length > 0 ? card.tags.join(', ') : 'untagged'
        return (
          <li key={card.id}>
            <button
              type="button"
              className="row library-row"
              onClick={() => onEdit(card)}
            >
              <span className="k">
                {card.question}
                <span className="sub">
                  {topic} · {formatDue(card.fsrs)}
                </span>
              </span>
              <span className="v" aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
