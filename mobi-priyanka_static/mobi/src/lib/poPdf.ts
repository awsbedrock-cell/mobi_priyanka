/**
 * Builds the Purchase Order PDF with pdf-lib (A4, Helvetica). The same bytes are previewed,
 * downloaded and attached to the supplier email, so what the user checks is what the supplier gets.
 * Helvetica has no rupee glyph, so amounts are written "Rs. 1,23,456.00".
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

export interface PoPdfShop {
  brand: string
  name: string
  address: string
  phone?: string
  gstin?: string
}

export interface PoPdfSupplier {
  name: string
  contact?: string
  phone?: string
  email?: string
  city?: string
  gstin?: string
  terms?: number
}

export interface PoPdfLine {
  name: string
  sku?: string
  qty: number
  cost: number
}

export interface PoPdfInput {
  id: string
  date: string
  expected: string
  shop: PoPdfShop
  supplier: PoPdfSupplier
  lines: PoPdfLine[]
  note?: string
  status: string
}

const ink = rgb(0.09, 0.08, 0.15)
const muted = rgb(0.42, 0.42, 0.48)
const line = rgb(0.86, 0.86, 0.9)
const brandColor = rgb(0.36, 0.2, 0.75)
const soft = rgb(0.96, 0.95, 0.99)

/** Rs. with Indian digit grouping and paise. */
export const pdfMoney = (n: number) => `Rs. ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const pdfDate = (iso: string) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Helvetica (WinAnsi) cannot draw every character; replace what it cannot so drawing never throws. */
export const safe = (font: PDFFont, text: string) =>
  [...(text ?? '')]
    .map((ch) => (ch === '₹' ? 'Rs.' : ch === '·' ? '-' : ch === '—' || ch === '–' ? '-' : ch === '…' ? '...' : ch))
    .map((ch) => { try { font.encodeText(ch); return ch } catch { return '?' } })
    .join('')

/** Break text into lines that fit `width` at `size`. */
export function wrap(font: PDFFont, text: string, size: number, width: number) {
  const out: string[] = []
  for (const para of safe(font, text).split(/\n/)) {
    let cur = ''
    for (const word of para.split(/\s+/)) {
      const next = cur ? `${cur} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width) cur = next
      else {
        if (cur) out.push(cur)
        cur = word
        while (font.widthOfTextAtSize(cur, size) > width && cur.length > 1) {
          let cut = cur.length - 1
          while (cut > 1 && font.widthOfTextAtSize(cur.slice(0, cut), size) > width) cut--
          out.push(cur.slice(0, cut))
          cur = cur.slice(cut)
        }
      }
    }
    out.push(cur)
  }
  return out
}

