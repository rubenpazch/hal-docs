import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import VistoBuenoButton from './VistoBuenoButton'

describe('VistoBuenoButton', () => {
  it('renders the default label', () => {
    render(<VistoBuenoButton onConfirm={() => {}} />)
    expect(screen.getByRole('button', { name: /dar v\.b\./i })).toBeInTheDocument()
  })

  it('shows an inline confirmation when clicked', async () => {
    const user = userEvent.setup()
    render(<VistoBuenoButton onConfirm={() => {}} />)
    await user.click(screen.getByRole('button', { name: /dar v\.b\./i }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('calls onConfirm when confirmed', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<VistoBuenoButton onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: /dar v\.b\./i }))
    await user.click(screen.getByRole('button', { name: /dar v\.b\./i }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('hides the confirmation on cancel', async () => {
    const user = userEvent.setup()
    render(<VistoBuenoButton onConfirm={() => {}} />)
    await user.click(screen.getByRole('button', { name: /dar v\.b\./i }))
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('is disabled when the disabled prop is set', () => {
    render(<VistoBuenoButton onConfirm={() => {}} disabled />)
    expect(screen.getByRole('button', { name: /dar v\.b\./i })).toBeDisabled()
  })
})
