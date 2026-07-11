import Drawer from '../Drawer/Drawer'
import styles from './InfoDrawer.module.css'

export interface InfoItem {
  /** Título del concepto (ej. nombre del rol o cargo) */
  title: string
  /** Identificador técnico opcional mostrado como código (ej. `manager`) */
  code?: string
  /** Descripción de qué hace */
  detail: string
  /** Línea secundaria opcional (ej. acceso que otorga, o quién lo usa) */
  meta?: string
  /** Color de acento opcional para el punto/etiqueta */
  color?: string
  bg?: string
}

interface Props {
  open: boolean
  onClose: () => void
  title: string
  /** Texto introductorio opcional */
  intro?: string
  items: InfoItem[]
}

/**
 * Panel lateral de ayuda que documenta una lista de conceptos (roles, cargos,
 * etc.). Reutiliza el Drawer base. Alimentado normalmente desde un catálogo.
 */
export default function InfoDrawer({ open, onClose, title, intro, items }: Props) {
  return (
    <Drawer open={open} onClose={onClose} title={title}>
      {intro && <p className={styles.intro}>{intro}</p>}
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.title} className={styles.item}>
            <div className={styles.head}>
              <span
                className={styles.dot}
                style={{ background: item.color ?? '#6366f1' }}
                aria-hidden
              />
              <span className={styles.itemTitle}>{item.title}</span>
              {item.code && <code className={styles.code}>{item.code}</code>}
            </div>
            <p className={styles.detail}>{item.detail}</p>
            {item.meta && <p className={styles.meta}>{item.meta}</p>}
          </li>
        ))}
      </ul>
    </Drawer>
  )
}
