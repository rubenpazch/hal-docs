import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Search, Check } from 'lucide-react'
import styles from './Combobox.module.css'

export interface ComboboxOption {
  value: string
  label: string
}

interface Props {
  label?: string
  error?: string
  options: ComboboxOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  /** Node rendered next to the label (e.g. a help/info button). */
  labelAction?: ReactNode
  emptyText?: string
  /**
   * When true the user can type a value that is not in the options (freeform).
   * The raw text becomes the value on Enter / blur. Options act as suggestions.
   */
  allowCustom?: boolean
}

/**
 * Searchable single-select (combobox). Reusable replacement for a native
 * `<select>` when the option list is long: type to filter, click or use the
 * keyboard to pick. Controlled via `value` / `onChange(value)`.
 *
 * With `allowCustom`, it behaves as a searchable free-text field: the options
 * are suggestions and any typed value is accepted (useful for a document
 * recipient that may be an internal user or an external name).
 */
export default function Combobox({
  label,
  error,
  options,
  value,
  onChange,
  placeholder = 'Selecciona…',
  disabled = false,
  labelAction,
  emptyText = 'Sin resultados',
  allowCustom = false,
}: Props) {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)

  const selectedLabel = useMemo(
    () => options.find((o) => o.value === value)?.label ?? '',
    [options, value],
  )
  // In free-text mode the value IS the displayed text.
  const displayValue = allowCustom ? value : selectedLabel

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q))
  }, [options, query])

  const commitCustom = (text: string) => {
    onChange(text.trim())
    setOpen(false)
    setQuery('')
  }

  // Close when clicking outside
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        if (allowCustom && query.trim()) {
          commitCustom(query)
        } else {
          setOpen(false)
          setQuery('')
        }
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allowCustom, query])

  const openMenu = () => {
    if (disabled) return
    setOpen(true)
    setQuery('')
    setHighlight(0)
  }

  const select = (opt: ComboboxOption) => {
    onChange(opt.value)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      openMenu()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[highlight]) select(filtered[highlight])
      else if (allowCustom && query.trim()) commitCustom(query)
    } else if (e.key === 'Escape') {
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div className={styles.field} ref={rootRef}>
      {label && (
        <div className={styles.labelRow}>
          <label htmlFor={id} className={styles.label}>{label}</label>
          {labelAction}
        </div>
      )}

      <div className={styles.control}>
        <Search size={14} className={styles.searchIcon} aria-hidden />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          autoComplete="off"
          disabled={disabled}
          className={`${styles.input} ${error ? styles.inputError : ''}`.trim()}
          placeholder={placeholder}
          value={open ? query : displayValue}
          onFocus={openMenu}
          onClick={openMenu}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setHighlight(0)
          }}
          onKeyDown={onKeyDown}
        />
        <ChevronDown size={16} className={styles.chevron} aria-hidden />
      </div>

      {open && (
        <ul className={styles.menu} id={`${id}-list`} role="listbox">
          {filtered.length === 0 ? (
            <li className={styles.empty}>{emptyText}</li>
          ) : (
            filtered.map((opt, i) => (
              <li
                key={opt.value}
                role="option"
                aria-selected={opt.value === value}
                className={`${styles.option} ${i === highlight ? styles.optionActive : ''}`.trim()}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  select(opt)
                }}
              >
                <span>{opt.label}</span>
                {opt.value === value && <Check size={14} className={styles.check} />}
              </li>
            ))
          )}
        </ul>
      )}

      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
