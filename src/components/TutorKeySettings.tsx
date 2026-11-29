import { useRef, useState, type FormEvent } from 'react'

import { clearTutorKey, saveTutorKey } from '../lib/tutorKey'

type TutorKeySettingsProps = {
  saved: boolean
  onChange: () => void
}

export function TutorKeySettings({ saved, onChange }: TutorKeySettingsProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')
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
    onChange()
  }

  function remove() {
    clearTutorKey()
    setDraft('')
    setError(null)
    onChange()
  }

  return (
    <div className="settings-block">
      <div className="group">
        <div className="row">
          <span className="k">Tutor key</span>
          <span className={saved ? 'v ok' : 'v'}>
            {saved ? 'Saved' : 'None'}
          </span>
        </div>
        <form className="tutor-key-form" onSubmit={save}>
          <label className="field inset">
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
          {error ? <p className="error inset">{error}</p> : null}
          <div className="row-actions">
            <button
              type="submit"
              className="button primary"
              disabled={!draft.trim()}
            >
              Save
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
      </div>
      <p className="muted small settings-note">
        Stored only in this browser and left out of backups.{' '}
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noreferrer"
        >
          Get a free Gemini key
        </a>
        .
      </p>
    </div>
  )
}
