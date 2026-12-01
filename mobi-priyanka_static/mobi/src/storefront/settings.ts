import { useEffect, useState } from 'react'
import { useBrand } from '../branding/BrandProvider'
import { loadSaved, saveLocal } from '../lib/persist'

/** How the shop's own online store takes orders. */
export interface StorefrontSettings {
  open: boolean
  whatsapp: string
  hours: string
  pickup: boolean
  delivery: boolean
  deliveryFee: number
  freeDeliveryAbove: number
  payAtStore: boolean
  cod: boolean
  upi: boolean
  note: string
}

export const defaultStorefront: StorefrontSettings = {
  open: true,
  whatsapp: '+91 98100 12345',
  hours: '10 AM – 9 PM, Mon–Sat',
  pickup: true,
  delivery: true,
  deliveryFee: 49,
  freeDeliveryAbove: 999,
  payAtStore: true,
  cod: true,
  upi: true,
  note: 'Delivery within 5 km, same day for orders before 6 PM.',
}

export function useStorefrontSettings() {
  const { scope } = useBrand()
  const key = `storefront:${scope}`
  const [settings, setSettings] = useState<StorefrontSettings>(() => ({ ...defaultStorefront, ...loadSaved<StorefrontSettings>(key) }))
  useEffect(() => saveLocal(key, settings), [key, settings])
  return [settings, setSettings] as const
}
