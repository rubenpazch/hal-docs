import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import type { Delegation } from '@/types/delegation'
import DelegationCard from './DelegationCard'

function buildDelegation(overrides: Partial<Delegation> = {}): Delegation {
  return {
    id: 1,
    starts_at: '2026-07-01T00:00:00Z',
    ends_at: '2026-07-15T00:00:00Z',
    can_sign: false,
    reason: 'Vacaciones',
    active: true,
    created_at: '2026-07-01T00:00:00Z',
    titular: { id: 1, nombre: 'Ana', apellido: 'Pérez', full_name: 'Ana Pérez' },
    encargado: { id: 2, nombre: 'Luis', apellido: 'Gómez', full_name: 'Luis Gómez' },
    ...overrides,
  }
}

describe('DelegationCard', () => {
  it('shows the encargado from the titular perspective', () => {
    render(<DelegationCard delegation={buildDelegation()} perspective="titular" />)
    expect(screen.getByText('Encargado')).toBeInTheDocument()
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument()
  })

  it('shows the titular from the encargado perspective', () => {
    render(<DelegationCard delegation={buildDelegation()} perspective="encargado" />)
    expect(screen.getByText('Titular')).toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
  })

  it('marks active vs inactive', () => {
    const { rerender } = render(<DelegationCard delegation={buildDelegation({ active: true })} />)
    expect(screen.getByText('Activa')).toBeInTheDocument()
    rerender(<DelegationCard delegation={buildDelegation({ active: false })} />)
    expect(screen.getByText('Inactiva')).toBeInTheDocument()
  })

  it('shows a signing indicator when can_sign is true', () => {
    render(<DelegationCard delegation={buildDelegation({ can_sign: true })} />)
    expect(screen.getByText(/con firma/i)).toBeInTheDocument()
  })

  it('renders the reason', () => {
    render(<DelegationCard delegation={buildDelegation()} />)
    expect(screen.getByText('Vacaciones')).toBeInTheDocument()
  })

  it('calls onRevoke with the id when the revoke button is clicked', async () => {
    const user = userEvent.setup()
    const onRevoke = vi.fn()
    render(<DelegationCard delegation={buildDelegation()} onRevoke={onRevoke} />)
    await user.click(screen.getByRole('button', { name: /revocar/i }))
    expect(onRevoke).toHaveBeenCalledWith(1)
  })

  it('does not render a revoke button without onRevoke', () => {
    render(<DelegationCard delegation={buildDelegation()} />)
    expect(screen.queryByRole('button', { name: /revocar/i })).not.toBeInTheDocument()
  })
})
