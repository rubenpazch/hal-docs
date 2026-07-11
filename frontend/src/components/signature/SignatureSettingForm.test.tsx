import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SignatureSettingForm from './SignatureSettingForm'
import { DEFAULT_SIGNATURE_VALUES, type SignerPreview } from '@/types/signatureSetting'

const signer: SignerPreview = { name: 'Ruben Paz', dni: '45603792' }

function setup(overrides = {}) {
  const onChange = vi.fn()
  const value = { ...DEFAULT_SIGNATURE_VALUES, ...overrides }
  render(<SignatureSettingForm value={value} onChange={onChange} signer={signer} />)
  return { onChange, value }
}

describe('SignatureSettingForm', () => {
  it('renders the live preview alongside the controls', () => {
    setup()
    expect(screen.getByTestId('signature-preview')).toBeInTheDocument()
    expect(screen.getByText('Vista previa')).toBeInTheDocument()
  })

  it('emits the updated accent color on change', () => {
    const { onChange } = setup()
    const input = screen.getByLabelText('Color de acento')
    fireEvent.change(input, { target: { value: '#ff0000' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ accent_color: '#ff0000' }))
  })

  it('toggles the QR checkbox', async () => {
    const { onChange } = setup({ show_qr: true })
    await userEvent.click(screen.getByRole('checkbox', { name: /Mostrar código QR/i }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ show_qr: false }))
  })

  it('removes a field when its checkbox is unchecked', async () => {
    const { onChange } = setup({ fields: ['nombre', 'dni', 'fecha'] })
    await userEvent.click(screen.getByRole('checkbox', { name: 'DNI' }))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ['nombre', 'fecha'] }),
    )
  })

  it('adds a field preserving the canonical order', async () => {
    const { onChange } = setup({ fields: ['nombre', 'fecha'] })
    await userEvent.click(screen.getByRole('checkbox', { name: 'Cargo' }))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ fields: ['nombre', 'cargo', 'fecha'] }),
    )
  })

  it('emits a new width', () => {
    const { onChange } = setup()
    const input = screen.getByLabelText('Ancho')
    fireEvent.change(input, { target: { value: '300' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ width: 300 }))
  })

  it('shows the logo file input only when show_logo is on and onLogoSelect is provided', () => {
    const onChange = vi.fn()
    const onLogoSelect = vi.fn()
    const { rerender } = render(
      <SignatureSettingForm
        value={{ ...DEFAULT_SIGNATURE_VALUES, show_logo: false }}
        onChange={onChange}
        signer={signer}
        onLogoSelect={onLogoSelect}
      />,
    )
    expect(screen.queryByLabelText('Subir logo')).not.toBeInTheDocument()

    rerender(
      <SignatureSettingForm
        value={{ ...DEFAULT_SIGNATURE_VALUES, show_logo: true }}
        onChange={onChange}
        signer={signer}
        onLogoSelect={onLogoSelect}
      />,
    )
    expect(screen.getByLabelText('Subir logo')).toBeInTheDocument()
  })
})
