import api from '@/lib/api'
import type { SignatureSetting, SignatureSettingValues } from '@/types/signatureSetting'

// Thin API layer for the global signature-stamp configuration.
export const signatureSettingService = {
  get: async (): Promise<SignatureSetting> => {
    const res = await api.get<SignatureSetting>('/signature_setting')
    return res.data
  },

  update: async (values: Partial<SignatureSettingValues>): Promise<SignatureSetting> => {
    const res = await api.patch<SignatureSetting>('/signature_setting', {
      signature_setting: values,
    })
    return res.data
  },

  updateLogo: async (file: File): Promise<SignatureSetting> => {
    const formData = new FormData()
    formData.append('logo', file)
    const res = await api.patch<SignatureSetting>('/signature_setting', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },
}
