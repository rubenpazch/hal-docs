import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import {
  ArrowLeft,
  Upload,
  FileText,
  X,
  Hash,
  Search,
  CheckCircle,
  Clock,
  Star,
} from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import Button from '@/components/Button/Button'
import TextField from '@/components/TextField/TextField'
import Select from '@/components/Select/Select'
import Combobox from '@/components/Combobox/Combobox'
import HelpButton from '@/components/HelpButton/HelpButton'
import InfoDrawer from '@/components/InfoDrawer/InfoDrawer'
import { TASK_TYPE_OPTIONS } from '@/components/TaskTypeBadge/TaskTypeBadge'
import SummaryPanel, { type SummaryItem } from '@/components/SummaryPanel/SummaryPanel'
import AlertBanner from '@/components/AlertBanner/AlertBanner'
import { useAuthStore } from '@/store/authStore'
import Textarea from '@/components/Textarea/Textarea'
import type { Archivo } from '@/types/archivo'
import styles from './NewDocumentPage.module.css'

// ── Types ──────────────────────────────────────────────
interface DocumentType {
  id: number
  name: string
  code: string
}

interface Area {
  id: number
  name: string
}

interface AreaUser {
  id: number
  full_name: string
  dni: string
  cargo?: string | null
}

// Ayuda contextual de los campos de partes / área responsable
const FIELD_HELP = [
  {
    title: 'Remitente',
    detail:
      'Quién envía el documento: la persona, entidad o razón social de origen. En documentos externos suele ser un ministerio, empresa o ciudadano; en internos, el área o persona que lo emite.',
  },
  {
    title: 'Destinatario',
    detail:
      'A quién va dirigido el documento (nombre o cargo). Es un dato formal/informativo; el enrutamiento real lo decide el Área Responsable, no este texto.',
  },
  {
    title: 'Área Responsable',
    detail:
      'El área que recibe y trabaja el trámite. Gobierna la bandeja: sus usuarios lo recepcionan, atienden y derivan. Es lo que determina el flujo del documento.',
  },
  {
    title: '¿Y el origen?',
    detail:
      'No se pide: el sistema registra automáticamente como emisor al usuario de la sesión (quién registra el documento).',
  },
]

// Ayuda contextual de la clasificación (dirección + visibilidad)
const CLASIF_HELP = [
  {
    title: 'Dirección',
    detail:
      'Sentido del documento: Entrada (viene de fuera de la institución), Interno (circula entre áreas del hospital) o Salida (va dirigido hacia afuera).',
  },
  {
    title: 'Nivel de acceso — Público',
    detail: 'Visible para cualquier usuario del sistema.',
  },
  {
    title: 'Nivel de acceso — Interno de área',
    detail: 'Visible solo para los miembros del área responsable.',
  },
  {
    title: 'Nivel de acceso — Reservado',
    detail: 'Visible solo para las áreas y actores involucrados en el flujo. Para trámites sensibles.',
  },
  {
    title: 'Nivel de acceso — Confidencial',
    detail: 'Máxima restricción: solo emisor, jefatura destino y firmantes. Para información sensible dirigida a jefatura.',
  },
]

// Etiquetas para el panel de resumen
const PRIORITY_LABEL: Record<string, string> = { baja: 'Baja', media: 'Media', alta: 'Alta', urgente: 'Urgente' }
const DIRECTION_LABEL: Record<string, string> = {
  entrada: 'Entrada (externo)',
  interno: 'Interno (entre áreas)',
  salida: 'Salida (hacia afuera)',
}
const ACCESS_LABEL: Record<string, string> = {
  publico: 'Público',
  interno_area: 'Interno de área',
  reservado: 'Reservado',
  confidencial: 'Confidencial',
}

// ── Schema ─────────────────────────────────────────────────────────────
const schema = z.object({
  document_type_id: z.string().min(1, 'Selecciona un tipo de documento'),
  priority: z.enum(['baja', 'media', 'alta', 'urgente']),
  direction: z.enum(['entrada', 'interno', 'salida']),
  access_level: z.enum(['publico', 'interno_area', 'reservado', 'confidencial']),
  subject: z.string().min(3, 'El asunto debe tener al menos 3 caracteres'),
  sender: z.string().min(1, 'Requerido'),
  recipient: z.string().min(1, 'Requerido'),
  area_id: z.string().min(1, 'Selecciona un área responsable'),
  task_type: z.string().optional(),
  observations: z.string().optional(),
  due_date: z.string().optional(),
})

