import { describe, it, expect } from 'vitest'
import { pointToPercent } from './signaturePlacement'

const rect = { left: 100, top: 50, width: 200, height: 400 }

describe('pointToPercent', () => {
  it('maps a point to a percentage within the rectangle', () => {
    expect(pointToPercent(rect, 200, 250)).toEqual({ x: 50, y: 50 })
  })

  it('maps the top-left corner to 0,0', () => {
    expect(pointToPercent(rect, 100, 50)).toEqual({ x: 0, y: 0 })
  })

  it('clamps points outside the rectangle to the 0–100 range', () => {
    expect(pointToPercent(rect, 0, 0)).toEqual({ x: 0, y: 0 })
    expect(pointToPercent(rect, 9999, 9999)).toEqual({ x: 100, y: 100 })
  })

  it('returns 0,0 for a zero-sized rectangle', () => {
    expect(pointToPercent({ left: 0, top: 0, width: 0, height: 0 }, 10, 10)).toEqual({ x: 0, y: 0 })
  })
})
