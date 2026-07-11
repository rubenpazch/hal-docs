import type { ReactNode } from 'react'
import { AlertTriangle, Info, XCircle, CheckCircle2 } from 'lucide-react'
import styles from './AlertBanner.module.css'

export type AlertVariant = 'info' | 'warning' | 'error' | 'success'

const ICONS = {
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
  success: CheckCircle2,
}

interface Props {
  variant?: AlertVariant
  children: ReactNode
}

/** Banner de aviso reutilizable con variantes info / warning / error / success. */
export default function AlertBanner({ variant = 'info', children }: Props) {
  const Icon = ICONS[variant]
  return (
    <div
      className={`${styles.banner} ${styles[variant]}`}
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
    >
      <Icon size={16} className={styles.icon} aria-hidden />
      <div className={styles.content}>{children}</div>
    </div>
  )
}
