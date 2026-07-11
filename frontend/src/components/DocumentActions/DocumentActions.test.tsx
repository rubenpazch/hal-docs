import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi } from 'vitest'
import DocumentActions from './DocumentActions'
import type { Document, DocumentStatus } from '@/types/document'

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { areas: [], users: [] } }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
  },
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ALL_ACTIONS = ['recepcionar', 'asignar', 'derivar', 'enviar_despacho', 'visto_bueno', 'anular']

function makeDoc(
  status: DocumentStatus,
  permitted: string[] = ALL_ACTIONS,
  area = { id: 5, name: 'Contabilidad', area_type: 'departamento' },
): Document {
  return {
    id: 233,
    status,
    area,
    permitted_actions: permitted,
  } as unknown as Document
}

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('DocumentActions', () => {
  it('shows Recepcionar when a document is derivado', () => {
    renderWithClient(<DocumentActions doc={makeDoc('derivado')} />)
    expect(screen.getByRole('button', { name: /recepcionar/i })).toBeInTheDocument()
  })

  it('shows Derivar and Anular for an admin on an en_proceso document', () => {
    renderWithClient(<DocumentActions doc={makeDoc('en_proceso')} />)
    expect(screen.getByRole('button', { name: /derivar/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /anular/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /asignar/i })).toBeInTheDocument()
  })

  it('shows Visto Bueno when a document is para_despacho', () => {
    renderWithClient(<DocumentActions doc={makeDoc('para_despacho')} />)
    expect(screen.getByRole('button', { name: /v\.b\./i })).toBeInTheDocument()
  })

  it('opens the derivar panel with an area selector', async () => {
    const user = userEvent.setup()
    renderWithClient(<DocumentActions doc={makeDoc('en_proceso')} />)
    await user.click(screen.getByRole('button', { name: /derivar/i }))
    expect(screen.getByLabelText(/área destino/i)).toBeInTheDocument()
  })

  it('renders nothing when the user has no permitted actions', () => {
    const { container } = renderWithClient(<DocumentActions doc={makeDoc('en_proceso', [])} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing on a terminal (anulado) document', () => {
    const { container } = renderWithClient(<DocumentActions doc={makeDoc('anulado')} />)
    expect(container).toBeEmptyDOMElement()
  })
})

