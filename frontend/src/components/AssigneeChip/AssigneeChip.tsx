import { getInitials } from '@/lib/utils'
import styles from './AssigneeChip.module.css'

interface Props {
  /** Full display name of the assignee. */
  name: string
  /** Optional caption below/next to the name (e.g. a proveído or role). */
  caption?: string
  className?: string
}

/** Small avatar + name chip for showing who holds/works a document. */
export default function AssigneeChip({ name, caption, className }: Props) {
  return (
    <span className={`${styles.chip} ${className ?? ''}`.trim()} title={name}>
      <span className={styles.avatar} aria-hidden>{getInitials(name)}</span>
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        {caption && <span className={styles.caption}>{caption}</span>}
      </span>
    </span>
  )
}
