import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import type { Document } from '@/types/document'
import StatusBadge from '../StatusBadge/StatusBadge'
import TaskTypeBadge from '../TaskTypeBadge/TaskTypeBadge'
import AssigneeChip from '../AssigneeChip/AssigneeChip'
import styles from './BandejaItem.module.css'

interface Props {
  doc: Document
  /** Optional action rendered on the right (e.g. a ReceiveButton). */
  action?: ReactNode
}

/** Compact document row for the personal tray. Title links to the detail. */
export default function BandejaItem({ doc, action }: Props) {
  return (
    <div className={styles.item}>
      <div className={styles.main}>
        <div className={styles.meta}>
          <span className={styles.number}>{doc.document_number}</span>
          <span className={styles.type}>{doc.document_type.name}</span>
          <StatusBadge status={doc.status} />
          {doc.current_assignment && (
            <TaskTypeBadge taskType={doc.current_assignment.task_type} />
          )}
        </div>

        <Link to={`/tramites/${doc.id}`} className={styles.subject}>
          {doc.subject}
        </Link>

        <div className={styles.footer}>
          {doc.area && (
            <span className={styles.area}>
              <Building2 size={13} aria-hidden /> {doc.area.name}
            </span>
          )}
          {doc.current_assignee && (
            <AssigneeChip name={doc.current_assignee.full_name} />
          )}
        </div>
      </div>

      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
