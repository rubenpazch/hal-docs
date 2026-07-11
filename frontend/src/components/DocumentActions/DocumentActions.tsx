import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Share2, UserPlus, Send, Ban } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import Button from '@/components/Button/Button'
import Select from '@/components/Select/Select'
import Textarea from '@/components/Textarea/Textarea'
import ReceiveButton from '@/components/ReceiveButton/ReceiveButton'
import VistoBuenoButton from '@/components/VistoBuenoButton/VistoBuenoButton'
import ConfirmInline from '@/components/ConfirmInline/ConfirmInline'
import { TASK_TYPE_OPTIONS } from '@/components/TaskTypeBadge/TaskTypeBadge'
import type { Document, DocumentStatus } from '@/types/document'
import type { Area } from '@/types/area'
import styles from './DocumentActions.module.css'

type Panel = 'derivar' | 'asignar' | 'anular' | null

interface Colleague {
  id: number
  full_name: string
  dni: string
}

interface Props {
  doc: Document
}

// Statuses from which a document can still be derived to another area.
const CAN_DERIVE: DocumentStatus[] = ['registrado', 'en_proceso', 'para_despacho']
// Statuses in which assigning to an area member makes sense.
const CAN_ASSIGN: DocumentStatus[] = ['registrado', 'en_proceso', 'derivado']

/**
 * Action bar for a document detail. Shows only the actions the current user can
 * perform given their role and the document's status. The backend enforces the
 * real authorization; this component gates the UI to avoid dead-end requests.
 */
