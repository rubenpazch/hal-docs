import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserCog, Plus } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import BandejaTabs from '@/components/BandejaTabs/BandejaTabs'
import DelegationCard from '@/components/DelegationCard/DelegationCard'
import EmptyState from '@/components/EmptyState/EmptyState'
import Button from '@/components/Button/Button'
import TextField from '@/components/TextField/TextField'
import Select from '@/components/Select/Select'
import Checkbox from '@/components/Checkbox/Checkbox'
import { TableSkeleton } from '@/components/Skeleton/Skeleton'
import type { DelegationsResponse, Colleague } from '@/types/delegation'
import styles from './MisDelegacionesPage.module.css'

type Tab = 'as_titular' | 'as_encargado'

const TABS = [
  { value: 'as_titular' as const, label: 'Delegué mi bandeja' },
  { value: 'as_encargado' as const, label: 'Cubro a otros' },
]

export default function MisDelegacionesPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('as_titular')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ encargado_id: '', starts_at: '', ends_at: '', can_sign: false, reason: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['delegations'],
    queryFn: async () => (await api.get<DelegationsResponse>('/delegations')).data,
  })

  const { data: colleagues } = useQuery({
    queryKey: ['colleagues'],
    queryFn: async () => (await api.get<{ users: Colleague[] }>('/users/colleagues')).data.users,
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['delegations'] })

  const create = useMutation({
    mutationFn: () => api.post('/delegations', { delegation: form }),
    onSuccess: () => {
      invalidate()
      setShowForm(false)
      setForm({ encargado_id: '', starts_at: '', ends_at: '', can_sign: false, reason: '' })
      toast.success('Encargatura creada')
    },
    onError: () => toast.error('No se pudo crear la encargatura'),
  })

  const revoke = useMutation({
    mutationFn: (id: number) => api.delete(`/delegations/${id}`),
    onSuccess: () => { invalidate(); toast.success('Encargatura revocada') },
    onError: () => toast.error('No se pudo revocar'),
  })

  const list = tab === 'as_titular' ? data?.as_titular ?? [] : data?.as_encargado ?? []

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Encargaturas</h1>
          <p className={styles.subtitle}>Delega tu bandeja cuando no estés disponible.</p>
        </div>
        <button type="button" className={styles.btnNew} onClick={() => setShowForm((s) => !s)}>
          <Plus size={15} /> Nueva encargatura
        </button>
      </div>

      {showForm && (
        <form
          className={styles.form}
          onSubmit={(e) => { e.preventDefault(); create.mutate() }}
        >
          <Select
            options={(colleagues ?? []).map((c) => ({ value: c.id, label: c.full_name }))}
            placeholder="Selecciona un encargado…"
            value={form.encargado_id}
            onChange={(e) => setForm({ ...form, encargado_id: e.target.value })}
            required
          />
          <TextField
            type="date" value={form.starts_at}
            onChange={(e) => setForm({ ...form, starts_at: e.target.value })} required
          />
          <TextField
            type="date" value={form.ends_at}
            onChange={(e) => setForm({ ...form, ends_at: e.target.value })} required
          />
          <Checkbox
            label="Puede firmar"
            checked={form.can_sign}
            onChange={(e) => setForm({ ...form, can_sign: e.target.checked })}
          />
          <Button type="submit" variant="primary" loading={create.isPending}>
            Crear
          </Button>
        </form>
      )}

      <BandejaTabs tabs={TABS} active={tab} onChange={setTab} />

      <div className={styles.list}>
        {isLoading ? (
          <TableSkeleton rows={3} cols={1} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<UserCog size={32} />}
            title="Sin encargaturas"
            description={
              tab === 'as_titular'
                ? 'Aquí verás las encargaturas que crees para delegar tu bandeja.'
                : 'Aquí verás las bandejas de otros que cubres temporalmente.'
            }
          />
        ) : (
          list.map((d) => (
            <DelegationCard
              key={d.id}
              delegation={d}
              perspective={tab === 'as_titular' ? 'titular' : 'encargado'}
              onRevoke={tab === 'as_titular' ? revoke.mutate : undefined}
              revoking={revoke.isPending}
            />
          ))
        )}
      </div>
    </div>
  )
}
