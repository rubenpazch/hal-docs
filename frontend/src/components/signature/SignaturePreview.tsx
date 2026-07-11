import type { CSSProperties } from 'react'
import type {
  SignatureField,
  SignatureRotation,
  SignatureSettingValues,
  SignerPreview,
} from '@/types/signatureSetting'
import styles from './SignaturePreview.module.css'

interface Props {
  setting: SignatureSettingValues
  signer: SignerPreview
  logoUrl?: string | null
  /** Pixels drawn per PDF point. Defaults to 1.6 for a legible on-screen size. */
  scale?: number
  /** On-page orientation. 0 = horizontal, 90/270 = vertical. */
  rotation?: SignatureRotation
  /** Overrides the date shown for the "fecha" field (mostly for tests). */
  date?: string
  className?: string
}

function formatToday(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

function fieldText(
  field: SignatureField,
  setting: SignatureSettingValues,
  signer: SignerPreview,
  date: string,
): string | null {
  switch (field) {
    case 'nombre':
      return signer.name?.trim() || 'Nombre Apellido'
    case 'dni':
      return signer.dni ? `DNI: ${signer.dni}` : null
    case 'cargo':
      return signer.cargo || null
    case 'area':
      return signer.area || null
    case 'reason':
      return setting.reason_text || null
    case 'fecha':
      return `Fecha: ${date}`
    default:
      return null
  }
}

/**
 * Renders an on-screen replica of the digital-signature stamp exactly as it will
 * be drawn onto the PDF. Purely presentational — all data comes from props, so it
 * is reusable both in the settings editor and inside the signing modal.
 */
export default function SignaturePreview({
  setting,
  signer,
  logoUrl,
  scale = 1.6,
  rotation = 0,
  date,
  className,
}: Props) {
  const today = date ?? formatToday()
  const side = Math.min(setting.height - 12, 46)

  const contentW = setting.width * scale
  const contentH = setting.height * scale
  const rotated = rotation !== 0
  // CSS rotate is clockwise; 90 (CCW) → -90deg, 270 (CW) → 90deg.
  const cssDeg = rotation === 90 ? -90 : rotation === 270 ? 90 : 0

  const boxStyle: CSSProperties = {
    width: contentW,
    height: contentH,
    backgroundColor: setting.bg_color,
    border: setting.show_border ? `${scale}px solid ${setting.accent_color}` : '1px solid transparent',
    padding: 6 * scale,
    gap: 6 * scale,
    ...(rotated
      ? { position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%, -50%) rotate(${cssDeg}deg)` }
      : {}),
  }

  // The wrapper reserves the rotated footprint (width/height swapped).
  const wrapperStyle: CSSProperties = {
    position: 'relative',
    width: rotated ? contentH : contentW,
    height: rotated ? contentW : contentH,
  }

  const squareStyle: CSSProperties = { width: side * scale, height: side * scale }

  const lines = setting.fields
    .map((field) => ({ field, text: fieldText(field, setting, signer, today) }))
    .filter((l): l is { field: SignatureField; text: string } => l.text !== null)

  return (
    <div className={styles.wrapper} style={wrapperStyle}>
      <div
        className={`${styles.box}${className ? ` ${className}` : ''}`}
        style={boxStyle}
        data-testid="signature-preview"
        role="img"
        aria-label="Vista previa de la firma digital"
      >
        {setting.show_logo && (
          <div className={styles.logo} style={squareStyle} data-testid="signature-logo">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo institucional" className={styles.logoImg} />
            ) : (
              <span className={styles.logoPlaceholder}>LOGO</span>
            )}
          </div>
        )}

        <div className={styles.text}>
          {lines.map(({ field, text }) => (
            <span
              key={field}
              className={field === 'nombre' ? styles.name : styles.line}
              style={{
                color: field === 'nombre' ? setting.accent_color : setting.text_color,
                fontSize: (field === 'nombre' ? 8 : 6.5) * scale,
              }}
            >
              {text}
            </span>
          ))}
        </div>

        {setting.show_qr && (
          <div
            className={styles.qr}
            style={squareStyle}
            data-testid="signature-qr"
            role="img"
            aria-label="Código QR de verificación"
          />
        )}
      </div>
    </div>
  )
}
