// ── Document-related types ─────────────────────────────────────────────

export type DocumentPriority = 'baja' | 'media' | 'alta' | 'urgente'
export type DocumentStatus =
  | 'registrado'
  | 'en_proceso'
  | 'derivado'
  | 'para_despacho'
  | 'respondido'
  | 'archivado'
  | 'anulado'
  | 'devuelto'
  | 'finalizado'

export type DocumentDirection = 'entrada' | 'interno' | 'salida'
export type DocumentAccessLevel = 'publico' | 'interno_area' | 'reservado' | 'confidencial'

// Proveído — typed instruction carried by a derivation (SISGEDO "Acciones").
export type TaskType =
  | 'por_revision'
  | 'para_atencion'
  | 'para_vb'
  | 'para_firma'
  | 'para_conocimiento'
  | 'subsanar'

export type VirtualSubmissionStatus =
  | 'registrado'
  | 'en_revision'
  | 'observado'
  | 'derivado'
  | 'finalizado'

export type SubmitterType = 'natural' | 'juridica'

export interface DocumentType {
  id: number
  name: string
  code: string
  description?: string
  is_active: boolean
  retention_years?: number
}

export interface DocumentArea {
  id: number
  name: string
  area_type: string
}

export interface DocumentUser {
  id: number
  full_name: string
  email: string
  role: string
}

export type AssignmentStatus = 'pendiente' | 'en_proceso' | 'completado' | 'reasignado'

export interface AssignmentAssignee {
  id: number
  nombre: string
  apellido: string
  full_name: string
}

export interface DocumentAssignment {
  id: number
  task_type: TaskType
  status: AssignmentStatus
  assigned_at: string
  assignee: AssignmentAssignee
}

export interface AttachmentUrl {
  id: number
  filename: string
  content_type: string
  byte_size: number
  url: string
}

export interface DocumentFlow {
  id: number
  action: string
  task_type?: TaskType | null
  from_status?: string
  to_status?: string
  observations?: string
  performed_at: string
  created_at: string
  performed_by: DocumentUser
  from_area?: DocumentArea
  to_area?: DocumentArea
}

export interface Document {
  id: number
  document_number: string
  subject: string
  sender: string
  recipient: string
  priority: DocumentPriority
  status: DocumentStatus
  direction: DocumentDirection
  access_level: DocumentAccessLevel
  observations?: string
  due_date?: string
  received_at?: string
  accepted_at?: string | null
  outside_hours?: boolean
  folio_count?: number
  reference_number?: string
  requires_response?: boolean
  author_initials?: string
  attachment_checksum?: string
  primary_attachment_id?: number | null
  created_at: string
  updated_at: string
  document_type: DocumentType
  area?: DocumentArea
  created_by: DocumentUser
  current_assignee?: AssignmentAssignee | null
  current_assignment?: DocumentAssignment | null
  attachments_urls: AttachmentUrl[]
  archivos: import('./archivo').ArchivoLinked[]
  document_flows?: DocumentFlow[]
  /** Acciones que el usuario actual puede realizar (matriz rol/cargo, backend). */
  permitted_actions?: string[]
}

export interface TimelineEvent {
  date: string
  action: string
  from_status?: string | null
  status: string
  event: string
  from_area?: string | null
  area?: string | null
  notes?: string | null
  performed_by?: string | null
}

export interface VirtualSubmission {
  id: number
  tracking_number: string
  submitter_type: SubmitterType
  submitter_name: string
  submitter_document: string
  submitter_email: string
  submitter_phone?: string
  submitter_address?: string
  company_name?: string
  representative_name?: string
  subject: string
  observations?: string
  folio_count?: number
  status: VirtualSubmissionStatus
  review_notes?: string
  received_at: string
  created_at: string
  document_type: DocumentType
  to_area?: { id: number; name: string } | null
  attachments_urls?: AttachmentUrl[]
  timeline?: TimelineEvent[]
}

export interface PaginationMeta {
  total: number
  per_page: number
  current_page: number
  total_pages: number
  from: number
  to: number
}

export interface DocumentsResponse {
  documents: Document[]
  meta: PaginationMeta
}