export async function buildPoPdf(po: PoPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Purchase Order ${po.id}`)
  doc.setAuthor(po.shop.brand)
  doc.setSubject(`Purchase order to ${po.supplier.name}`)
  doc.setCreator('Mobi')
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  const W = 595.28, H = 841.89, M = 42
  let page: PDFPage = doc.addPage([W, H])
  let y = H - M

  const text = (t: string, x: number, yy: number, size = 9.5, font = regular, color = ink) => page.drawText(safe(font, t), { x, y: yy, size, font, color })
  const right = (t: string, xr: number, yy: number, size = 9.5, font = regular, color = ink) => { const s = safe(font, t); page.drawText(s, { x: xr - font.widthOfTextAtSize(s, size), y: yy, size, font, color }) }

  // Header band
  page.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: soft })
  page.drawRectangle({ x: 0, y: H - 92, width: 6, height: 92, color: brandColor })
  text(po.shop.brand, M, H - 44, 18, bold, brandColor)
  text(po.shop.name, M, H - 60, 10, bold)
  wrap(regular, po.shop.address, 9, 250).slice(0, 2).forEach((l, i) => text(l, M, H - 73 - i * 11, 9, regular, muted))
  right('PURCHASE ORDER', W - M, H - 44, 16, bold)
  right(po.id, W - M, H - 61, 11, bold, brandColor)
  right(`Date: ${pdfDate(po.date)}`, W - M, H - 75, 9, regular, muted)
  y = H - 116

  // From / To blocks
  const colW = (W - 2 * M - 20) / 2
  const block = (x: number, title: string, rows: string[]) => {
    text(title, x, y, 8, bold, muted)
    let yy = y - 15
    rows.filter(Boolean).forEach((r, i) => { for (const l of wrap(i === 0 ? bold : regular, r, i === 0 ? 10.5 : 9, colW)) { text(l, x, yy, i === 0 ? 10.5 : 9, i === 0 ? bold : regular); yy -= i === 0 ? 14 : 12 } })
    return yy
  }
  const s = po.supplier
  const yFrom = block(M, 'BUYER (SHIP TO)', [
    `${po.shop.brand} - ${po.shop.name}`,
    po.shop.address,
    po.shop.phone ? `Phone: ${po.shop.phone}` : '',
    po.shop.gstin ? `GSTIN: ${po.shop.gstin}` : '',
  ])
  const yTo = block(M + colW + 20, 'SUPPLIER', [
    s.name,
    s.contact ? `Attn: ${s.contact}` : '',
    s.city ?? '',
    s.phone ? `Phone: ${s.phone}` : '',
    s.email ? `Email: ${s.email}` : '',
    s.gstin ? `GSTIN: ${s.gstin}` : '',
  ])
  y = Math.min(yFrom, yTo) - 8

  // Key facts row
  const facts: Array<[string, string]> = [
    ['PO number', po.id],
    ['Order date', pdfDate(po.date)],
    ['Expected delivery', pdfDate(po.expected)],
    ['Payment terms', s.terms ? `${s.terms} days credit` : 'As agreed'],
  ]
  page.drawRectangle({ x: M, y: y - 34, width: W - 2 * M, height: 38, borderColor: line, borderWidth: 0.8 })
  const fw = (W - 2 * M) / facts.length
  facts.forEach(([k, v], i) => { text(k.toUpperCase(), M + 10 + i * fw, y - 10, 7, bold, muted); text(v, M + 10 + i * fw, y - 25, 10, bold) })
  y -= 54

  // Items table
  const cols = { no: M + 6, item: M + 28, qty: W - M - 190, cost: W - M - 96, amt: W - M - 6 }
  const header = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 20, color: brandColor })
    const white = rgb(1, 1, 1)
    text('#', cols.no, y, 8.5, bold, white)
    text('ITEM', cols.item, y, 8.5, bold, white)
    right('QTY', cols.qty, y, 8.5, bold, white)
    right('UNIT COST', cols.cost, y, 8.5, bold, white)
    right('AMOUNT', cols.amt, y, 8.5, bold, white)
    y -= 22
  }
  header()
  let total = 0, units = 0
  po.lines.forEach((l, i) => {
    const nameLines = wrap(regular, l.name, 9.5, cols.qty - 60 - cols.item)
    const h = nameLines.length * 12 + (l.sku ? 11 : 0) + 12
    if (y - h < 150) {
      page = doc.addPage([W, H]); y = H - M
      text(`${po.id} (continued)`, M, y, 10, bold); y -= 24
      header()
    }
    const amount = l.qty * l.cost
    total += amount; units += l.qty
    text(String(i + 1), cols.no, y, 9.5, regular, muted)
    nameLines.forEach((nl, k) => text(nl, cols.item, y - k * 12, 9.5, k === 0 ? bold : regular))
    if (l.sku) text(`SKU ${l.sku}`, cols.item, y - nameLines.length * 12, 8, regular, muted)
    right(String(l.qty), cols.qty, y, 9.5)
    right(pdfMoney(l.cost), cols.cost, y, 9.5)
    right(pdfMoney(amount), cols.amt, y, 9.5, bold)
    y -= h
    page.drawLine({ start: { x: M, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 0.6, color: line })
  })

  // Totals
  y -= 6
  right(`Total quantity: ${units} units`, cols.cost, y, 9.5, regular, muted)
  y -= 6
  page.drawRectangle({ x: W - M - 220, y: y - 26, width: 220, height: 26, color: soft })
  text('ORDER TOTAL', W - M - 210, y - 17, 9, bold, muted)
  right(pdfMoney(total), cols.amt, y - 17, 12, bold, brandColor)
  y -= 34
  text('Amounts are purchase cost as agreed with the supplier; GST as applicable on the supplier invoice.', M, y, 8, regular, muted)
  y -= 22

  // Note to supplier
  if (po.note?.trim()) {
    const noteLines = wrap(regular, po.note.trim(), 9.5, W - 2 * M - 20)
    if (y - noteLines.length * 12 - 30 < 90) { page = doc.addPage([W, H]); y = H - M }
    page.drawRectangle({ x: M, y: y - noteLines.length * 12 - 14, width: W - 2 * M, height: noteLines.length * 12 + 26, borderColor: line, borderWidth: 0.8 })
    text('NOTE TO SUPPLIER', M + 10, y, 7.5, bold, muted)
    noteLines.forEach((l, i) => text(l, M + 10, y - 14 - i * 12, 9.5))
    y -= noteLines.length * 12 + 40
  }

  // Footer on every page
  const pages = doc.getPages()
  pages.forEach((p, i) => {
    page = p
    page.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: 0.6, color: line })
    text('Please confirm this order and the delivery date by replying to the email it came with.', M, 56, 8.5, regular, muted)
    text(`Please quote ${po.id} on your invoice and delivery challan.`, M, 44, 8.5, regular, muted)
    right(`Page ${i + 1} of ${pages.length}`, W - M, 44, 8, regular, muted)
    if (i === pages.length - 1) {
      right(`For ${po.shop.brand}`, W - M, 100, 9, bold)
      right('Authorised signatory', W - M, 86, 8, regular, muted)
    }
  })

  return doc.save()
}

/** Base64 for the email attachment, in chunks so large arrays do not overflow the call stack. */
export function toBase64(bytes: Uint8Array) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
