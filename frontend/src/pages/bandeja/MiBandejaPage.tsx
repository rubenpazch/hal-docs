import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Inbox } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import BandejaTabs from '@/components/BandejaTabs/BandejaTabs'
import BandejaItem from '@/components/BandejaItem/BandejaItem'
import ReceiveButton from '@/components/ReceiveButton/ReceiveButton'
import VistoBuenoButton from '@/components/VistoBuenoButton/VistoBuenoButton'
import EmptyState from '@/components/EmptyState/EmptyState'
import Pagination from '@/components/Pagination/Pagination'
import { TableSkeleton } from '@/components/Skeleton/Skeleton'
import type { Document, DocumentsResponse } from '@/types/document'
import styles from './MiBandejaPage.module.css'

type Tab = 'asignados' | 'por_recepcionar'

const TABS = [
  { value: 'asignados' as const, label: 'Asignados a mí' },
  { value: 'por_recepcionar' as const, label: 'Por recepcionar' },
]

export default function MiBandejaPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('asignados')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['documents-bandeja', tab, page],
    queryFn: async () => {
      const res = await api.get<DocumentsResponse>('/documents/bandeja', {
        params: { tab, page, per_page: 15 },
      })
      return res.data
    },
    placeholderData: (prev) => prev,
  })

  const recepcionar = useMutation({
    mutationFn: (id: number) => api.patch(`/documents/${id}/recepcionar`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents-bandeja'] })
      toast.success('Documento recepcionado')
    },
    onError: () => toast.error('No se pudo recepcionar el documento'),
  })

  const vistoBueno = useMutation({
    mutationFn: (id: number) => api.patch(`/documents/${id}/visto_bueno`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents-bandeja'] })
      toast.success('Visto bueno registrado')
    },
    onError: () => toast.error('No se pudo dar el visto bueno'),
  })

  const documents = data?.documents ?? []
  const meta = data?.meta

  const handleTabChange = (value: Tab) => {
    setTab(value)
    setPage(1)
  }

  const actionFor = (doc: Document) => {
    if (tab === 'por_recepcionar') {
      return (
        <ReceiveButton
          onConfirm={() => recepcionar.mutate(doc.id)}
          loading={recepcionar.isPending}
        />
      )
    }
    if (doc.status === 'para_despacho' && doc.current_assignment?.task_type === 'para_vb') {
      return (
        <VistoBuenoButton
          onConfirm={() => vistoBueno.mutate(doc.id)}
          loading={vistoBueno.isPending}
        />
      )
    }
    return undefined
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Mi Bandeja</h1>
        <p className={styles.subtitle}>
          Documentos asignados a ti y trámites por recepcionar en tu área.
        </p>
      </div>

      <BandejaTabs tabs={TABS} active={tab} onChange={handleTabChange} />

      <div className={styles.list}>
        {isLoading ? (
          <TableSkeleton rows={5} cols={1} />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={<Inbox size={32} />}
            title={tab === 'asignados' ? 'No tienes documentos asignados' : 'No hay documentos por recepcionar'}
            description={
              tab === 'asignados'
                ? 'Los documentos que se te asignen aparecerán aquí.'
                : 'Cuando deriven un documento a tu área, aparecerá aquí para recepcionarlo.'
            }
          />
        ) : (
          documents.map((doc) => (
            <BandejaItem key={doc.id} doc={doc} action={actionFor(doc)} />
          ))
        )}
      </div>

      {meta && meta.total_pages > 1 && (
        <Pagination meta={meta} onPageChange={setPage} />
      )}
    </div>
  )
}
