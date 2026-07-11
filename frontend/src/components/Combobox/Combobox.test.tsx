import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import Combobox from './Combobox'

const options = [
  { value: '1', label: 'Contabilidad' },
  { value: '2', label: 'Gerencia General' },
  { value: '3', label: 'Recursos Humanos' },
]

describe('Combobox', () => {
  it('shows the selected label when a value is set', () => {
    render(<Combobox options={options} value="2" onChange={() => {}} label="Área" />)
    expect(screen.getByRole('combobox')).toHaveValue('Gerencia General')
  })

  it('opens and lists all options on focus', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} value="" onChange={() => {}} />)
    await user.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option')).toHaveLength(3)
  })

  it('filters options as the user types', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} value="" onChange={() => {}} />)
    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByRole('combobox'), 'rec')
    const opts = screen.getAllByRole('option')
    expect(opts).toHaveLength(1)
    expect(opts[0]).toHaveTextContent('Recursos Humanos')
  })

  it('calls onChange with the selected value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Combobox options={options} value="" onChange={onChange} />)
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByText('Contabilidad'))
    expect(onChange).toHaveBeenCalledWith('1')
  })

  it('shows the empty message when nothing matches', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} value="" onChange={() => {}} emptyText="Nada" />)
    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByRole('combobox'), 'zzz')
    expect(screen.getByText('Nada')).toBeInTheDocument()
  })

  it('renders a labelAction next to the label', () => {
    render(
      <Combobox
        options={options}
        value=""
        onChange={() => {}}
        label="Área"
        labelAction={<button>?</button>}
      />,
    )
    expect(screen.getByRole('button', { name: '?' })).toBeInTheDocument()
  })

  it('with allowCustom, displays the raw value and accepts typed text on Enter', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Combobox options={options} value="" onChange={onChange} allowCustom />)
    const input = screen.getByRole('combobox')
    await user.click(input)
    await user.type(input, 'Ministerio de Salud')
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('Ministerio de Salud')
  })

  it('with allowCustom, shows the value as free text (not looked up in options)', () => {
    render(<Combobox options={options} value="Nombre Externo" onChange={() => {}} allowCustom />)
    expect(screen.getByRole('combobox')).toHaveValue('Nombre Externo')
  })
})
