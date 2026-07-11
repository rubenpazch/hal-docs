import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import AlertBanner from './AlertBanner'

describe('AlertBanner', () => {
  it('renders its content', () => {
    render(<AlertBanner variant="warning">Sin área asignada</AlertBanner>)
    expect(screen.getByText('Sin área asignada')).toBeInTheDocument()
  })

  it('uses role="alert" for warning and error variants', () => {
    const { rerender } = render(<AlertBanner variant="warning">msg</AlertBanner>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(<AlertBanner variant="error">msg</AlertBanner>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('uses role="status" for info variant', () => {
    render(<AlertBanner variant="info">msg</AlertBanner>)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
