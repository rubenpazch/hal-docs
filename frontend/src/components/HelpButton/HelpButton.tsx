import { HelpCircle } from 'lucide-react'
import styles from './HelpButton.module.css'

interface Props {
  onClick: () => void
  /** Texto accesible (aria-label). */
  label?: string
}

/** Pequeño botón de ícono que abre ayuda contextual (drawer, tooltip, etc.). */
export default function HelpButton({ onClick, label = 'Ver ayuda' }: Props) {
  return (
    <button type="button" className={styles.btn} onClick={onClick} aria-label={label}>
      <HelpCircle size={15} aria-hidden />
    </button>
  )
}
