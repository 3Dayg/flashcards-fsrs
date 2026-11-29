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
}

export function Settings({
  cards,
  reviews,
  tutorKeySaved,
  onKeyChange,
  onImport,
}: SettingsProps) {
  return (
    <section className="page">
      <h1 className="large-title">Settings</h1>
      <TutorKeySettings saved={tutorKeySaved} onChange={onKeyChange} />
      <DeckTransfer cards={cards} reviews={reviews} onImport={onImport} />
      <p className="muted small settings-note">
        Cards stay on this device. No account.
      </p>
    </section>
  )
}
