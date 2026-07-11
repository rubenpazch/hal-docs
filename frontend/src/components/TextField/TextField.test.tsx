import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, it, expect } from 'vitest'
import TextField from './TextField'

describe('TextField', () => {
  it('renders a label associated with the input', () => {
    render(<TextField label="Correo" />)
    const input = screen.getByLabelText('Correo')
    expect(input).toBeInTheDocument()
  })

  it('shows an error message and marks the input invalid', () => {
    render(<TextField label="Correo" error="Requerido" />)
    expect(screen.getByText('Requerido')).toBeInTheDocument()
    expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a hint when there is no error', () => {
    render(<TextField label="DNI" hint="8 dígitos" />)
    expect(screen.getByText('8 dígitos')).toBeInTheDocument()
  })

  it('toggles password visibility', async () => {
    const user = userEvent.setup()
    render(<TextField label="Clave" type="password" />)
    const input = screen.getByLabelText('Clave')
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: /mostrar contraseña/i }))
    expect(input).toHaveAttribute('type', 'text')
  })

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextField label="X" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('forwards value and onChange', async () => {
    const user = userEvent.setup()
    render(<TextField label="Nombre" />)
    const input = screen.getByLabelText('Nombre')
    await user.type(input, 'Ana')
    expect(input).toHaveValue('Ana')
  })
})
