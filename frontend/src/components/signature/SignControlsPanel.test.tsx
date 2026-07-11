import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SignControlsPanel from './SignControlsPanel'

function setup(overrides: Partial<React.ComponentProps<typeof SignControlsPanel>> = {}) {
  const props = {
    page: 1,
    numPages: 3,
    onPageChange: vi.fn(),
    rotation: 0 as const,
    onRotationChange: vi.fn(),
    password: '',
    onPasswordChange: vi.fn(),
    onSign: vi.fn(),
    signing: false,
    positionChosen: false,
    ...overrides,
  }
  render(<SignControlsPanel {...props} />)
  return props
}

describe('SignControlsPanel', () => {
  it('shows the current page and total', () => {
    setup({ page: 2, numPages: 5 })
    expect(screen.getByText('2 / 5')).toBeInTheDocument()
  })

  it('disables the previous button on the first page', () => {
    setup({ page: 1 })
    expect(screen.getByLabelText('Página anterior')).toBeDisabled()
  })

  it('advances the page', async () => {
    const { onPageChange } = setup({ page: 1, numPages: 3 })
    await userEvent.click(screen.getByLabelText('Página siguiente'))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('changes the orientation', async () => {
    const { onRotationChange } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Vertical der.' }))
    expect(onRotationChange).toHaveBeenCalledWith(270)
  })

  it('emits password changes', async () => {
    const { onPasswordChange } = setup()
    await userEvent.type(screen.getByLabelText('Contraseña del certificado'), 'a')
    expect(onPasswordChange).toHaveBeenCalledWith('a')
  })

  it('toggles password visibility', async () => {
    setup({ password: 'secret' })
    const input = screen.getByLabelText('Contraseña del certificado')
    expect(input).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByLabelText('Mostrar contraseña'))
    expect(input).toHaveAttribute('type', 'text')
  })

  it('disables signing until a position is chosen and a password is set', () => {
    const { rerender } = renderPanel({ password: '', positionChosen: false })
    expect(screen.getByRole('button', { name: /Firmar documento/i })).toBeDisabled()

    rerender({ password: 'x', positionChosen: true })
    expect(screen.getByRole('button', { name: /Firmar documento/i })).toBeEnabled()
  })

  it('shows a hint until a position is chosen', () => {
    setup({ positionChosen: false })
    expect(screen.getByText(/Haz clic sobre el documento/i)).toBeInTheDocument()
  })

  it('calls onSign when enabled and clicked', async () => {
    const { onSign } = setup({ password: 'x', positionChosen: true })
    await userEvent.click(screen.getByRole('button', { name: /Firmar documento/i }))
    expect(onSign).toHaveBeenCalledOnce()
  })
})

// Helper that supports re-rendering with updated props for the enable/disable test.
function renderPanel(overrides: Partial<React.ComponentProps<typeof SignControlsPanel>>) {
  const base = {
    page: 1,
    numPages: 3,
    onPageChange: vi.fn(),
    rotation: 0 as const,
    onRotationChange: vi.fn(),
    password: '',
    onPasswordChange: vi.fn(),
    onSign: vi.fn(),
    signing: false,
    positionChosen: false,
  }
  const utils = render(<SignControlsPanel {...base} {...overrides} />)
  return {
    rerender: (next: Partial<React.ComponentProps<typeof SignControlsPanel>>) =>
      utils.rerender(<SignControlsPanel {...base} {...overrides} {...next} />),
  }
}
