import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, it, expect, vi } from 'vitest'
import Checkbox from './Checkbox'

describe('Checkbox', () => {
  it('renders a label bound to the checkbox', () => {
    render(<Checkbox label="Puede firmar" />)
    expect(screen.getByLabelText('Puede firmar')).toBeInstanceOf(HTMLInputElement)
  })

  it('reflects the checked prop', () => {
    render(<Checkbox label="Activo" checked readOnly />)
    expect(screen.getByLabelText('Activo')).toBeChecked()
  })

  it('fires onChange when toggled', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Checkbox label="Opción" onChange={onChange} />)
    await user.click(screen.getByLabelText('Opción'))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('forwards the ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Checkbox label="X" ref={ref} />)
    expect(ref.current?.type).toBe('checkbox')
  })
})
