export interface Percent {
  x: number
  y: number
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value))
}

/**
 * Converts a pointer position into a 0–100 percentage relative to a rendered
 * page rectangle. Pure and framework-agnostic so it can be unit-tested.
 */
export function pointToPercent(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): Percent {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 }
  return {
    x: clamp(((clientX - rect.left) / rect.width) * 100),
    y: clamp(((clientY - rect.top) / rect.height) * 100),
  }
}
