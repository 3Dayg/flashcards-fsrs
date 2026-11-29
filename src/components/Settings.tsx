import { DeckTransfer } from './DeckTransfer'
import { TutorKeySettings } from './TutorKeySettings'
import type { DeckBackup } from '../lib/backup'
import type { Flashcard, ReviewEvent } from '../types'

type SettingsProps = {
  cards: Flashcard[]
  reviews: ReviewEvent[]
  tutorKeySaved: boolean
  onKeyChange: () => void
  onImport: (doc: DeckBackup) => Promise<{ cards: number; reviews: number }>
  onClose: () => void
}

export function Settings({
  cards,
  reviews,
  tutorKeySaved,
  onKeyChange,
  onImport,
  onClose,
}: SettingsProps) {
  return (
    <section className="page">
      <header className="page-nav">
        <button type="button" className="page-link" onClick={onClose}>
          Study
        </button>
        <h1 className="page-title">Settings</h1>
        <span className="page-title balance" aria-hidden="true">
          Study
        </span>
      </header>
      <TutorKeySettings saved={tutorKeySaved} onChange={onKeyChange} />
      <DeckTransfer cards={cards} reviews={reviews} onImport={onImport} />
      <p className="muted small settings-note">
        Cards stay on this device. No account.
      </p>
    </section>
  )
}
