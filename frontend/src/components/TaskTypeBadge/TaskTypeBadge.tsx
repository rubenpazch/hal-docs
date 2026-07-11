import Badge from '../Badge/Badge'
import type { TaskType } from '../../types/document'
import styles from './TaskTypeBadge.module.css'

// Proveído labels — the instruction that travels with a derivation (SISGEDO "Acciones").
const TASK_TYPE_LABEL: Record<string, string> = {
  por_revision:      'Para revisión',
  para_atencion:     'Para atención',
  para_vb:           'Para V.B.',
  para_firma:        'Para firma',
  para_conocimiento: 'Para conocimiento',
  subsanar:          'Subsanar',
}

export const TASK_TYPE_OPTIONS: { value: TaskType; label: string }[] = (
  Object.keys(TASK_TYPE_LABEL) as TaskType[]
).map((value) => ({ value, label: TASK_TYPE_LABEL[value] }))

interface Props {
  taskType: string
  className?: string
}

export default function TaskTypeBadge({ taskType, className }: Props) {
  const label = TASK_TYPE_LABEL[taskType] ?? taskType
  return (
    <Badge
      label={label}
      className={`${styles.tone} ${className ?? ''}`.trim()}
      data-task-type={taskType}
    />
  )
}
