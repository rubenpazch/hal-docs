import styles from './BandejaTabs.module.css'

export interface TabItem<T extends string = string> {
  value: T
  label: string
  count?: number
}

interface Props<T extends string> {
  tabs: TabItem<T>[]
  active: T
  onChange: (value: T) => void
}

/** Generic, reusable tab switcher with optional counts. */
export default function BandejaTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  return (
    <div className={styles.tabs} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === active}
          className={`${styles.tab} ${tab.value === active ? styles.active : ''}`.trim()}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {typeof tab.count === 'number' && <span className={styles.count}>{tab.count}</span>}
        </button>
      ))}
    </div>
  )
}
