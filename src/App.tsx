import { useMemo, useState, type ReactNode } from 'react'

import { CardForm } from './components/CardForm'
import { CardList } from './components/CardList'
import { Settings } from './components/Settings'
import { StudyDashboard } from './components/StudyDashboard'
import { StudySession } from './components/StudySession'
import { TutorChat } from './components/TutorChat'
import { useFlashcards } from './hooks/useFlashcards'
import type { TutorTurn } from './lib/tutor'
import { hasTutorKey } from './lib/tutorKey'
import type {
  AppView,
  Flashcard,
  PracticeSession,
  SessionPreset,
} from './types'

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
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

  function goLibrary() {
    setEditing(null)
    setSession(null)
    setView('library')
  }

  function goStudy() {
    setView('study')
  }

  function goCreate() {
    setEditing(null)
    setSession(null)
    setView('create')
  }

  function goSettings() {
    setView('settings')
  }

  const inSession = view === 'study' && Boolean(session)
  const hideTabs = inSession || view === 'create' || view === 'edit'

  const shellClass = [
    'app-shell',
    view === 'study' && !session ? 'study-home' : null,
    inSession ? 'session-active' : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={shellClass}>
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
          <section className="page">
            <header className="page-nav trail">
              <button type="button" className="page-link" onClick={goCreate}>
                Add
              </button>
            </header>
            <h1 className="large-title">Library</h1>
            <p className="page-caption muted">
              {cards.length === 1 ? '1 card' : `${cards.length} cards`}
            </p>
            <CardList
              cards={cards}
              onEdit={(card) => {
                setEditing(card)
                setView('edit')
              }}
            />
          </section>
        ) : null}

        {!loading && (view === 'create' || view === 'edit') ? (
          <section className="page">
            <CardForm
              key={editing?.id ?? 'new'}
              initial={editing ?? undefined}
              submitLabel={view === 'edit' ? 'Save' : 'Add'}
              onCancel={goLibrary}
              onDelete={
                editing
                  ? async () => {
                      if (
                        !window.confirm(
                          'Delete this flashcard? This cannot be undone.',
                        )
                      ) {
                        return
                      }
                      await removeCard(editing.id)
                      setEditing(null)
                      setView('library')
                    }
                  : undefined
              }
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

        {!loading && view === 'settings' ? (
          <Settings
            cards={cards}
            reviews={reviews}
            tutorKeySaved={tutorKeySaved}
            onKeyChange={() => setTutorKeySaved(hasTutorKey())}
            onImport={importBackup}
          />
        ) : null}
      </main>

      {hideTabs ? null : (
        <nav className="tabbar" aria-label="App">
          <button
            type="button"
            className={view === 'study' ? 'tab current' : 'tab'}
            aria-current={view === 'study' ? 'page' : undefined}
            onClick={goStudy}
          >
            <TabIcon>
              <path d="M4 19V8l8-5 8 5v11" />
              <path d="M9 19v-6h6v6" />
            </TabIcon>
            Study
          </button>
          <button
            type="button"
            className={view === 'library' ? 'tab current' : 'tab'}
            aria-current={view === 'library' ? 'page' : undefined}
            onClick={goLibrary}
          >
            <TabIcon>
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <path d="M8 9h8M8 13h8M8 17h5" />
            </TabIcon>
            Library
          </button>
          <button
            type="button"
            className={view === 'settings' ? 'tab current' : 'tab'}
            aria-current={view === 'settings' ? 'page' : undefined}
            onClick={goSettings}
          >
            <TabIcon>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </TabIcon>
            Settings
          </button>
        </nav>
      )}

      {tutorOpen ? (
        <TutorChat
          card={tutorCard}
          hasKey={tutorKeySaved}
          messages={tutorMessages}
          onMessages={setTutorMessages}
          onClose={() => setTutorOpen(false)}
          onOpenKeySettings={() => {
            setTutorOpen(false)
            setView('settings')
          }}
        />
      ) : null}
    </div>
  )
}
