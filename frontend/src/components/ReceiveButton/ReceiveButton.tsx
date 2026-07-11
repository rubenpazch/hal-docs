import { useState } from 'react'
import { Inbox } from 'lucide-react'
import ConfirmInline from '../ConfirmInline/ConfirmInline'
import styles from './ReceiveButton.module.css'

interface Props {
  /** Called when the user confirms the reception. */
  onConfirm: () => void
  loading?: boolean
  disabled?: boolean
  /** Button + confirm label. Defaults to "Recepcionar". */
  label?: string
  confirmMessage?: string
}

/**
 * Small reusable action that receives (accepts) a derived document.
 * Reuses the shared ConfirmInline strip instead of a browser alert.
 */
export default function ReceiveButton({
  onConfirm,
  loading = false,
  disabled = false,
  label = 'Recepcionar',
  confirmMessage = '¿Confirmar la recepción de este documento?',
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
      <Inbox size={14} aria-hidden />
      {label}
    </button>
  )
}
