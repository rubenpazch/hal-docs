import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck, ShieldAlert, FileSearch, Loader2 } from 'lucide-react'
import api from '@/lib/api'
import styles from './VerificarPage.module.css'

interface VerificationResult {
  found: boolean
  nombre?: string
  document_type?: string
  signed?: boolean
  signed_at?: string | null
  signer?: string | null
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function VerificarPage() {
  const { id } = useParams<{ id: string }>()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['verify', id],
    queryFn: async () => {
      const res = await api.get<VerificationResult>(`/verify/${id}`)
      return res.data
    },
    retry: false,
  })

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.brand}>Verificación de documento</h1>

        {isLoading && (
          <div className={styles.state}>
            <Loader2 size={28} className={styles.spin} />
            <p>Verificando…</p>
          </div>
        )}

        {(isError || (data && !data.found)) && !isLoading && (
          <div className={`${styles.state} ${styles.notFound}`}>
            <FileSearch size={40} />
            <p className={styles.stateTitle}>Documento no encontrado</p>
            <p className={styles.stateHint}>El código no corresponde a ningún documento registrado.</p>
          </div>
        )}

        {data?.found && !isLoading && (
          <div className={styles.result}>
            <div className={`${styles.badge} ${data.signed ? styles.badgeOk : styles.badgeWarn}`}>
              {data.signed ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
              {data.signed ? 'Documento firmado digitalmente' : 'Documento sin firma digital'}
            </div>

            <dl className={styles.details}>
              <div className={styles.row}>
                <dt>Documento</dt>
                <dd>{data.nombre}</dd>
              </div>
              {data.document_type && (
                <div className={styles.row}>
                  <dt>Tipo</dt>
                  <dd>{data.document_type}</dd>
                </div>
              )}
              {data.signed && (
                <>
                  <div className={styles.row}>
                    <dt>Firmante</dt>
                    <dd>{data.signer ?? '—'}</dd>
                  </div>
                  <div className={styles.row}>
                    <dt>Fecha de firma</dt>
                    <dd>{formatDate(data.signed_at)}</dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        )}
      </div>
    </div>
  )
}
