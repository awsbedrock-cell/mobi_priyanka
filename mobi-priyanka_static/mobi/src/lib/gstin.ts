/** GSTIN helpers: format, check digit and state code. Works offline; it does not contact the GST portal. */

export const gstStates: Record<string, string> = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi',
  '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
  '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra',
  '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory',
}

const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/** The 15th character of a GSTIN, computed from the first 14. */
export function gstinCheckDigit(first14: string) {
  let sum = 0
  for (let i = 0; i < 14; i++) {
    const product = CHARS.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2)
    sum += Math.floor(product / 36) + (product % 36)
  }
  return CHARS[(36 - (sum % 36)) % 36]
}

export type GstinCheck = { ok: true; state: string; pan: string } | { ok: false; error: string }

export function checkGstin(raw: string, pan?: string): GstinCheck {
  const g = raw.trim().toUpperCase()
  if (g.length !== 15) return { ok: false, error: 'A GSTIN has 15 characters.' }
  if (!GSTIN_RE.test(g)) return { ok: false, error: 'Format should be 2-digit state code, 10-character PAN, entity number, Z, check character.' }
  const state = gstStates[g.slice(0, 2)]
  if (!state) return { ok: false, error: `State code ${g.slice(0, 2)} is not a valid GST state code.` }
  if (gstinCheckDigit(g.slice(0, 14)) !== g[14]) return { ok: false, error: 'The last character (check digit) does not match. Please re-check the GSTIN.' }
  if (pan && PAN_RE.test(pan.toUpperCase()) && g.slice(2, 12) !== pan.toUpperCase()) return { ok: false, error: 'This GSTIN does not belong to the PAN you entered.' }
  return { ok: true, state, pan: g.slice(2, 12) }
}

/** A valid-format sample GSTIN for demos, built from a PAN and state code. */
export function sampleGstin(pan: string, stateCode = '07') {
  const first14 = `${stateCode}${pan.toUpperCase()}1Z`
  return first14 + gstinCheckDigit(first14)
}
