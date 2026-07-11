import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Document, Page } from 'react-pdf'
import { toast } from 'sonner'
import { X, FileWarning, Loader2 } from 'lucide-react'
import '@/lib/pdf'
import api from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { signatureSettingService } from '@/services/signatureSettingService'
import SignaturePreview from '@/components/signature/SignaturePreview'
import SignControlsPanel from '@/components/signature/SignControlsPanel'
import { pointToPercent } from '@/components/signature/signaturePlacement'
import {
  DEFAULT_SIGNATURE_VALUES,
  toSignatureValues,
  type SignatureRotation,
  type SignerPreview,
} from '@/types/signatureSetting'
import type { Archivo } from '@/types/archivo'
import styles from './SignDocumentPage.module.css'

interface Placement {
  page: number
  x: number
  y: number
}

const PAGE_WIDTH = 720 // rendered page width in px

function errorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { error?: string } } })?.response?.data
  return data?.error ?? fallback
}

export default function SignDocumentPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)

  const [page, setPage] = useState(1)
  const [numPages, setNumPages] = useState(0)
  const [pdfWidthPt, setPdfWidthPt] = useState(0)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [rotation, setRotation] = useState<SignatureRotation>(0)
  const [password, setPassword] = useState('')

  const { data: archivo, isLoading } = useQuery({
    queryKey: ['archivo', id],
    queryFn: async () => (await api.get<Archivo>(`/archivos/${id}`)).data,
  })

  const { data: setting } = useQuery({
    queryKey: ['signature-setting'],
    queryFn: signatureSettingService.get,
  })

  const signMutation = useMutation({
    mutationFn: () =>
      api.post(`/archivos/${id}/sign`, {
        password,
        signature_page: placement?.page,
        signature_x: placement?.x.toFixed(2),
        signature_y: placement?.y.toFixed(2),
        signature_rotation: rotation,
      }),
    onSuccess: () => {
      toast.success('Documento firmado correctamente')
      setPlacement(null)
      setPassword('')
      // Reload the archivo so the freshly embedded signature is visible.
      qc.invalidateQueries({ queryKey: ['archivo', id] })
      qc.invalidateQueries({ queryKey: ['archivos'] })
    },
    onError: (err: unknown) => toast.error(errorMessage(err, 'No se pudo firmar el documento')),
  })

  const stampValues = setting ? toSignatureValues(setting) : DEFAULT_SIGNATURE_VALUES
  const signer: SignerPreview = {
    name: user?.full_name ?? 'Nombre Apellido',
    dni: user?.dni,
    cargo: user?.cargo,
    area: user?.area,
  }

  const isPdf = archivo?.file?.content_type === 'application/pdf'
  const stampScale = pdfWidthPt > 0 ? PAGE_WIDTH / pdfWidthPt : 0.4

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const { x, y } = pointToPercent(rect, e.clientX, e.clientY)
    setPlacement({ page, x, y })
  }

  return (
    <div className={styles.layout}>
      <div className={styles.sidebar}>
        <div className={styles.docHeader}>
          <span className={styles.docCode}>{archivo?.document_type.code}</span>
          <span className={styles.docName}>{archivo?.nombre}</span>
        </div>

        <SignControlsPanel
          page={page}
          numPages={numPages}
          onPageChange={setPage}
          rotation={rotation}
          onRotationChange={setRotation}
          password={password}
          onPasswordChange={setPassword}
          onSign={() => signMutation.mutate()}
          signing={signMutation.isPending}
          positionChosen={!!placement}
        />
      </div>

      <div className={styles.viewer}>
        <button className={styles.closeBtn} onClick={() => window.close()} title="Cerrar">
          <X size={18} />
        </button>

        {isLoading && (
          <div className={styles.state}>
            <Loader2 size={28} className={styles.spin} />
            <p>Cargando documento…</p>
          </div>
        )}

        {!isLoading && archivo && !isPdf && (
          <div className={styles.state}>
            <FileWarning size={40} />
            <p>La vista previa solo está disponible para documentos PDF.</p>
          </div>
        )}

        {!isLoading && archivo?.file && isPdf && (
          <Document
            file={archivo.file.view_url ?? archivo.file.url}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            loading={<div className={styles.state}><Loader2 size={28} className={styles.spin} /><p>Cargando PDF…</p></div>}
            error={<div className={styles.state}><FileWarning size={40} /><p>No se pudo cargar el PDF.</p></div>}
          >
            <div
              className={styles.pageWrap}
              onClick={handlePageClick}
              title="Haz clic para ubicar la firma"
            >
              <Page
                pageNumber={page}
                width={PAGE_WIDTH}
                onLoadSuccess={(p) => setPdfWidthPt(p.originalWidth)}
                renderAnnotationLayer={false}
                renderTextLayer={false}
              />

              {placement && placement.page === page && (
                <div
                  className={styles.stamp}
                  style={{ left: `${placement.x}%`, top: `${placement.y}%` }}
                >
                  <SignaturePreview
                    setting={stampValues}
                    signer={signer}
                    logoUrl={setting?.logo_url}
                    scale={stampScale}
                    rotation={rotation}
                  />
                </div>
              )}
            </div>
          </Document>
        )}
      </div>
    </div>
  )
}
