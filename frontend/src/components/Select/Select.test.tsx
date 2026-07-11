import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import Select from './Select'

const options = [
  { value: 'a', label: 'Opción A' },
  { value: 'b', label: 'Opción B' },
]

describe('Select', () => {
  it('renders the label and options', () => {
    render(<Select label="Tipo" options={options} />)
    expect(screen.getByLabelText('Tipo')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Opción A' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Opción B' })).toBeInTheDocument()
  })

  it('renders a placeholder option when provided', () => {
    render(<Select label="Tipo" options={options} placeholder="Selecciona…" />)
    expect(screen.getByRole('option', { name: 'Selecciona…' })).toBeInTheDocument()
  })

  it('selects an option on change', async () => {
    const user = userEvent.setup()
    render(<Select label="Tipo" options={options} defaultValue="a" />)
    const select = screen.getByLabelText('Tipo')
    await user.selectOptions(select, 'b')
    expect(select).toHaveValue('b')
  })

  it('shows an error and marks invalid', () => {
    render(<Select label="Tipo" options={options} error="Requerido" />)
    expect(screen.getByText('Requerido')).toBeInTheDocument()
    expect(screen.getByLabelText('Tipo')).toHaveAttribute('aria-invalid', 'true')
  })
})
