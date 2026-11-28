import { useRef, useState, type FormEvent } from 'react'

import { clearTutorKey, hasTutorKey, saveTutorKey } from '../lib/tutorKey'

type TutorKeySettingsProps = {
  onClose: () => void
  onChange: () => void
}

export function TutorKeySettings({ onClose, onChange }: TutorKeySettingsProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState(() => hasTutorKey())
  const [error, setError] = useState<string | null>(null)

  function save(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      saveTutorKey(draft)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the key.')
      return
    }
    setDraft('')
    setSaved(true)
    onChange()
  }

  function remove() {
    clearTutorKey()
    setDraft('')
    setSaved(false)
    setError(null)
    onChange()
  }

  function replace() {
    setDraft('')
    setError(null)
    inputRef.current?.focus()
  }

  return (
    <div className="tutor-layer tutor-key-layer" role="presentation">
      <section
        className="panel tutor-key-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutor-key-title"
      >
        <div className="tutor-key-heading">
          <div>
            <p className="eyebrow">Settings</p>
            <h2 id="tutor-key-title">Tutor key</h2>
          </div>
          <button type="button" className="button ghost compact" onClick={onClose}>
            Close
          </button>
        </div>
        <p className={saved ? 'ok' : 'muted'}>
          {saved ? 'Key saved on this device' : 'No key yet'}
        </p>
        <ol className="tutor-steps">
          <li>
            Open{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
            >
              Google AI Studio API keys
            </a>{' '}
            and sign in. No credit card.
          </li>
          <li>Accept the terms if asked. Skip Set up billing so the key stays free.</li>
          <li>Copy the key, paste it here, and save. The field clears after save.</li>
        </ol>
        <p className="muted small">
          Free-tier prompts may be used by Google to improve its products. The key
          stays in this browser only and is left out of deck backups.
        </p>
        <form className="tutor-key-form" onSubmit={save}>
          <label className="field">
            <span>{saved ? 'Replace key' : 'Gemini API key'}</span>
            <input
              ref={inputRef}
              type="password"
              name="tutor-gemini-key"
              autoComplete="off"
              spellCheck={false}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={saved ? 'Paste a new key to replace it' : 'Paste your key'}
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <div className="tutor-key-actions">
            <button type="submit" className="button primary" disabled={!draft.trim()}>
              Save
            </button>
            <button
              type="button"
              className="button ghost"
              disabled={!saved}
              onClick={replace}
            >
              Replace
            </button>
            <button
              type="button"
              className="button danger"
              disabled={!saved}
              onClick={remove}
            >
              Remove
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
