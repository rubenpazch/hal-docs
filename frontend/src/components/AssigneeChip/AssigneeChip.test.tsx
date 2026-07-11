import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import AssigneeChip from './AssigneeChip'

describe('AssigneeChip', () => {
  it('renders the name', () => {
    render(<AssigneeChip name="Ana Pérez" />)
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
  })

  it('shows the initials of the first two words', () => {
    render(<AssigneeChip name="Ana María Pérez" />)
    expect(screen.getByText('AM')).toBeInTheDocument()
  })

  it('renders an optional caption', () => {
    render(<AssigneeChip name="Ana Pérez" caption="Para V.B." />)
    expect(screen.getByText('Para V.B.')).toBeInTheDocument()
  })

  it('does not render a caption when omitted', () => {
    const { container } = render(<AssigneeChip name="Ana Pérez" />)
    expect(container.querySelectorAll('span')).not.toHaveLength(0)
    expect(screen.queryByText('Para V.B.')).not.toBeInTheDocument()
  })
})
