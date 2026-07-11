import { useState } from 'react'
import { BadgeCheck } from 'lucide-react'
import ConfirmInline from '../ConfirmInline/ConfirmInline'
import styles from './VistoBuenoButton.module.css'

interface Props {
  onConfirm: () => void
  loading?: boolean
  disabled?: boolean
  label?: string
  confirmMessage?: string
}

/**
 * Small reusable action for a coordinator/chief to approve (Visto Bueno) a
 * document sitting in "para_despacho". Reuses the shared ConfirmInline strip.
 */
export default function VistoBuenoButton({
  onConfirm,
  loading = false,
  disabled = false,
  label = 'Dar V.B.',
  confirmMessage = '¿Dar el visto bueno a este documento?',
}: Props) {
  const [confirming, setConfirming] = useState(false)

  if (confirming) {
    return (
      <ConfirmInline
        message={confirmMessage}
        confirmLabel={label}
        loading={loading}
        onConfirm={onConfirm}
        onCancel={() => setConfirming(false)}
      />
    )
  }

  return (
    <button
      type="button"
      className={styles.btn}
      onClick={() => setConfirming(true)}
      disabled={disabled}
    >
      <BadgeCheck size={14} aria-hidden />
      {label}
    </button>
  )
}
