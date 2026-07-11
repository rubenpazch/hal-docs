import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import ReceiveButton from './ReceiveButton'

describe('ReceiveButton', () => {
  it('renders the default label', () => {
    render(<ReceiveButton onConfirm={() => {}} />)
    expect(screen.getByRole('button', { name: /recepcionar/i })).toBeInTheDocument()
  })

  it('shows an inline confirmation when clicked', async () => {
    const user = userEvent.setup()
    render(<ReceiveButton onConfirm={() => {}} />)
    await user.click(screen.getByRole('button', { name: /recepcionar/i }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('calls onConfirm when confirmed', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ReceiveButton onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: /recepcionar/i }))
    await user.click(screen.getByRole('button', { name: /recepcionar/i }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('hides the confirmation on cancel', async () => {
    const user = userEvent.setup()
    render(<ReceiveButton onConfirm={() => {}} />)
    await user.click(screen.getByRole('button', { name: /recepcionar/i }))
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('is disabled when the disabled prop is set', () => {
    render(<ReceiveButton onConfirm={() => {}} disabled />)
    expect(screen.getByRole('button', { name: /recepcionar/i })).toBeDisabled()
  })
})
