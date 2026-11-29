import { useState } from 'react'

import { formatAccuracy } from '../lib/progress'
import type { ProgressStats, SessionPreset } from '../types'
import { SESSION_PRESETS } from '../types'
import { TagFilter } from './TagFilter'

type StudyDashboardProps = {
  dueCount: number
  availableCount: number
  tags: string[]
  selectedTags: string[]
  dueByTag: Record<string, number>
  progress: ProgressStats
  onToggleTag: (tag: string) => void
  onClearTags: () => void
  onStart: (preset: SessionPreset) => void
  onOpenSettings: () => void
}

function heroCaption(
  dueCount: number,
  total: number,
  availableCount: number,
  filtered: boolean,
): string {
  if (availableCount === 0) {
    return filtered ? 'No cards for selected tags' : 'No cards yet'
  }
  const library = `${total} in library`
  if (dueCount === 0) {
    return `0 due · ${library}`
  }
  return `${dueCount} due · ${library}`
}

export function StudyDashboard({
  dueCount,
  availableCount,
  tags,
  selectedTags,
  dueByTag,
  progress,
  onToggleTag,
  onClearTags,
  onStart,
  onOpenSettings,
}: StudyDashboardProps) {
  const [preset, setPreset] = useState<SessionPreset>(SESSION_PRESETS[0])
  const canStart = availableCount > 0
  const caption = heroCaption(
    dueCount,
    progress.total,
    availableCount,
    selectedTags.length > 0,
  )

  return (
    <section className="page study-dashboard">
      <header className="page-nav trail">
        <button type="button" className="page-link" onClick={onOpenSettings}>
          Settings
        </button>
      </header>
      <h1 className="large-title">Study</h1>
      <div className="hero">
        <p className="hero-num">{progress.dueNow}</p>
        <p className="hero-cap">{caption}</p>
      </div>
      <div className="seg" role="group" aria-label="Session size">
        {SESSION_PRESETS.map((value) => {
          const size = Math.min(value, availableCount)
          const disabled = !canStart
          const label = disabled
            ? `Use ${value}-card sessions, no cards available`
            : size < value
              ? `Use ${value}-card sessions, ${size} available`
              : `Use ${value}-card sessions`
          return (
            <button
              key={value}
              type="button"
              aria-pressed={preset === value}
              aria-label={label}
              disabled={disabled}
              onClick={() => setPreset(value)}
            >
              {value}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="button primary cta"
        disabled={!canStart}
        onClick={() => onStart(preset)}
      >
        Start
      </button>
      <TagFilter
        tags={tags}
        selected={selectedTags}
        onToggle={onToggleTag}
        onClear={onClearTags}
        dueByTag={dueByTag}
      />
      <div className="group">
        <div className="row">
          <span className="k">Today</span>
          <span className="v">
            {formatAccuracy(progress.today.accuracy)}
            {progress.today.reviews > 0
              ? ` · ${progress.today.reviews}`
              : ''}
          </span>
        </div>
        <div className="row">
          <span className="k">Streak</span>
          <span className="v">
            {progress.streakDays} day{progress.streakDays === 1 ? '' : 's'}
          </span>
        </div>
        <div className="row">
          <span className="k">Last 7 days</span>
          <span className="v">
            {formatAccuracy(progress.last7Days.accuracy)} ·{' '}
            {progress.last7Days.reviews}
          </span>
        </div>
      </div>
    </section>
  )
}
