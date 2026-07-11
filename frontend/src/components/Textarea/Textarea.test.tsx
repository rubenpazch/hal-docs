import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import Textarea from './Textarea'

describe('Textarea', () => {
  it('renders a label bound to the textarea', () => {
    render(<Textarea label="Observaciones" />)
    expect(screen.getByLabelText('Observaciones').tagName).toBe('TEXTAREA')
  })

  it('accepts typed text', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Notas" />)
    const el = screen.getByLabelText('Notas')
    await user.type(el, 'Hola')
    expect(el).toHaveValue('Hola')
  })

  it('shows an error and marks invalid', () => {
    render(<Textarea label="Notas" error="Muy corto" />)
    expect(screen.getByText('Muy corto')).toBeInTheDocument()
    expect(screen.getByLabelText('Notas')).toHaveAttribute('aria-invalid', 'true')
  })
})
