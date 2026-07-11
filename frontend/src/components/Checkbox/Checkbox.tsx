import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import styles from './Checkbox.module.css'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

/** Labeled checkbox. forwardRef for react-hook-form compatibility. */
const Checkbox = forwardRef<HTMLInputElement, Props>(function Checkbox(
  { label, id, className, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <label htmlFor={inputId} className={styles.wrap}>
      <input
        id={inputId}
        ref={ref}
        type="checkbox"
        className={`${styles.input} ${className ?? ''}`.trim()}
        {...rest}
      />
      <span className={styles.label}>{label}</span>
    </label>
  )
})

export default Checkbox
