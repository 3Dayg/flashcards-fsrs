const STORAGE_KEY = 'flashcards-fsrs.geminiKey'

/** Read the Gemini key saved in this browser, if one exists. */
export function readTutorKey(): string | null {
  const value = localStorage.getItem(STORAGE_KEY)
  const key = value?.trim() ?? ''
  return key ? key : null
}

export function hasTutorKey(): boolean {
  return readTutorKey() !== null
}

/** Store a trimmed key. Empty input is rejected and does not clear a saved key. */
export function saveTutorKey(key: string): void {
  const trimmed = key.trim()
  if (!trimmed) {
    throw new Error('A Gemini API key is required.')
  }
  localStorage.setItem(STORAGE_KEY, trimmed)
}

export function clearTutorKey(): void {
  localStorage.removeItem(STORAGE_KEY)
}
