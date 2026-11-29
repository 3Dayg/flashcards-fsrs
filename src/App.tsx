import { useMemo, useState, type ReactNode } from 'react'

import { CardForm } from './components/CardForm'
import { CardList } from './components/CardList'
import { DeckTransfer } from './components/DeckTransfer'
import { StudyDashboard } from './components/StudyDashboard'
import { StudySession } from './components/StudySession'
import { TutorChat } from './components/TutorChat'
import { TutorKeySettings } from './components/TutorKeySettings'
import { useFlashcards } from './hooks/useFlashcards'
import type { TutorTurn } from './lib/tutor'
import { hasTutorKey } from './lib/tutorKey'
import type {
  AppView,
  Flashcard,
  PracticeSession,
  SessionPreset,
} from './types'

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export default function App() {
  const {
    cards,
    reviews,
    tags,
    selectedTags,
    practicePool,
    studyPool,
    progress,
    loading,
    error,
    addCard,
    editCard,
    removeCard,
    importBackup,
    startSession,
    reviewCard,
    toggleTag,
    clearTags,
  } = useFlashcards()

  const [view, setView] = useState<AppView>('study')
  const [editing, setEditing] = useState<Flashcard | null>(null)
  const [session, setSession] = useState<PracticeSession | null>(null)
  const [tutorOpen, setTutorOpen] = useState(false)
  const [tutorCard, setTutorCard] = useState<Flashcard | null>(null)
  const [tutorMessages, setTutorMessages] = useState<TutorTurn[]>([])
  const [keySettingsOpen, setKeySettingsOpen] = useState(false)
  const [tutorKeySaved, setTutorKeySaved] = useState(() => hasTutorKey())

  const cardsById = useMemo(() => {
    const map = new Map<string, Flashcard>()
    for (const card of cards) map.set(card.id, card)
    return map
  }, [cards])

  const dueByTag = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const card of studyPool) {
      for (const tag of card.tags) {
        counts[tag] = (counts[tag] ?? 0) + 1
      }
    }
    return counts
  }, [studyPool])

  function beginSession(preset: SessionPreset) {
    const next = startSession(preset)
    if (next) setSession(next)
  }

  function leaveStudyViews() {
    setSession(null)
  }

  const shellClass = [
    'app-shell',
    view === 'study' && !session ? 'study-home' : null,
    session ? 'session-active' : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={shellClass}>
      <div className="atmosphere" aria-hidden="true" />
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">Flashcards FSRS</p>
          <p className="brand-sub">Local spaced-repetition deck — no account.</p>
        </div>
        <nav className="nav" aria-label="Primary">
          <button
            type="button"
            className={view === 'study' ? 'nav-link active' : 'nav-link'}
            aria-label="Study"
            title="Study"
            onClick={() => setView('study')}
          >
            <NavIcon>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </NavIcon>
          </button>
          <button
            type="button"
            className={
              view === 'library' || view === 'create' || view === 'edit'
                ? 'nav-link active'
                : 'nav-link'
            }
            aria-label="Library"
            title="Library"
            onClick={() => {
              setEditing(null)
              leaveStudyViews()
              setView('library')
            }}
          >
            <NavIcon>
              <rect x="3" y="4" width="7" height="16" rx="1.5" />
              <rect x="14" y="4" width="7" height="16" rx="1.5" />
            </NavIcon>
          </button>
          <button
            type="button"
            className={tutorOpen ? 'nav-link active' : 'nav-link'}
            aria-label="Tutor"
            title="Tutor"
            aria-pressed={tutorOpen}
            onClick={() => {
              setTutorCard(null)
              setTutorOpen(true)
            }}
          >
            <NavIcon>
              <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
            </NavIcon>
          </button>
        </nav>
      </header>

      <main id="main" className="main">
        {loading ? <p className="muted">Loading your local deck…</p> : null}
        {error ? <p className="error">{error}</p> : null}

        {!loading && view === 'study' && !session ? (
          <StudyDashboard
            dueCount={studyPool.length}
            availableCount={practicePool.length}
            tags={tags}
            selectedTags={selectedTags}
            dueByTag={dueByTag}
            progress={progress}
            onToggleTag={toggleTag}
            onClearTags={clearTags}
            onStart={beginSession}
          />
        ) : null}

        {!loading && view === 'study' && session ? (
          <StudySession
            key={session.id}
            session={session}
            cardsById={cardsById}
            onReview={reviewCard}
            onAskAboutCard={(card) => {
              setTutorCard(card)
              setTutorOpen(true)
            }}
            onFinish={() => setSession(null)}
          />
        ) : null}

        {!loading && view === 'library' ? (
          <section className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Library</p>
                <h2>Your flashcards</h2>
              </div>
              <div className="section-heading-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    setEditing(null)
                    setView('create')
                  }}
                >
                  New card
                </button>
              </div>
            </div>
            <DeckTransfer
              cards={cards}
              reviews={reviews}
              onImport={importBackup}
            />
            <CardList
              cards={cards}
              onEdit={(card) => {
                setEditing(card)
                setView('edit')
              }}
              onDelete={(id) => {
                void removeCard(id)
              }}
            />
          </section>
        ) : null}

        {!loading && (view === 'create' || view === 'edit') ? (
          <section>
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  {view === 'edit' ? 'Edit' : 'Create'}
                </p>
                <h2>{view === 'edit' ? 'Update flashcard' : 'New flashcard'}</h2>
              </div>
            </div>
            <CardForm
              key={editing?.id ?? 'new'}
              initial={editing ?? undefined}
              submitLabel={view === 'edit' ? 'Update card' : 'Create card'}
              onCancel={() => {
                setEditing(null)
                setView('library')
              }}
              onSubmit={async (input) => {
                if (editing) {
                  await editCard(editing.id, input)
                } else {
                  await addCard(input)
                }
                setEditing(null)
                setView('library')
              }}
            />
          </section>
        ) : null}
      </main>

      <footer className="footer muted small">
        <p>
          Cards stay in IndexedDB on this device. Deployable as a static GitHub
          Pages site.
        </p>
        <button
          type="button"
          className="button ghost compact"
          onClick={() => setKeySettingsOpen(true)}
        >
          Tutor key
        </button>
      </footer>

      {tutorOpen ? (
        <TutorChat
          card={tutorCard}
          hasKey={tutorKeySaved}
          messages={tutorMessages}
          onMessages={setTutorMessages}
          onClose={() => setTutorOpen(false)}
          onOpenKeySettings={() => setKeySettingsOpen(true)}
        />
      ) : null}
      {keySettingsOpen ? (
        <TutorKeySettings
          onClose={() => setKeySettingsOpen(false)}
          onChange={() => setTutorKeySaved(hasTutorKey())}
        />
      ) : null}
    </div>
  )
}