export default function DocumentActions({ doc }: Props) {
  const queryClient = useQueryClient()
  const [panel, setPanel] = useState<Panel>(null)
  const [toAreaId, setToAreaId] = useState('')
  const [derivarTask, setDerivarTask] = useState('')
  const [derivarObs, setDerivarObs] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [asignarTask, setAsignarTask] = useState('')

  // El backend decide QUIÉN puede cada acción (matriz rol/cargo) y lo expone en
  // `doc.permitted_actions`; aquí solo se combina con el ESTADO del documento.
  const can = (action: string) => (doc.permitted_actions ?? []).includes(action)

  // ── Lazy lookups (only fetched when the relevant panel opens) ──────────
  const { data: areas = [] } = useQuery({
    queryKey: ['areas', 'for-derivar'],
    queryFn: async () =>
      (await api.get<{ areas: Area[] }>('/areas', { params: { per_page: 100 } })).data.areas,
    enabled: panel === 'derivar',
  })

  const { data: colleagues = [] } = useQuery({
    queryKey: ['colleagues'],
    queryFn: async () =>
      (await api.get<{ users: Colleague[] }>('/users/colleagues')).data.users,
    enabled: panel === 'asignar',
  })

  // ── After any action: refresh the document and any tray listings ───────
  const onDone = (message: string) => {
    queryClient.invalidateQueries({ queryKey: ['document', String(doc.id)] })
    queryClient.invalidateQueries({ queryKey: ['documents'] })
    queryClient.invalidateQueries({ queryKey: ['documents-bandeja'] })
    toast.success(message)
    setPanel(null)
  }

  const recepcionar = useMutation({
    mutationFn: () => api.patch(`/documents/${doc.id}/recepcionar`),
    onSuccess: () => onDone('Documento recepcionado'),
    onError: () => toast.error('No se pudo recepcionar el documento'),
  })

  const vistoBueno = useMutation({
    mutationFn: () => api.patch(`/documents/${doc.id}/visto_bueno`),
    onSuccess: () => onDone('Visto bueno registrado'),
    onError: () => toast.error('No se pudo dar el visto bueno'),
  })

  const enviarDespacho = useMutation({
    mutationFn: () => api.patch(`/documents/${doc.id}/update_status`, { status: 'para_despacho' }),
    onSuccess: () => onDone('Documento enviado a despacho'),
    onError: () => toast.error('No se pudo enviar a despacho'),
  })

  const derivar = useMutation({
    mutationFn: () =>
      api.patch(`/documents/${doc.id}/update_status`, {
        status: 'derivado',
        to_area_id: toAreaId,
        task_type: derivarTask || undefined,
        observations: derivarObs || undefined,
      }),
    onSuccess: () => {
      setToAreaId('')
      setDerivarTask('')
      setDerivarObs('')
      onDone('Documento derivado')
    },
    onError: () => toast.error('No se pudo derivar el documento'),
  })

  const asignar = useMutation({
    mutationFn: () =>
      api.patch(`/documents/${doc.id}/asignar`, {
        assignee_id: assigneeId || undefined,
        task_type: asignarTask || undefined,
      }),
    onSuccess: () => {
      setAssigneeId('')
      setAsignarTask('')
      onDone('Documento asignado')
    },
    onError: () => toast.error('No se pudo asignar el documento'),
  })

  const anular = useMutation({
    mutationFn: () => api.patch(`/documents/${doc.id}/update_status`, { status: 'anulado' }),
    onSuccess: () => onDone('Documento anulado'),
    onError: () => toast.error('No se pudo anular el documento'),
  })

  // ── Which actions are available (permiso del backend + estado) ─────────
  const showRecepcionar = can('recepcionar') && doc.status === 'derivado'
  const showAsignar = can('asignar') && !!doc.area && CAN_ASSIGN.includes(doc.status)
  const showDerivar = can('derivar') && CAN_DERIVE.includes(doc.status)
  const showEnviarDespacho = can('enviar_despacho') && doc.status === 'en_proceso'
  const showVistoBueno = can('visto_bueno') && doc.status === 'para_despacho'
  const isTerminal = ['archivado', 'anulado', 'finalizado'].includes(doc.status)
  const showAnular = can('anular') && !isTerminal

  const hasAnyAction =
    showRecepcionar || showAsignar || showDerivar || showEnviarDespacho || showVistoBueno || showAnular

  if (!hasAnyAction) return null

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Acciones</h2>

      <div className={styles.actions}>
        {showRecepcionar && (
          <ReceiveButton onConfirm={() => recepcionar.mutate()} loading={recepcionar.isPending} />
        )}

        {showVistoBueno && (
          <VistoBuenoButton onConfirm={() => vistoBueno.mutate()} loading={vistoBueno.isPending} />
        )}

        {showEnviarDespacho && (
          <Button
            variant="secondary"
            size="sm"
            icon={<Send size={14} />}
            loading={enviarDespacho.isPending}
            onClick={() => enviarDespacho.mutate()}
          >
            Enviar a despacho
          </Button>
        )}

        {showAsignar && (
          <Button
            variant="secondary"
            size="sm"
            icon={<UserPlus size={14} />}
            onClick={() => setPanel((p) => (p === 'asignar' ? null : 'asignar'))}
          >
            Asignar
          </Button>
        )}

        {showDerivar && (
          <Button
            variant="secondary"
            size="sm"
            icon={<Share2 size={14} />}
            onClick={() => setPanel((p) => (p === 'derivar' ? null : 'derivar'))}
          >
            Derivar
          </Button>
        )}

        {showAnular &&
          (panel === 'anular' ? (
            <ConfirmInline
              message="¿Anular este documento?"
              confirmLabel="Anular"
              loading={anular.isPending}
              onConfirm={() => anular.mutate()}
              onCancel={() => setPanel(null)}
            />
          ) : (
            <Button
              variant="danger"
              size="sm"
              icon={<Ban size={14} />}
              onClick={() => setPanel('anular')}
            >
              Anular
            </Button>
          ))}
      </div>

      {/* ── Asignar panel ── */}
      {panel === 'asignar' && (
        <div className={styles.panel}>
          <Select
            label="Asignar a"
            placeholder="Asignación automática (menos cargado)"
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            options={colleagues.map((c) => ({ value: c.id, label: c.full_name }))}
          />
          <Select
            label="Proveído"
            placeholder="Sin proveído"
            value={asignarTask}
            onChange={(e) => setAsignarTask(e.target.value)}
            options={TASK_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          <div className={styles.panelActions}>
            <Button variant="ghost" size="sm" onClick={() => setPanel(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={asignar.isPending} onClick={() => asignar.mutate()}>
              Confirmar asignación
            </Button>
          </div>
        </div>
      )}

      {/* ── Derivar panel ── */}
      {panel === 'derivar' && (
        <div className={styles.panel}>
          <Select
            label="Área destino"
            placeholder="Selecciona un área"
            value={toAreaId}
            onChange={(e) => setToAreaId(e.target.value)}
            options={areas
              .filter((a) => a.id !== doc.area?.id)
              .map((a) => ({ value: a.id, label: a.name }))}
          />
          <Select
            label="Proveído"
            placeholder="Sin proveído"
            value={derivarTask}
            onChange={(e) => setDerivarTask(e.target.value)}
            options={TASK_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          <Textarea
            label="Observaciones"
            placeholder="Indicaciones para el área destino (opcional)"
            value={derivarObs}
            onChange={(e) => setDerivarObs(e.target.value)}
            rows={2}
          />
          <div className={styles.panelActions}>
            <Button variant="ghost" size="sm" onClick={() => setPanel(null)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={!toAreaId}
              loading={derivar.isPending}
              onClick={() => derivar.mutate()}
            >
              Confirmar derivación
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
