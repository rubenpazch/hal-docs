import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import styles from './Select.module.css'

export interface SelectOption {
  value: string | number
  label: string
}

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: SelectOption[]
  placeholder?: string
  /** Node rendered next to the label (e.g. a help/info button). */
  labelAction?: ReactNode
}

/** Labeled select with options + optional placeholder. forwardRef for RHF. */
const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { label, error, options, placeholder, labelAction, id, className, ...rest },
  ref,
) {
  const autoId = useId()
  const selectId = id ?? autoId
  return (
    <div className={styles.field}>
      {label && (
        <div className={styles.labelRow}>
          <label htmlFor={selectId} className={styles.label}>{label}</label>
          {labelAction}
        </div>
      )}
      <select
        id={selectId}
        ref={ref}
        className={`${styles.select} ${error ? styles.selectError : ''} ${className ?? ''}`.trim()}
        aria-invalid={error ? true : undefined}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
})

export default Select
