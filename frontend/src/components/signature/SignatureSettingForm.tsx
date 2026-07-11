import type { ChangeEvent } from 'react'
import {
  ALL_SIGNATURE_FIELDS,
  type SignatureField,
  type SignatureSettingValues,
  type SignerPreview,
} from '@/types/signatureSetting'
import SignaturePreview from './SignaturePreview'
import styles from './SignatureSettingForm.module.css'

interface Props {
  value: SignatureSettingValues
  onChange: (next: SignatureSettingValues) => void
  signer: SignerPreview
  logoUrl?: string | null
  onLogoSelect?: (file: File) => void
}

/**
 * Controlled, presentational editor for the signature-stamp configuration.
 * Holds no server state of its own — the parent owns `value` and persistence,
 * which keeps this component reusable and trivially testable.
 */
export default function SignatureSettingForm({
  value,
  onChange,
  signer,
  logoUrl,
  onLogoSelect,
}: Props) {
  const set = (patch: Partial<SignatureSettingValues>) => onChange({ ...value, ...patch })

  const toggleField = (field: SignatureField) => {
    const active = value.fields.includes(field)
    const next = active
      ? value.fields.filter((f) => f !== field)
      : ALL_SIGNATURE_FIELDS.map((f) => f.key).filter(
          (k) => k === field || value.fields.includes(k),
        )
    set({ fields: next })
  }

  const handleLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && onLogoSelect) onLogoSelect(file)
  }

  return (
    <div className={styles.layout}>
      {/* Controls */}
      <div className={styles.controls}>
        <section className={styles.group}>
          <h3 className={styles.groupTitle}>Colores</h3>
          <div className={styles.colorRow}>
            <label className={styles.colorField}>
              <span>Acento</span>
              <input
                type="color"
                aria-label="Color de acento"
                value={value.accent_color}
                onChange={(e) => set({ accent_color: e.target.value })}
              />
            </label>
            <label className={styles.colorField}>
              <span>Texto</span>
              <input
                type="color"
                aria-label="Color de texto"
                value={value.text_color}
                onChange={(e) => set({ text_color: e.target.value })}
              />
            </label>
            <label className={styles.colorField}>
              <span>Fondo</span>
              <input
                type="color"
                aria-label="Color de fondo"
                value={value.bg_color}
                onChange={(e) => set({ bg_color: e.target.value })}
              />
            </label>
          </div>
        </section>

        <section className={styles.group}>
          <h3 className={styles.groupTitle}>Elementos</h3>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={value.show_border}
              onChange={(e) => set({ show_border: e.target.checked })}
            />
            Mostrar borde
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={value.show_qr}
              onChange={(e) => set({ show_qr: e.target.checked })}
            />
            Mostrar código QR de verificación
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={value.show_logo}
              onChange={(e) => set({ show_logo: e.target.checked })}
            />
            Mostrar logo institucional
          </label>
          {value.show_logo && onLogoSelect && (
            <label className={styles.fileField}>
              <span>Subir logo</span>
              <input type="file" accept="image/*" aria-label="Subir logo" onChange={handleLogo} />
            </label>
          )}
        </section>

        <section className={styles.group}>
          <h3 className={styles.groupTitle}>Campos visibles</h3>
          <div className={styles.fieldsGrid}>
            {ALL_SIGNATURE_FIELDS.map(({ key, label }) => (
              <label key={key} className={styles.check}>
                <input
                  type="checkbox"
                  checked={value.fields.includes(key)}
                  onChange={() => toggleField(key)}
                />
                {label}
              </label>
            ))}
          </div>
        </section>

        <section className={styles.group}>
          <h3 className={styles.groupTitle}>Tamaño (puntos)</h3>
          <div className={styles.sizeRow}>
            <label className={styles.numField}>
              <span>Ancho</span>
              <input
                type="number"
                min={80}
                max={400}
                aria-label="Ancho"
                value={value.width}
                onChange={(e) => set({ width: Number(e.target.value) })}
              />
            </label>
            <label className={styles.numField}>
              <span>Alto</span>
              <input
                type="number"
                min={40}
                max={200}
                aria-label="Alto"
                value={value.height}
                onChange={(e) => set({ height: Number(e.target.value) })}
              />
            </label>
          </div>
        </section>

        <section className={styles.group}>
          <h3 className={styles.groupTitle}>Motivo</h3>
          <input
            type="text"
            className={styles.textInput}
            aria-label="Texto del motivo"
            value={value.reason_text}
            onChange={(e) => set({ reason_text: e.target.value })}
          />
        </section>
      </div>

      {/* Live preview */}
      <div className={styles.previewPane}>
        <span className={styles.previewLabel}>Vista previa</span>
        <SignaturePreview setting={value} signer={signer} logoUrl={logoUrl} />
      </div>
    </div>
  )
}