type DocumentForm = z.infer<typeof schema>

// ── Helpers ────────────────────────────────────────────────────────────
function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const ACCEPTED_TYPES = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
}

// ── Component ──────────────────────────────────────────────────────────
export default function NewDocumentPage() {
  const navigate = useNavigate()
  const [files, setFiles] = useState<File[]>([])
  const [primaryFileIndex, setPrimaryFileIndex] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Archivo linking state
  const [archivoSearch, setArchivoSearch] = useState('')
  const [debouncedArchivoSearch, setDebouncedArchivoSearch] = useState('')
  const [selectedArchivos, setSelectedArchivos] = useState<Archivo[]>([])
  const [archivoDropdownOpen, setArchivoDropdownOpen] = useState(false)
  const archivoDebounceRef = useRef<ReturnType<typeof setTimeout>>(0 as unknown as ReturnType<typeof setTimeout>)

  const handleArchivoSearch = (v: string) => {
    setArchivoSearch(v)
    setArchivoDropdownOpen(true)
    clearTimeout(archivoDebounceRef.current)
    archivoDebounceRef.current = setTimeout(() => setDebouncedArchivoSearch(v), 350)
  }

  const { data: archivoResults } = useQuery({
    queryKey: ['archivos-search', debouncedArchivoSearch],
    queryFn: async () => {
      const res = await api.get<{ archivos: Archivo[] }>('/archivos', {
        params: debouncedArchivoSearch ? { q: debouncedArchivoSearch } : {},
      })
      return res.data.archivos
    },
    enabled: archivoDropdownOpen,
  })

  const toggleArchivo = (a: Archivo) => {
    setSelectedArchivos((prev) =>
      prev.find((x) => x.id === a.id) ? prev.filter((x) => x.id !== a.id) : [...prev, a]
    )
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
    getValues,
  } = useForm<DocumentForm>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'media', direction: 'entrada', access_level: 'publico', area_id: '', recipient: '' },
  })

  // Ayuda contextual del formulario
  const [helpOpen, setHelpOpen] = useState(false)
  const [clasifOpen, setClasifOpen] = useState(false)
  const selectedAreaId = watch('area_id')

  // Usuarios del área seleccionada (sugerencias para el destinatario formal)
  const { data: areaUsers = [] } = useQuery({
    queryKey: ['area-users', selectedAreaId],
    queryFn: async () =>
      (
        await api.get<{ users: AreaUser[] }>('/users/colleagues', {
          params: { area_id: selectedAreaId },
        })
      ).data.users,
    enabled: !!selectedAreaId,
  })

  // Remitente: manual para externos (entrada); inferido de la sesión para interno/salida.
  const user = useAuthStore((s) => s.user)
  const direction = watch('direction')
  const isExternal = direction === 'entrada'
  const inferredSender = user?.full_name ?? ''

  useEffect(() => {
    if (direction !== 'entrada') {
      setValue('sender', inferredSender, { shouldValidate: true })
    } else if (inferredSender && getValues('sender') === inferredSender) {
      setValue('sender', '', { shouldValidate: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direction, inferredSender])

  // Fetch document types
  const { data: documentTypesData } = useQuery({
    queryKey: ['document-types'],
    queryFn: async () => {
      const res = await api.get<{ document_types: DocumentType[] }>('/document_types')
      return res.data.document_types
    },
  })

  // Fetch areas
  const { data: areasData } = useQuery({
    queryKey: ['areas-list'],
    queryFn: async () => {
      const res = await api.get<{ areas: Area[] }>('/areas')
      return res.data.areas
    },
  })

  // Dropzone
  const onDrop = useCallback((accepted: File[]) => {
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name))
      const fresh = accepted.filter((f) => !existing.has(f.name))
      return [...prev, ...fresh]
    })
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: 20 * 1024 * 1024, // 20 MB
    onDropRejected: (rejections) => {
      rejections.forEach((r) =>
        toast.error(`${r.file.name}: ${r.errors[0]?.message ?? 'Archivo rechazado'}`)
      )
    },
  })

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setPrimaryFileIndex((p) => {
      if (index === p) return 0
      if (index < p) return p - 1
      return p
    })
  }

  // Submit
  const onSubmit = async (data: DocumentForm) => {
    setIsSubmitting(true)
    try {
      const formData = new FormData()

      // Append document fields
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'task_type') return
        if (value !== undefined && value !== '') {
          formData.append(`document[${key}]`, String(value))
        }
      })

      // Proveído (instrucción) viaja aparte: se guarda en el flujo, no en el documento
      if (data.task_type) formData.append('task_type', data.task_type)

      // Índice del documento principal entre los archivos subidos
      if (files.length > 0) formData.append('primary_index', String(primaryFileIndex))

      // Append files
      files.forEach((file) => {
        formData.append('attachments[]', file)
      })

      // Append linked archivos
      selectedArchivos.forEach((a) => {
        formData.append('archivo_ids[]', String(a.id))
      })

      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      toast.success('Documento registrado exitosamente')
      reset()
      setFiles([])
      navigate('/tramites')
    } catch (err: unknown) {
      const errors = (err as { response?: { data?: { errors?: string[] } } })
        ?.response?.data?.errors
      toast.error(errors?.[0] ?? 'Ocurrió un error al registrar el documento')
    } finally {
      setIsSubmitting(false)
    }
  }

  const documentTypes = documentTypesData ?? []
  const areas = areasData ?? []

  // Resumen en vivo del formulario
  const remitenteAreaName =
    user?.area_name ||
    areas.find((a) => String(a.id) === String(user?.area_id))?.name ||
    user?.area
  const remitenteDisplay = isExternal ? watch('sender') : inferredSender
  const summaryItems: SummaryItem[] = [
    { label: 'Tipo de documento', value: documentTypes.find((dt) => String(dt.id) === watch('document_type_id'))?.name },
    { label: 'Prioridad', value: PRIORITY_LABEL[watch('priority')] },
    { label: 'Dirección', value: DIRECTION_LABEL[direction] },
    { label: 'Nivel de acceso', value: ACCESS_LABEL[watch('access_level')] },
    { label: 'Remitente', value: remitenteDisplay, highlight: !isExternal },
    ...(!isExternal
      ? [{ label: 'Área del remitente', value: remitenteAreaName, highlight: true } as SummaryItem]
      : []),
    { label: 'Área responsable', value: areas.find((a) => String(a.id) === selectedAreaId)?.name },
    { label: 'Destinatario', value: watch('recipient') },
    { label: 'Proveído', value: TASK_TYPE_OPTIONS.find((o) => o.value === watch('task_type'))?.label },
    { label: 'Fecha límite', value: watch('due_date') },
  ]

  return (
    <div className={styles.page}>
      {/* Ayuda contextual: qué es cada campo de partes / área */}
      <InfoDrawer
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Partes y área del trámite"
        intro="Qué significa cada campo al registrar un documento."
        items={FIELD_HELP}
      />

      {/* Ayuda contextual: clasificación (dirección + visibilidad) */}
      <InfoDrawer
        open={clasifOpen}
        onClose={() => setClasifOpen(false)}
        title="Clasificación del documento"
        intro="La dirección y el nivel de acceso determinan el flujo y quién puede ver el documento."
        items={CLASIF_HELP}
      />

      {/* Page header */}
      <div className={styles.pageHeader}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate(-1)}
          title="Volver"
        >
          <ArrowLeft size={16} />
        </button>
        <div className={styles.pageHeaderText}>
          <h1>Registrar Nuevo Documento</h1>
          <p>Completa los datos del documento para su registro en el sistema</p>
        </div>
      </div>

      <div className={styles.layout}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={styles.formCol}>
        <div className={styles.card}>
          {!isExternal && !remitenteAreaName && (
            <div className={styles.cardSection}>
              <AlertBanner variant="warning">
                Tu usuario no tiene un <strong>área asignada</strong>. Un trámite interno debería
                registrar el área de origen; pídele a un administrador que te asigne a un área.
              </AlertBanner>
            </div>
          )}
          {/* Auto-generated number preview */}
          <div className={styles.cardSection}>
            <div className={styles.docNumberBadge}>
              <Hash size={13} />
              Nro. de documento asignado automáticamente al registrar
            </div>

            <p className={styles.sectionTitle}>Clasificación</p>
            <div className={styles.formGrid}>
              <Select
                label="Tipo de Documento *"
                placeholder="Seleccionar..."
                options={documentTypes.map((dt) => ({ value: String(dt.id), label: dt.name }))}
                error={errors.document_type_id?.message}
                {...register('document_type_id')}
              />
              <Select
                label="Prioridad *"
                options={[
                  { value: 'baja', label: 'Baja' },
                  { value: 'media', label: 'Media' },
                  { value: 'alta', label: 'Alta' },
                  { value: 'urgente', label: 'Urgente' },
                ]}
                {...register('priority')}
              />
              <Select
                label="Dirección *"
                labelAction={<HelpButton onClick={() => setClasifOpen(true)} label="¿Qué es la dirección?" />}
                options={[
                  { value: 'entrada', label: 'Entrada (externo)' },
                  { value: 'interno', label: 'Interno (entre áreas)' },
                  { value: 'salida', label: 'Salida (hacia afuera)' },
                ]}
                {...register('direction')}
              />
              <Select
                label="Nivel de acceso *"
                labelAction={<HelpButton onClick={() => setClasifOpen(true)} label="¿Qué es el nivel de acceso?" />}
                options={[
                  { value: 'publico', label: 'Público' },
                  { value: 'interno_area', label: 'Interno de área' },
                  { value: 'reservado', label: 'Reservado' },
                  { value: 'confidencial', label: 'Confidencial' },
                ]}
                {...register('access_level')}
              />
            </div>
          </div>

          {/* Details section */}
          <div className={styles.cardSection}>
            <p className={styles.sectionTitle}>Detalle del Documento</p>
            <div className={styles.formGrid}>
              <div className={styles.formFieldFull}>
                <TextField
                  label="Asunto *"
                  placeholder="Descripción breve del documento"
                  error={errors.subject?.message}
                  {...register('subject')}
                />
              </div>

              {isExternal && (
                <div className={styles.formFieldFull}>
                  <TextField
                    label="Remitente *"
                    labelAction={<HelpButton onClick={() => setHelpOpen(true)} label="¿Qué es el remitente?" />}
                    placeholder="Nombre o razón social"
                    hint="Quién envía el documento (para documentos externos, escríbelo manualmente)."
                    error={errors.sender?.message}
                    {...register('sender')}
                  />
                </div>
              )}

              <div className={styles.formFieldFull}>
                <Combobox
                  label="Área Responsable *"
                  labelAction={<HelpButton onClick={() => setHelpOpen(true)} label="¿Qué hace el área responsable?" />}
                  placeholder="Busca y selecciona el área…"
                  emptyText="No se encontró el área"
                  value={selectedAreaId ?? ''}
                  onChange={(v) => setValue('area_id', v, { shouldValidate: true })}
                  options={areas.map((area) => ({ value: String(area.id), label: area.name }))}
                  error={errors.area_id?.message}
                />
              </div>

              <div className={styles.formFieldFull}>
                <Combobox
                  label="Destinatario *"
                  labelAction={<HelpButton onClick={() => setHelpOpen(true)} label="¿Qué es el destinatario?" />}
                  allowCustom
                  placeholder={
                    selectedAreaId
                      ? 'Busca un usuario del área o escribe un nombre…'
                      : 'Escribe el nombre o cargo (o elige el área primero)'
                  }
                  emptyText="Sin coincidencias — se registrará el texto escrito"
                  value={watch('recipient') ?? ''}
                  onChange={(v) => setValue('recipient', v, { shouldValidate: true })}
                  options={areaUsers.map((u) => ({
                    value: u.full_name,
                    label: u.cargo ? `${u.full_name} — ${u.cargo}` : u.full_name,
                  }))}
                  error={errors.recipient?.message}
                />
              </div>

              <Select
                label="Proveído (instrucción al área)"
                placeholder="Sin proveído"
                options={TASK_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                {...register('task_type')}
              />

              <TextField
                label="Fecha límite de atención"
                type="date"
                {...register('due_date')}
              />

              <div className={styles.formFieldFull}>
                <Textarea
                  label="Observaciones"
                  rows={4}
                  placeholder="Indicaciones adicionales, referencias, notas..."
                  {...register('observations')}
                />
              </div>
            </div>
          </div>

          {/* Attachments section */}
          <div className={styles.cardSection}>
            <p className={styles.sectionTitle}>Archivos Adjuntos</p>

            <div
              {...getRootProps({
                className: `${styles.dropzone} ${isDragActive ? styles.dropzoneActive : ''}`,
              })}
            >
              <input {...getInputProps()} />
              <Upload size={28} className={styles.dropzoneIcon} />
              <p className={styles.dropzoneTitle}>
                {isDragActive ? 'Suelta los archivos aquí...' : 'Click para adjuntar archivos'}
              </p>
              <p className={styles.dropzoneSubtitle}>
                PDF, Word, Excel, Imágenes — máx. 20 MB por archivo
              </p>
            </div>

            {files.length > 0 && (
              <div className={styles.fileList}>
                {files.map((file, index) => (
                  <div key={file.name} className={styles.fileItem}>
                    <FileText size={16} className={styles.fileIcon} />
                    <div className={styles.fileInfo}>
                      <div className={styles.fileName}>
                        {file.name}
                        {index === primaryFileIndex && (
                          <span className={styles.primaryTag}>Principal</span>
                        )}
                      </div>
                      <div className={styles.fileSize}>{formatBytes(file.size)}</div>
                    </div>
                    <button
                      type="button"
                      className={styles.starBtn}
                      data-active={index === primaryFileIndex}
                      onClick={() => setPrimaryFileIndex(index)}
                      title={index === primaryFileIndex ? 'Documento principal' : 'Marcar como principal'}
                    >
                      <Star size={14} />
                    </button>
                    <button
                      type="button"
                      className={styles.fileRemove}
                      onClick={() => removeFile(index)}
                      title="Eliminar archivo"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Archivo repository linking section */}
          <div className={styles.cardSection}>
            <p className={styles.sectionTitle}>Vincular documentos del repositorio</p>
            <p className={styles.sectionHint}>
              Asocia archivos ya subidos al repositorio (opcional). Aparecerán vinculados al trámite.
            </p>

            <div className={styles.archivoSearchWrap}>
              <div className={styles.archivoSearchBar}>
                <Search size={14} className={styles.archivoSearchIcon} />
                <input
                  className={styles.archivoSearchInput}
                  placeholder="Buscar por nombre o tipo..."
                  value={archivoSearch}
                  onChange={(e) => handleArchivoSearch(e.target.value)}
                  onFocus={() => setArchivoDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setArchivoDropdownOpen(false), 200)}
                />
              </div>

              {archivoDropdownOpen && archivoResults && archivoResults.length > 0 && (
                <div className={styles.archivoDropdown}>
                  {archivoResults.slice(0, 8).map((a) => {
                    const selected = !!selectedArchivos.find((x) => x.id === a.id)
                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`${styles.archivoOption} ${selected ? styles.archivoOptionSelected : ''}`}
                        onMouseDown={() => toggleArchivo(a)}
                      >
                        <span className={styles.archivoOptionCode}>{a.document_type.code}</span>
                        <span className={styles.archivoOptionName}>{a.nombre}</span>
                        {a.estado === 'firmado' ? (
                          <CheckCircle size={12} className={styles.iconFirmado} />
                        ) : (
                          <Clock size={12} className={styles.iconBorrador} />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {selectedArchivos.length > 0 && (
              <div className={styles.archivoChips}>
                {selectedArchivos.map((a) => (
                  <span key={a.id} className={styles.archivoChip}>
                    {a.nombre}
                    <button
                      type="button"
                      className={styles.archivoChipRemove}
                      onClick={() => toggleArchivo(a)}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={styles.cardFooter}>
            <Button
              variant="secondary"
              onClick={() => navigate(-1)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" icon={<FileText size={15} />} loading={isSubmitting}>
              {isSubmitting ? 'Registrando...' : 'Registrar Documento'}
            </Button>
          </div>
        </div>
      </form>

      <div className={styles.summaryCol}>
        <SummaryPanel
          title="Resumen del trámite"
          items={summaryItems}
          footnote={isExternal ? undefined : 'Remitente y área inferidos de tu sesión.'}
        />
      </div>
      </div>
    </div>
  )
}
