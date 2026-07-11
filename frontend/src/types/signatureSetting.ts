export type SignatureField = 'nombre' | 'dni' | 'cargo' | 'area' | 'reason' | 'fecha'

// On-page orientation of the stamp:
//   0   → horizontal
//   90  → vertical, reads bottom-to-top (fits a left margin)
//   270 → vertical, reads top-to-bottom (fits a right margin)
export type SignatureRotation = 0 | 90 | 270

// Full payload returned by GET /signature_setting
export interface SignatureSetting {
  id: number
  accent_color: string
  text_color: string
  bg_color: string
  show_border: boolean
  width: number
  height: number
  show_logo: boolean
  show_qr: boolean
  fields: SignatureField[]
  reason_text: string
  logo_attached: boolean
  logo_url: string | null
  logo_filename: string | null
  updated_at: string
}

// Editable subset sent back on update
export type SignatureSettingValues = Pick<
  SignatureSetting,
  | 'accent_color'
  | 'text_color'
  | 'bg_color'
  | 'show_border'
  | 'width'
  | 'height'
  | 'show_logo'
  | 'show_qr'
  | 'fields'
  | 'reason_text'
>

// Minimal signer info used to render a faithful preview of the stamp
export interface SignerPreview {
  name: string
  dni?: string | null
  cargo?: string | null
  area?: string | null
}

export const ALL_SIGNATURE_FIELDS: { key: SignatureField; label: string }[] = [
  { key: 'nombre', label: 'Nombre' },
  { key: 'dni', label: 'DNI' },
  { key: 'cargo', label: 'Cargo' },
  { key: 'area', label: 'Área' },
  { key: 'reason', label: 'Motivo' },
  { key: 'fecha', label: 'Fecha' },
]

export const DEFAULT_SIGNATURE_VALUES: SignatureSettingValues = {
  accent_color: '#1e3a8a',
  text_color: '#111827',
  bg_color: '#ffffff',
  show_border: true,
  width: 240,
  height: 90,
  show_logo: false,
  show_qr: true,
  fields: ['nombre', 'dni', 'cargo', 'area', 'fecha'],
  reason_text: 'Firmado digitalmente',
}

export function toSignatureValues(setting: SignatureSetting): SignatureSettingValues {
  return {
    accent_color: setting.accent_color,
    text_color: setting.text_color,
    bg_color: setting.bg_color,
    show_border: setting.show_border,
    width: setting.width,
    height: setting.height,
    show_logo: setting.show_logo,
    show_qr: setting.show_qr,
    fields: setting.fields,
    reason_text: setting.reason_text,
  }
}
