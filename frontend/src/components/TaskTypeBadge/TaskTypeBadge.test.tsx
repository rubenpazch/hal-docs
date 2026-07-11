import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import TaskTypeBadge, { TASK_TYPE_OPTIONS } from './TaskTypeBadge'

describe('TaskTypeBadge', () => {
  it.each([
    ['por_revision',      'Para revisión'],
    ['para_atencion',     'Para atención'],
    ['para_vb',           'Para V.B.'],
    ['para_firma',        'Para firma'],
    ['para_conocimiento', 'Para conocimiento'],
    ['subsanar',          'Subsanar'],
  ])('renders the label for %s', (taskType, expected) => {
    render(<TaskTypeBadge taskType={taskType} />)
    expect(screen.getByText(expected)).toBeInTheDocument()
  })

  it('sets the data-task-type attribute', () => {
    render(<TaskTypeBadge taskType="para_vb" />)
    expect(screen.getByText('Para V.B.')).toHaveAttribute('data-task-type', 'para_vb')
  })

  it('falls back to the raw value when unknown', () => {
    render(<TaskTypeBadge taskType="otro" />)
    expect(screen.getByText('otro')).toBeInTheDocument()
  })

  it('reuses the shared Badge base class', () => {
    render(<TaskTypeBadge taskType="subsanar" />)
    expect(screen.getByText('Subsanar').className).toContain('badge')
  })

  it('accepts an extra className', () => {
    render(<TaskTypeBadge taskType="subsanar" className="extra" />)
    expect(screen.getByText('Subsanar').className).toContain('extra')
  })

  it('exposes one option per known task type', () => {
    expect(TASK_TYPE_OPTIONS).toHaveLength(6)
    expect(TASK_TYPE_OPTIONS.map((o) => o.value)).toContain('para_firma')
  })
})
