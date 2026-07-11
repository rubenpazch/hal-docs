import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Settings, Save, Loader2 } from 'lucide-react'
import { signatureSettingService } from '@/services/signatureSettingService'
import { useAuthStore } from '@/store/authStore'
import SignatureSettingForm from '@/components/signature/SignatureSettingForm'
import {
  toSignatureValues,
  type SignatureSettingValues,
  type SignerPreview,
} from '@/types/signatureSetting'
import styles from './ConfiguracionPage.module.css'

function errorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { errors?: string[] } } })?.response?.data
  return data?.errors?.[0] ?? fallback
}

export default function ConfiguracionPage() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  // Draft holds only the admin's unsaved edits; the effective form values are the
  // server values overlaid with the draft. This avoids syncing state in an effect.
  const [draft, setDraft] = useState<SignatureSettingValues | null>(null)

  const { data: setting, isLoading } = useQuery({
    queryKey: ['signature-setting'],
    queryFn: signatureSettingService.get,
  })

  const values: SignatureSettingValues | null =
    draft ?? (setting ? toSignatureValues(setting) : null)

  const saveMutation = useMutation({
    mutationFn: (v: SignatureSettingValues) => signatureSettingService.update(v),
    onSuccess: (updated) => {
      qc.setQueryData(['signature-setting'], updated)
      setDraft(null)
      toast.success('Diseño de firma actualizado')
    },
    onError: (err) => toast.error(errorMessage(err, 'No se pudo guardar la configuración')),
  })

  const logoMutation = useMutation({
    mutationFn: (file: File) => signatureSettingService.updateLogo(file),
    onSuccess: (updated) => {
      qc.setQueryData(['signature-setting'], updated)
      toast.success('Logo actualizado')
    },
    onError: () => toast.error('No se pudo subir el logo'),
  })

  const signer: SignerPreview = {
    name: user?.full_name ?? 'Nombre Apellido',
    dni: user?.dni,
    cargo: user?.cargo,
    area: user?.area,
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleWrap}>
          <div className={styles.titleIcon}>
            <Settings size={20} />
          </div>
          <div>
            <h1 className={styles.title}>Configuración</h1>
            <p className={styles.subtitle}>Diseño del recuadro de la firma digital</p>
          </div>
        </div>
        <button
          type="button"
          className={styles.saveBtn}
          disabled={!values || saveMutation.isPending}
          onClick={() => values && saveMutation.mutate(values)}
        >
          {saveMutation.isPending ? (
            <><Loader2 size={16} className={styles.spin} /> Guardando…</>
          ) : (
            <><Save size={16} /> Guardar cambios</>
          )}
        </button>
      </header>

      <div className={styles.card}>
        {isLoading || !values ? (
          <p className={styles.loading}>Cargando configuración…</p>
        ) : (
          <SignatureSettingForm
            value={values}
            onChange={setDraft}
            signer={signer}
            logoUrl={setting?.logo_url}
            onLogoSelect={(file) => logoMutation.mutate(file)}
          />
        )}
      </div>
    </div>
  )
}
