import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { CardForm } from './CardForm'

describe('CardForm', () => {
  it('renders all card type options with accessible labels', () => {
    render(<CardForm onSubmit={vi.fn()} />)

    expect(screen.getByRole('radio', { name: 'Open question' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'True / false' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Multiple choice' })).toBeInTheDocument()
  })

  it('shows true/false correct-answer tiles when that type is selected', async () => {
    const user = userEvent.setup()
    render(<CardForm onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('radio', { name: 'True / false' }))

    expect(screen.getByRole('group', { name: 'Correct answer' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'True' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'False' })).toBeInTheDocument()
    expect(screen.queryByText('Multiple-choice options')).not.toBeInTheDocument()
  })

  it('shows multiple-choice options when that type is selected', async () => {
    const user = userEvent.setup()
    render(<CardForm onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('radio', { name: 'Multiple choice' }))

    expect(screen.getByText('Multiple-choice options')).toBeInTheDocument()
    expect(screen.getByLabelText('Mark option 1 as correct')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Correct answer' })).not.toBeInTheDocument()
  })

  it('submits every marked correct option', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<CardForm onSubmit={onSubmit} />)

    await user.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    await user.type(screen.getByLabelText('Question'), 'Which apply?')
    await user.type(
      screen.getByLabelText('Answer (shown after you choose)'),
      'Alpha and Beta',
    )
    await user.type(screen.getByPlaceholderText('Option 1'), 'Alpha')
    await user.type(screen.getByPlaceholderText('Option 2'), 'Beta')
    await user.type(screen.getByPlaceholderText('Option 3'), 'Gamma')
    await user.click(screen.getByLabelText('Mark option 2 as correct'))
    await user.click(screen.getByRole('button', { name: 'Save card' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'multiple',
        options: ['Alpha', 'Beta', 'Gamma'],
        correctIndexes: [0, 1],
      }),
    )
  })

  it('hides type-specific editors for open questions', async () => {
    const user = userEvent.setup()
    render(<CardForm onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('radio', { name: 'Multiple choice' }))
    await user.click(screen.getByRole('radio', { name: 'Open question' }))

    expect(screen.queryByText('Multiple-choice options')).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Correct answer' })).not.toBeInTheDocument()
    expect(
      screen.getByLabelText('Answer (revealed after you recall)'),
    ).toBeInTheDocument()
  })
})
