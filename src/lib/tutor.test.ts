import { afterEach, describe, expect, it, vi } from 'vitest'

import { newFsrsCard } from './fsrs'
import {
  TUTOR_ENDPOINT,
  TUTOR_MODEL,
  buildTutorInstruction,
  requestTutorReply,
} from './tutor'
import { clearTutorKey, readTutorKey, saveTutorKey } from './tutorKey'
import type { Flashcard } from '../types'

function sampleCard(): Flashcard {
  const now = '2026-03-01T12:00:00.000Z'
  return {
    id: 'card_test',
    type: 'multiple',
    question: 'What does stability mean in FSRS?',
    answer: 'How long a memory is likely to last.',
    options: [
      { id: 'opt_a', text: 'A fixed review calendar' },
      { id: 'opt_b', text: 'How long a memory is likely to last' },
    ],
    correctOptionIds: ['opt_b'],
    tags: ['fsrs', 'memory'],
    createdAt: now,
    updatedAt: now,
    fsrs: newFsrsCard(new Date(now)),
  }
}

afterEach(() => {
  localStorage.clear()
})

describe('buildTutorInstruction', () => {
  it('includes the card and tells the model not to lead with the answer key', () => {
    const instruction = buildTutorInstruction(sampleCard())
    expect(instruction).toContain('What does stability mean in FSRS?')
    expect(instruction).toContain('fsrs, memory')
    expect(instruction).toContain('A fixed review calendar')
    expect(instruction).toContain('Do not lead with the answer key')
    expect(instruction).toContain('How long a memory is likely to last.')
  })

  it('answers directly when no card is attached', () => {
    const instruction = buildTutorInstruction(null)
    expect(instruction).toContain('No flashcard is attached')
    expect(instruction).not.toContain('Answer key')
  })
})

describe('tutor key storage', () => {
  it('saves a trimmed key and can clear it', () => {
    saveTutorKey('  gemini-key  ')
    expect(readTutorKey()).toBe('gemini-key')
    clearTutorKey()
    expect(readTutorKey()).toBeNull()
  })

  it('rejects an empty key', () => {
    expect(() => saveTutorKey('   ')).toThrow(/required/)
  })
})

describe('requestTutorReply', () => {
  it('posts the key header and gemini-3.8-flash model', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'Stability is durability.' }] } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    )

    const reply = await requestTutorReply({
      apiKey: 'test-key',
      instruction: 'Teach briefly.',
      turns: [{ role: 'user', text: 'What is stability?' }],
      fetchImpl,
    })

    expect(reply).toBe('Stability is durability.')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(TUTOR_ENDPOINT)
    expect(url).toContain(TUTOR_MODEL)
    expect(url).not.toContain('test-key')
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'x-goog-api-key': 'test-key',
    })
    const body = JSON.parse(String(init.body)) as {
      systemInstruction: { parts: Array<{ text: string }> }
      contents: Array<{ role: string; parts: Array<{ text: string }> }>
    }
    expect(body.systemInstruction.parts[0]?.text).toBe('Teach briefly.')
    expect(body.contents[0]).toEqual({
      role: 'user',
      parts: [{ text: 'What is stability?' }],
    })
  })

  it('maps a daily cap to a rate-limit error', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            error: { status: 'RESOURCE_EXHAUSTED', message: 'quota exceeded' },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        ),
    )

    await expect(
      requestTutorReply({
        apiKey: 'test-key',
        instruction: 'Teach briefly.',
        turns: [{ role: 'user', text: 'Again' }],
        fetchImpl,
      }),
    ).rejects.toMatchObject({
      kind: 'rate-limit',
      message: expect.stringMatching(/daily free-tier cap/),
    })
  })

  it('maps a rejected key to an auth error', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            error: { status: 'UNAUTHENTICATED', message: 'API key not valid' },
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
    )

    await expect(
      requestTutorReply({
        apiKey: 'bad-key',
        instruction: 'Teach briefly.',
        turns: [{ role: 'user', text: 'Hello' }],
        fetchImpl,
      }),
    ).rejects.toMatchObject({ kind: 'auth' })
  })
})
