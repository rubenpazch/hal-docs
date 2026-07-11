import { PenLine, Loader2, Eye, EyeOff, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { SignatureRotation } from '@/types/signatureSetting'
import styles from './SignControlsPanel.module.css'

interface Props {
  page: number
  numPages: number
  onPageChange: (page: number) => void
  rotation: SignatureRotation
  onRotationChange: (rotation: SignatureRotation) => void
  password: string
  onPasswordChange: (password: string) => void
  onSign: () => void
  signing: boolean
  positionChosen: boolean
}

const ORIENTATIONS: { value: SignatureRotation; label: string }[] = [
  { value: 0, label: 'Horizontal' },
  { value: 90, label: 'Vertical izq.' },
  { value: 270, label: 'Vertical der.' },
]

/**
 * Presentational, controlled panel with the signing controls (page navigation,
 * orientation, certificate password and the sign action). Holds no data of its
 * own so it can be tested in isolation and reused.
 */
export default function SignControlsPanel({
  page,
  numPages,
  onPageChange,
  rotation,
  onRotationChange,
  password,
  onPasswordChange,
  onSign,
  signing,
  positionChosen,
}: Props) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className={styles.panel}>
      <section className={styles.group}>
        <h3 className={styles.groupTitle}>Página</h3>
        <div className={styles.pageNav}>
          <button
            type="button"
            className={styles.pageBtn}
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <span className={styles.pageLabel}>
            {page} / {numPages || '—'}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            aria-label="Página siguiente"
            disabled={numPages > 0 && page >= numPages}
            onClick={() => onPageChange(Math.min(numPages || page + 1, page + 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      <section className={styles.group}>
        <h3 className={styles.groupTitle}>Orientación</h3>
        <div className={styles.orientationBtns}>
          {ORIENTATIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`${styles.orientationBtn}${rotation === opt.value ? ` ${styles.orientationBtnActive}` : ''}`}
              onClick={() => onRotationChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.group}>
        <h3 className={styles.groupTitle}>
          Contraseña del certificado <span className={styles.required}>*</span>
        </h3>
        <div className={styles.passwordWrap}>
          <input
            type={showPassword ? 'text' : 'password'}
            className={styles.passwordInput}
            placeholder="Contraseña del certificado .p12"
            aria-label="Contraseña del certificado"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            autoComplete="current-password"
          />
          <button
            type="button"
            className={styles.togglePassword}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={() => setShowPassword((s) => !s)}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </section>

      {!positionChosen && (
        <p className={styles.hint}>Haz clic sobre el documento para ubicar la firma.</p>
      )}

      <button
        type="button"
        className={styles.signBtn}
        disabled={signing || !password || !positionChosen}
        onClick={onSign}
      >
        {signing ? (
          <><Loader2 size={16} className={styles.spin} /> Firmando…</>
        ) : (
          <><PenLine size={16} /> Firmar documento</>
        )}
      </button>
    </div>
  )
}
