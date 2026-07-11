import { CalendarClock, PenLine } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Delegation } from '@/types/delegation'
import AssigneeChip from '../AssigneeChip/AssigneeChip'
import styles from './DelegationCard.module.css'

interface Props {
  delegation: Delegation
  /** Which side to highlight: the encargado (default) or the titular. */
  perspective?: 'titular' | 'encargado'
  onRevoke?: (id: number) => void
  revoking?: boolean
}

function fmt(iso: string) {
  return format(parseISO(iso), "dd MMM yyyy", { locale: es })
}

export default function DelegationCard({
  delegation,
  perspective = 'titular',
  onRevoke,
  revoking = false,
}: Props) {
  const counterpart = perspective === 'titular' ? delegation.encargado : delegation.titular
  const roleLabel = perspective === 'titular' ? 'Encargado' : 'Titular'

  return (
    <div className={styles.card} data-active={delegation.active}>
      <div className={styles.main}>
        <div className={styles.top}>
          <span className={styles.role}>{roleLabel}</span>
          <span className={`${styles.state} ${delegation.active ? styles.on : styles.off}`}>
            {delegation.active ? 'Activa' : 'Inactiva'}
          </span>
          {delegation.can_sign && (
            <span className={styles.sign}><PenLine size={12} aria-hidden /> Con firma</span>
          )}
        </div>

        <AssigneeChip name={counterpart.full_name} />

        <div className={styles.range}>
          <CalendarClock size={13} aria-hidden />
          {fmt(delegation.starts_at)} — {fmt(delegation.ends_at)}
        </div>

        {delegation.reason && <p className={styles.reason}>{delegation.reason}</p>}
      </div>

      {onRevoke && (
        <button
          type="button"
          className={styles.revoke}
          onClick={() => onRevoke(delegation.id)}
          disabled={revoking}
        >
          Revocar
        </button>
      )}
    </div>
  )
}
