import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { Eye, EyeOff } from 'lucide-react'
import styles from './TextField.module.css'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  /** Node rendered next to the label (e.g. a help/info button). */
  labelAction?: ReactNode
}

/**
 * Labeled text input with error/hint slots and a built-in password reveal
 * toggle. forwardRef so it drops into react-hook-form via {...register()}.
 */
const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, hint, labelAction, id, type = 'text', className, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const isPassword = type === 'password'
  const [reveal, setReveal] = useState(false)
  const effectiveType = isPassword && reveal ? 'text' : type

  return (
    <div className={styles.field}>
      {label && (
        <div className={styles.labelRow}>
          <label htmlFor={inputId} className={styles.label}>{label}</label>
          {labelAction}
        </div>
      )}
      <div className={styles.control}>
        <input
          id={inputId}
          ref={ref}
          type={effectiveType}
          className={`${styles.input} ${error ? styles.inputError : ''} ${className ?? ''}`.trim()}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
      {error ? (
        <span className={styles.error}>{error}</span>
      ) : hint ? (
        <span className={styles.hint}>{hint}</span>
      ) : null}
    </div>
  )
})

export default TextField
