import type { ProductCategory } from '../data/types'

/** GST rate Mobi applies at the counter. Prices are GST-inclusive. */
export const GST_RATE = 0.18

/** HSN code printed on the tax invoice for each category. */
export const hsnCodes: Record<ProductCategory, string> = {
  Smartphones: '8517',
  Wearables: '8517',
  Audio: '8518',
  Chargers: '8504',
  Accessories: '3926',
}

/** Categories where every unit sold must carry its own IMEI. */
export const imeiCategories: ProductCategory[] = ['Smartphones']

/** A valid IMEI is 15 digits whose last digit is the Luhn check digit. */
export function isValidImei(value: string) {
  if (!/^\d{15}$/.test(value)) return false
  let sum = 0
  for (let i = 0; i < 15; i++) {
    let digit = Number(value[i])
    if (i % 2 === 1) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
  }
  return sum % 10 === 0
}

/** A random IMEI with a correct check digit, for trying the billing flow without a phone in hand. */
export function sampleImei() {
  const body = '35' + Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('')
  for (let check = 0; check < 10; check++) {
    if (isValidImei(body + check)) return body + check
  }
  return body + '0'
}

/** Splits a GST-inclusive amount into taxable value and tax. */
export function splitGst(inclusive: number) {
  const taxable = Math.round((inclusive / (1 + GST_RATE)) * 100) / 100
  return { taxable, tax: Math.round((inclusive - taxable) * 100) / 100 }
}
