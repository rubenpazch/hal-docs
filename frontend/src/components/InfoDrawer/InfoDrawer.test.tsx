import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import InfoDrawer, { type InfoItem } from './InfoDrawer'

const items: InfoItem[] = [
  { title: 'Administrador', code: 'admin', detail: 'Acceso total.', meta: 'Todas las páginas' },
  { title: 'Gestor', code: 'manager', detail: 'Gestiona su área.' },
]

describe('InfoDrawer', () => {
  it('does not render its content when closed', () => {
    render(<InfoDrawer open={false} onClose={() => {}} title="Roles" items={items} />)
    expect(screen.queryByText('Administrador')).not.toBeInTheDocument()
  })

  it('renders the title, intro and items when open', () => {
    render(
      <InfoDrawer open onClose={() => {}} title="Roles del sistema" intro="Guía" items={items} />,
    )
    expect(screen.getByText('Roles del sistema')).toBeInTheDocument()
    expect(screen.getByText('Guía')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('Gestiona su área.')).toBeInTheDocument()
    expect(screen.getByText('Todas las páginas')).toBeInTheDocument()
  })

  it('calls onClose when the close button is clicked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<InfoDrawer open onClose={onClose} title="Roles" items={items} />)
    await user.click(screen.getByRole('button', { name: /cerrar/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
