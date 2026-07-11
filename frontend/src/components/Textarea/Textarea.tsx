import { forwardRef, useId, type TextareaHTMLAttributes } from 'react'
import styles from './Textarea.module.css'

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

/** Labeled textarea with an error slot. forwardRef for react-hook-form. */
const Textarea = forwardRef<HTMLTextAreaElement, Props>(function Textarea(
  { label, error, id, rows = 3, className, ...rest },
  ref,
) {
  const autoId = useId()
  const textareaId = id ?? autoId
  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={textareaId} className={styles.label}>{label}</label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        rows={rows}
        className={`${styles.textarea} ${error ? styles.textareaError : ''} ${className ?? ''}`.trim()}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
})

export default Textarea
