import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import SignaturePreview from './SignaturePreview'
import { DEFAULT_SIGNATURE_VALUES, type SignerPreview } from '@/types/signatureSetting'

const signer: SignerPreview = {
  name: 'Ruben Paz',
  dni: '45603792',
  cargo: 'Ingeniero de sistemas',
  area: 'Área de Informática',
}

describe('SignaturePreview', () => {
  it('renders the configured fields', () => {
    render(<SignaturePreview setting={DEFAULT_SIGNATURE_VALUES} signer={signer} date="08/07/2026 23:22" />)
    expect(screen.getByText('Ruben Paz')).toBeInTheDocument()
    expect(screen.getByText('DNI: 45603792')).toBeInTheDocument()
    expect(screen.getByText('Ingeniero de sistemas')).toBeInTheDocument()
    expect(screen.getByText('Área de Informática')).toBeInTheDocument()
    expect(screen.getByText('Fecha: 08/07/2026 23:22')).toBeInTheDocument()
  })

  it('only renders fields present in the configuration', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, fields: ['nombre', 'fecha'] }}
        signer={signer}
        date="08/07/2026 23:22"
      />,
    )
    expect(screen.getByText('Ruben Paz')).toBeInTheDocument()
    expect(screen.queryByText('DNI: 45603792')).not.toBeInTheDocument()
    expect(screen.queryByText('Ingeniero de sistemas')).not.toBeInTheDocument()
  })

  it('shows the QR placeholder only when show_qr is enabled', () => {
    const { rerender } = render(
      <SignaturePreview setting={{ ...DEFAULT_SIGNATURE_VALUES, show_qr: true }} signer={signer} />,
    )
    expect(screen.getByTestId('signature-qr')).toBeInTheDocument()

    rerender(<SignaturePreview setting={{ ...DEFAULT_SIGNATURE_VALUES, show_qr: false }} signer={signer} />)
    expect(screen.queryByTestId('signature-qr')).not.toBeInTheDocument()
  })

  it('renders the logo image when show_logo is on and a logoUrl is provided', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, show_logo: true }}
        signer={signer}
        logoUrl="http://example.test/logo.png"
      />,
    )
    const img = screen.getByAltText('Logo institucional') as HTMLImageElement
    expect(img).toBeInTheDocument()
    expect(img.src).toContain('logo.png')
  })

  it('falls back to a placeholder when show_logo is on without a logoUrl', () => {
    render(
      <SignaturePreview setting={{ ...DEFAULT_SIGNATURE_VALUES, show_logo: true }} signer={signer} />,
    )
    expect(screen.getByText('LOGO')).toBeInTheDocument()
  })

  it('shows a default name when the signer name is empty', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, fields: ['nombre'] }}
        signer={{ name: '' }}
      />,
    )
    expect(screen.getByText('Nombre Apellido')).toBeInTheDocument()
  })

  it('applies the background color and border from the configuration', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, bg_color: '#ffeedd', accent_color: '#123456', show_border: true }}
        signer={signer}
      />,
    )
    const box = screen.getByTestId('signature-preview')
    expect(box).toHaveStyle({ backgroundColor: '#ffeedd' })
  })

  it('rotates the stamp and still renders the fields when rotation is 90', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, fields: ['nombre'] }}
        signer={signer}
        rotation={90}
      />,
    )
    const box = screen.getByTestId('signature-preview')
    expect(box.style.transform).toContain('rotate(-90deg)')
    expect(screen.getByText('Ruben Paz')).toBeInTheDocument()
  })

  it('uses a clockwise transform when rotation is 270', () => {
    render(
      <SignaturePreview
        setting={{ ...DEFAULT_SIGNATURE_VALUES, fields: ['nombre'] }}
        signer={signer}
        rotation={270}
      />,
    )
    expect(screen.getByTestId('signature-preview').style.transform).toContain('rotate(90deg)')
  })
})
