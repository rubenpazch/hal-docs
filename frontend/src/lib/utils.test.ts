import { describe, it, expect } from 'vitest'
import { getInitials } from './utils'

describe('getInitials', () => {
  it('returns the first letters of the first two words', () => {
    expect(getInitials('Ana Pérez')).toBe('AP')
    expect(getInitials('Ana María Pérez')).toBe('AM')
  })

  it('uppercases the result', () => {
    expect(getInitials('ana pérez')).toBe('AP')
  })

  it('handles a single word', () => {
    expect(getInitials('Ana')).toBe('A')
  })

  it('collapses extra whitespace', () => {
    expect(getInitials('  Ana   Pérez  ')).toBe('AP')
  })

  it('returns an empty string for an empty name', () => {
    expect(getInitials('')).toBe('')
  })
})
