import styles from './SummaryPanel.module.css'

export interface SummaryItem {
  label: string
  value?: string | null
  /** Resalta el valor (p. ej. datos inferidos de la sesión). */
  highlight?: boolean
}

interface Props {
  title?: string
  items: SummaryItem[]
  /** Texto para valores vacíos. */
  emptyText?: string
  /** Nota al pie opcional. */
  footnote?: string
}

/**
 * Panel lateral (sticky) que muestra un resumen de campos label → valor.
 * Reutilizable para formularios: se alimenta de los valores observados.
 */
export default function SummaryPanel({
  title = 'Resumen',
  items,
  emptyText = '—',
  footnote,
}: Props) {
  return (
    <aside className={styles.panel}>
      <h3 className={styles.title}>{title}</h3>
      <dl className={styles.list}>
        {items.map((it) => (
          <div key={it.label} className={styles.row}>
            <dt className={styles.label}>{it.label}</dt>
            <dd className={`${styles.value} ${it.highlight ? styles.highlight : ''}`.trim()}>
              {it.value ? it.value : <span className={styles.empty}>{emptyText}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {footnote && <p className={styles.footnote}>{footnote}</p>}
    </aside>
  )
}
