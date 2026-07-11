import type { HTMLAttributes, ReactNode } from 'react'
import styles from './Badge.module.css'

interface Props extends HTMLAttributes<HTMLSpanElement> {
  /** Text (or nodes) shown inside the pill. */
  label: ReactNode
  /** Extra classes — typically a color/variant class from the caller's CSS module. */
  className?: string
}

/**
 * Base pill primitive. Owns only the shape/typography of a badge.
 * Color variants are provided by callers via `className` + `data-*` attributes,
 * so the same primitive backs StatusBadge, TaskTypeBadge, etc.
 */
export default function Badge({ label, className, ...rest }: Props) {
  return (
    <span className={`${styles.badge} ${className ?? ''}`.trim()} {...rest}>
      {label}
    </span>
  )
}
