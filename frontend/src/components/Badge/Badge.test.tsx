import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import Badge from './Badge'

describe('Badge', () => {
  it('renders the label', () => {
    render(<Badge label="Hola" />)
    expect(screen.getByText('Hola')).toBeInTheDocument()
  })

  it('always applies the base badge class', () => {
    render(<Badge label="x" />)
    expect(screen.getByText('x').className).toContain('badge')
  })

  it('merges an extra className', () => {
    render(<Badge label="x" className="extra" />)
    const el = screen.getByText('x')
    expect(el.className).toContain('badge')
    expect(el.className).toContain('extra')
  })

  it('forwards data-* attributes', () => {
    render(<Badge label="x" data-status="derivado" data-variant="document" />)
    const el = screen.getByText('x')
    expect(el).toHaveAttribute('data-status', 'derivado')
    expect(el).toHaveAttribute('data-variant', 'document')
  })

  it('accepts ReactNode as label', () => {
    render(<Badge label={<strong>bold</strong>} />)
    expect(screen.getByText('bold').tagName).toBe('STRONG')
  })
})
