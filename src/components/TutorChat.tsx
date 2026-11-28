import { useState, type FormEvent } from 'react'

import {
  TutorRequestError,
  buildTutorInstruction,
  requestTutorReply,
  type TutorTurn,
} from '../lib/tutor'
import { readTutorKey } from '../lib/tutorKey'
import type { Flashcard } from '../types'

type TutorChatProps = {
  card: Flashcard | null
  hasKey: boolean
  messages: TutorTurn[]
  onMessages: (messages: TutorTurn[]) => void
  onClose: () => void
  onOpenKeySettings: () => void
}

export function TutorChat({
  card,
  hasKey,
  messages,
  onMessages,
  onClose,
  onOpenKeySettings,
}: TutorChatProps) {
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    const apiKey = readTutorKey()
    if (!text || busy || !apiKey) return

    const turns: TutorTurn[] = [...messages, { role: 'user', text }]
    onMessages(turns)
    setDraft('')
    setBusy(true)
    setError(null)
    try {
      const reply = await requestTutorReply({
        apiKey,
        instruction: buildTutorInstruction(card),
        turns,
      })
      onMessages([...turns, { role: 'model', text: reply }])
    } catch (err) {
      setError(
        err instanceof TutorRequestError
          ? err.message
          : 'The tutor request failed.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="tutor-layer" role="presentation">
      <section
        className="panel tutor-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutor-title"
      >
        <div className="tutor-key-heading">
          <div>
            <p className="eyebrow">Tutor</p>
            <h2 id="tutor-title">Ask Gemini</h2>
          </div>
          <div className="tutor-heading-actions">
            <button
              type="button"
              className="button ghost compact"
              onClick={onOpenKeySettings}
            >
              Tutor key
            </button>
            <button type="button" className="button ghost compact" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <p className="muted small">
          {card
            ? `Using this card: ${card.question}`
            : 'No card attached. Ask a general question.'}
        </p>
        {!hasKey ? (
          <div className="tutor-key-prompt">
            <p>Add a Gemini key before asking. Open Tutor key in the footer.</p>
            <button type="button" className="button primary" onClick={onOpenKeySettings}>
              Add a Gemini key
            </button>
          </div>
        ) : null}
        <div className="tutor-log" aria-live="polite">
          {messages.length === 0 ? (
            <p className="muted small">
              Ask about a concept. Replies stay in this page until you reload.
            </p>
          ) : (
            messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={
                  message.role === 'user'
                    ? 'tutor-bubble tutor-bubble-user'
                    : 'tutor-bubble tutor-bubble-model'
                }
              >
                {message.text}
              </p>
            ))
          )}
          {busy ? <p className="muted small">Thinking…</p> : null}
        </div>
        {error ? <p className="error">{error}</p> : null}
        <form className="tutor-compose" onSubmit={(event) => void send(event)}>
          <label className="field">
            <span className="visually-hidden">Message</span>
            <textarea
              rows={3}
              value={draft}
              disabled={!hasKey || busy}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={hasKey ? 'Ask a question' : 'Save a Gemini key first'}
            />
          </label>
          <button
            type="submit"
            className="button primary"
            disabled={!hasKey || busy || !draft.trim()}
          >
            Send
          </button>
        </form>
      </section>
    </div>
  )
}
