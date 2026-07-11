import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import BandejaTabs from './BandejaTabs'

const tabs = [
  { value: 'asignados', label: 'Asignados', count: 3 },
  { value: 'por_recepcionar', label: 'Por recepcionar', count: 0 },
]

describe('BandejaTabs', () => {
  it('renders all tab labels', () => {
    render(<BandejaTabs tabs={tabs} active="asignados" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: /asignados/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /por recepcionar/i })).toBeInTheDocument()
  })

  it('marks the active tab as selected', () => {
    render(<BandejaTabs tabs={tabs} active="asignados" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: /asignados/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /por recepcionar/i })).toHaveAttribute('aria-selected', 'false')
  })

  it('renders counts', () => {
    render(<BandejaTabs tabs={tabs} active="asignados" onChange={() => {}} />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('calls onChange with the tab value when clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<BandejaTabs tabs={tabs} active="asignados" onChange={onChange} />)
    await user.click(screen.getByRole('tab', { name: /por recepcionar/i }))
    expect(onChange).toHaveBeenCalledWith('por_recepcionar')
  })
})
