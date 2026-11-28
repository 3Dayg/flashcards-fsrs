import { CARD_TYPE_LABELS, type Flashcard } from '../types'

export const TUTOR_MODEL = 'gemini-3.8-flash'

export const TUTOR_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${TUTOR_MODEL}:generateContent`

/** Keep replies short. Thinking tokens, if the model uses them, share this cap. */
const MAX_OUTPUT_TOKENS = 1024

export type TutorTurn = {
  role: 'user' | 'model'
  text: string
}

export type TutorErrorKind = 'rate-limit' | 'auth' | 'network' | 'empty' | 'unknown'

export class TutorRequestError extends Error {
  readonly kind: TutorErrorKind

  constructor(kind: TutorErrorKind, message: string) {
    super(message)
    this.name = 'TutorRequestError'
    this.kind = kind
  }
}

/**
 * System instruction for one tutor turn.
 * When a card is attached, its answer is context only and must not lead the reply.
 */
export function buildTutorInstruction(card: Flashcard | null): string {
  const lines = [
    'You are a tutor inside a flashcard app. Explain concepts clearly and briefly across subjects.',
    'Say when you are unsure. Do not invent citations.',
  ]

  if (!card) {
    lines.push('No flashcard is attached. Answer the user directly.')
    return lines.join('\n')
  }

  lines.push(
    'A flashcard is attached. Use it as context.',
    'Teach the concept. Do not lead with the answer key unless the user asks you to check an answer.',
    `Card type: ${CARD_TYPE_LABELS[card.type]}`,
    `Tags: ${card.tags.length > 0 ? card.tags.join(', ') : '(none)'}`,
    `Question: ${card.question}`,
  )

  if (card.type === 'multiple') {
    lines.push('Choices:')
    for (const option of card.options) {
      lines.push(`- ${option.text}`)
    }
    const correct = card.options.filter((option) =>
      card.correctOptionIds.includes(option.id),
    )
    if (correct.length > 0) {
      lines.push(
        `Correct choice (context only): ${correct.map((option) => option.text).join(', ')}`,
      )
    }
  }

  if (card.type === 'trueFalse') {
    lines.push(
      `Correct value (context only): ${card.correctBoolean ? 'True' : 'False'}`,
    )
  }

  lines.push(`Answer key (context only): ${card.answer}`)
  return lines.join('\n')
}

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> }
  }>
  promptFeedback?: { blockReason?: string }
  error?: { status?: string; message?: string }
}

function replyText(body: GeminiResponse): string {
  const parts = body.candidates?.[0]?.content?.parts ?? []
  return parts
    .map((part) => part.text ?? '')
    .join('')
    .trim()
}

function errorKind(status: number, code: string, message: string): TutorErrorKind {
  if (
    status === 429 ||
    code === 'RESOURCE_EXHAUSTED' ||
    /quota|rate limit|resource exhausted/i.test(message)
  ) {
    return 'rate-limit'
  }
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    code === 'UNAUTHENTICATED' ||
    code === 'PERMISSION_DENIED' ||
    /api key|unauthenticated|permission/i.test(message)
  ) {
    return 'auth'
  }
  return 'unknown'
}

function messageFor(kind: TutorErrorKind): string {
  if (kind === 'rate-limit') {
    return "Gemini's daily free-tier cap is reached. Try again later."
  }
  if (kind === 'auth') {
    return 'Gemini rejected the key. Check the key in Tutor key settings.'
  }
  if (kind === 'network') {
    return 'The request failed. Check the key and your connection.'
  }
  if (kind === 'empty') {
    return 'Gemini returned an empty reply.'
  }
  return 'The tutor request failed.'
}

/** Send the thread to Gemini and return the reply text. */
export async function requestTutorReply(input: {
  apiKey: string
  instruction: string
  turns: TutorTurn[]
  fetchImpl?: typeof fetch
}): Promise<string> {
  const fetchImpl = input.fetchImpl ?? fetch
  const turns = input.turns.filter((turn) => turn.text.trim())
  if (turns.length === 0) {
    throw new TutorRequestError('unknown', 'A message is required.')
  }

  let response: Response
  try {
    response = await fetchImpl(TUTOR_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': input.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.instruction }] },
        contents: turns.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    })
  } catch {
    throw new TutorRequestError('network', messageFor('network'))
  }

  let body: GeminiResponse = {}
  try {
    body = (await response.json()) as GeminiResponse
  } catch {
    body = {}
  }

  if (!response.ok) {
    const code = body.error?.status ?? ''
    const detail = body.error?.message ?? ''
    const kind = errorKind(response.status, code, detail)
    throw new TutorRequestError(kind, messageFor(kind))
  }

  if (body.promptFeedback?.blockReason) {
    throw new TutorRequestError('unknown', messageFor('unknown'))
  }

  const text = replyText(body)
  if (!text) {
    throw new TutorRequestError('empty', messageFor('empty'))
  }
  return text
}
