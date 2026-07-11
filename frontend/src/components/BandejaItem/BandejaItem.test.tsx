import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect } from 'vitest'
import type { Document } from '@/types/document'
import BandejaItem from './BandejaItem'

function buildDoc(overrides: Partial<Document> = {}): Document {
  return {
    id: 1,
    document_number: 'MEM-2026-00001',
    subject: 'Solicitud de vacaciones',
    status: 'derivado',
    document_type: { id: 1, name: 'Memorándum', code: 'MEM', is_active: true },
    area: { id: 2, name: 'Contabilidad', area_type: 'departamento' },
    ...overrides,
  } as unknown as Document
}

function renderItem(doc: Document, action?: React.ReactNode) {
  return render(
    <MemoryRouter>
      <BandejaItem doc={doc} action={action} />
    </MemoryRouter>,
  )
}

describe('BandejaItem', () => {
  it('renders the document number, type and subject', () => {
    renderItem(buildDoc())
    expect(screen.getByText('MEM-2026-00001')).toBeInTheDocument()
    expect(screen.getByText('Memorándum')).toBeInTheDocument()
    expect(screen.getByText('Solicitud de vacaciones')).toBeInTheDocument()
  })

  it('links the subject to the detail page', () => {
    renderItem(buildDoc())
    expect(screen.getByRole('link', { name: /solicitud de vacaciones/i }))
      .toHaveAttribute('href', '/tramites/1')
  })

  it('shows the area name', () => {
    renderItem(buildDoc())
    expect(screen.getByText('Contabilidad')).toBeInTheDocument()
  })

  it('renders the proveído badge when there is a current assignment', () => {
    renderItem(buildDoc({
      current_assignment: {
        id: 5, task_type: 'para_vb', status: 'pendiente', assigned_at: '2026-07-09T10:00:00Z',
        assignee: { id: 3, nombre: 'Ana', apellido: 'Pérez', full_name: 'Ana Pérez' },
      },
    }))
    expect(screen.getByText('Para V.B.')).toBeInTheDocument()
  })

  it('renders the provided action slot', () => {
    renderItem(buildDoc(), <button type="button">Recepcionar</button>)
    expect(screen.getByRole('button', { name: /recepcionar/i })).toBeInTheDocument()
  })
})
