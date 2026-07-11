import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import SummaryPanel, { type SummaryItem } from './SummaryPanel'

const items: SummaryItem[] = [
  { label: 'Tipo', value: 'Oficio' },
  { label: 'Prioridad', value: 'Media' },
  { label: 'Destinatario', value: undefined },
]

describe('SummaryPanel', () => {
  it('renders the title and item values', () => {
    render(<SummaryPanel title="Resumen del trámite" items={items} />)
    expect(screen.getByText('Resumen del trámite')).toBeInTheDocument()
    expect(screen.getByText('Oficio')).toBeInTheDocument()
    expect(screen.getByText('Media')).toBeInTheDocument()
  })

  it('shows the empty placeholder for missing values', () => {
    render(<SummaryPanel items={items} emptyText="—" />)
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })

  it('renders a footnote when provided', () => {
    render(<SummaryPanel items={items} footnote="Datos inferidos de tu sesión" />)
    expect(screen.getByText('Datos inferidos de tu sesión')).toBeInTheDocument()
  })
})
