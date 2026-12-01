/**
 * Bill Setup: how the shop's bills (tax invoices) look and are numbered. Saved per store in this
 * browser and read by POS, the invoice view, the WhatsApp text and the bill PDF, so what the owner
 * sets here is exactly what the next bill shows. Nothing secret is kept here: a UPI ID is printed
 * on every bill anyway, and no bank account numbers or passwords are stored.
 */
import { useEffect, useState } from 'react'
import { QRCodeDecoderErrorCorrectionLevel, QRCodeEncoder } from '@zxing/library'

export type BillSize = 'A4' | '80mm' | '58mm'

export interface BillSettings {
  prefix: string
  /** First number to use; the counter never goes back below bills already made. */
  start: number
  size: BillSize
  showLogo: boolean
  showHsn: boolean
  showImei: boolean
  showUpiQr: boolean
  upiId: string
  upiName: string
  terms: string
  thanks: string
  signatory: string
}

export const billSizes: Array<{ value: BillSize; label: string; hint: string }> = [
  { value: 'A4', label: 'A4 page', hint: 'Normal printer, full GST bill' },
  { value: '80mm', label: '80 mm roll', hint: 'Thermal printer (3 inch)' },
  { value: '58mm', label: '58 mm roll', hint: 'Small thermal printer (2 inch)' },
]

export const defaultBillSettings: BillSettings = {
  prefix: 'INV-',
  start: 1099,
  size: 'A4',
  showLogo: true,
  showHsn: true,
  showImei: true,
  showUpiQr: false,
  upiId: '',
  upiName: '',
  terms: 'Goods once sold will be exchanged only as per brand warranty.\nWarranty is provided by the brand service centre.',
  thanks: 'Thank you for shopping with us!',
  signatory: '',
}

const key = (storeId: string) => `mobi:bill-settings:${storeId}`
const EVENT = 'mobi:bill-settings'

export function readBillSettings(storeId: string): BillSettings {
  try {
    const raw = localStorage.getItem(key(storeId))
    if (raw) return { ...defaultBillSettings, ...(JSON.parse(raw) as Partial<BillSettings>) }
  } catch {
    /* storage blocked: use defaults */
  }
  return defaultBillSettings
}

export function saveBillSettings(storeId: string, settings: BillSettings) {
  try {
    localStorage.setItem(key(storeId), JSON.stringify(settings))
  } catch {
    /* storage blocked: settings last for this visit only */
  }
  memory.set(storeId, settings)
  window.dispatchEvent(new CustomEvent(EVENT, { detail: storeId }))
}

/** Fallback when browser storage is blocked, so a save still applies until the page is closed. */
const memory = new Map<string, BillSettings>()

export function useBillSettings(storeId: string): BillSettings {
  const read = () => memory.get(storeId) ?? readBillSettings(storeId)
  const [settings, setSettings] = useState<BillSettings>(read)
  useEffect(() => {
    setSettings(read())
    const on = () => setSettings(read())
    window.addEventListener(EVENT, on)
    window.addEventListener('storage', on)
    return () => {
      window.removeEventListener(EVENT, on)
      window.removeEventListener('storage', on)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId])
  return settings
}

export function currentBillSettings(storeId: string): BillSettings {
  return memory.get(storeId) ?? readBillSettings(storeId)
}

/** name@bank, the shape every UPI app accepts. */
export const upiIdPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,63}$/

export function validateBillSettings(s: BillSettings): Partial<Record<keyof BillSettings, string>> {
  const e: Partial<Record<keyof BillSettings, string>> = {}
  if (!s.prefix.trim()) e.prefix = 'Enter a bill number prefix, e.g. INV- or MOB/25-26/'
  else if (s.prefix.length > 16) e.prefix = 'Keep the prefix to 16 characters or fewer'
  else if (!/^[A-Za-z0-9/\-_.]+$/.test(s.prefix)) e.prefix = 'Use letters, numbers, / - _ or . only (GST bill numbers allow these)'
  if (!Number.isInteger(s.start) || s.start < 1) e.start = 'Enter a number of 1 or more'
  if (`${s.prefix}${s.start}`.length > 16) e.start = 'Prefix + number must be 16 characters or fewer (GST rule)'
  if (s.showUpiQr) {
    if (!s.upiId.trim()) e.upiId = 'Enter the shop UPI ID to print a payment QR'
    else if (!upiIdPattern.test(s.upiId.trim())) e.upiId = 'UPI ID looks like name@bank, e.g. skymobiles@okaxis'
  } else if (s.upiId.trim() && !upiIdPattern.test(s.upiId.trim())) e.upiId = 'UPI ID looks like name@bank, e.g. skymobiles@okaxis'
  return e
}

/** Standard UPI payment link; any UPI app opens it with the amount filled in. */
export function upiLink(s: Pick<BillSettings, 'upiId' | 'upiName'>, amount: number, note: string) {
  const q = new URLSearchParams({ pa: s.upiId.trim(), pn: s.upiName.trim() || 'Shop', am: amount.toFixed(2), cu: 'INR', tn: note })
  return `upi://pay?${q.toString()}`
}

/** QR modules for a text (true = dark). */
export function qrMatrix(text: string): boolean[][] {
  const code = QRCodeEncoder.encode(text, QRCodeDecoderErrorCorrectionLevel.M)
  const m = code.getMatrix()
  const out: boolean[][] = []
  for (let y = 0; y < m.getHeight(); y++) {
    const row: boolean[] = []
    for (let x = 0; x < m.getWidth(); x++) row.push(m.get(x, y) === 1)
    out.push(row)
  }
  return out
}

export function invoiceNumber(s: BillSettings, n: number) {
  return `${s.prefix}${n}`
}
