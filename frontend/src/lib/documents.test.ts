import { describe, it, expect } from 'vitest'
import { isPendingReception } from './documents'

describe('isPendingReception', () => {
  it('is true when derivado and not yet accepted', () => {
    expect(isPendingReception({ status: 'derivado', accepted_at: null })).toBe(true)
    expect(isPendingReception({ status: 'derivado', accepted_at: undefined })).toBe(true)
  })

  it('is false once accepted', () => {
    expect(isPendingReception({ status: 'derivado', accepted_at: '2026-07-09T10:00:00Z' })).toBe(false)
  })

  it('is false for non-derivado statuses', () => {
    expect(isPendingReception({ status: 'en_proceso', accepted_at: null })).toBe(false)
    expect(isPendingReception({ status: 'registrado', accepted_at: null })).toBe(false)
    expect(isPendingReception({ status: 'finalizado', accepted_at: null })).toBe(false)
  })
})
