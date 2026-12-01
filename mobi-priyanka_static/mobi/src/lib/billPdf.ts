/**
 * Bill (tax invoice) PDF in the size chosen in Bill Setup: an A4 page, or a long receipt
 * 80 mm / 58 mm wide for thermal printers. Built in the browser with pdf-lib, the same layout
 * and numbers as the bill on screen. Helvetica has no rupee glyph, so amounts read "Rs.".
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib'
import { GST_RATE, splitGst } from './gst'
import { pdfMoney, safe, wrap } from './poPdf'
import { qrMatrix, upiLink, type BillSettings } from './billSettings'
import type { TaxInvoiceData } from '../components/pos/TaxInvoice'

export interface BillShop {
  brand: string
  name: string
  address: string
  gstin: string
  phone: string
  logo?: string
  /** Brand colour for the letter logo when no logo is uploaded. */
  color?: ReturnType<typeof rgb>
}

const ink = rgb(0.07, 0.07, 0.1)
const muted = rgb(0.4, 0.4, 0.45)
const rule = rgb(0.8, 0.8, 0.85)
const MM = 72 / 25.4

async function embedLogo(doc: PDFDocument, logo?: string): Promise<PDFImage | null> {
  if (!logo?.startsWith('data:image/')) return null
  try {
    const bytes = Uint8Array.from(atob(logo.split(',')[1]), (c) => c.charCodeAt(0))
    return logo.startsWith('data:image/png') ? await doc.embedPng(bytes) : logo.startsWith('data:image/jp') ? await doc.embedJpg(bytes) : null
  } catch {
    return null
  }
}

function drawQr(page: PDFPage, text: string, x: number, y: number, size: number) {
  const m = qrMatrix(text)
  const n = m.length + 8
  const cell = size / n
  page.drawRectangle({ x, y, width: size, height: size, color: rgb(1, 1, 1) })
  m.forEach((row, r) => row.forEach((on, c) => {
    if (on) page.drawRectangle({ x: x + (c + 4) * cell, y: y + size - (r + 5) * cell, width: cell + 0.05, height: cell + 0.05, color: rgb(0, 0, 0) })
  }))
}

export async function buildBillPdf(data: TaxInvoiceData, shop: BillShop, bill: BillSettings, size: BillSettings['size'] = bill.size): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Bill ${data.id}`)
  doc.setAuthor(shop.brand)
  doc.setCreator('Mobi')
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const logo = bill.showLogo ? await embedLogo(doc, shop.logo) : null
  const { taxable, tax } = splitGst(data.total)
  const half = GST_RATE * 50
  const due = data.total - (data.exchange?.value ?? 0)
  const qr = bill.showUpiQr && bill.upiId && data.payment !== 'Card' ? upiLink(bill, due, `Bill ${data.id}`) : ''
  const terms = bill.terms.split('\n').map((t) => t.trim()).filter(Boolean)
  const paidLabel = data.emi ? 'Down payment' : data.payment === 'Udhaar' ? 'On udhaar' : `Paid by ${data.payment}`
  const paidValue = data.emi ? data.emi.down : due

  function monogram(pg: PDFPage, x: number, y: number, s: number, mono = false) {
    const letter = safe(bold, (shop.brand.trim()[0] ?? 'M').toUpperCase())
    pg.drawRectangle({ x, y, width: s, height: s, color: mono ? rgb(0.1, 0.1, 0.1) : shop.color ?? rgb(0.3, 0.16, 0.55) })
    const fs = s * 0.55
    pg.drawText(letter, { x: x + (s - bold.widthOfTextAtSize(letter, fs)) / 2, y: y + s * 0.3, size: fs, font: bold, color: rgb(1, 1, 1) })
  }

  if (size === 'A4') return a4()
  return thermal(size === '80mm' ? 80 : 58)

  async function a4() {
    const W = 595.28, H = 841.89, M = 40
    let page = doc.addPage([W, H])
    let y = H - M
    const t = (s: string, x: number, yy: number, sz = 9.5, f: PDFFont = regular, c = ink) => page.drawText(safe(f, s), { x, y: yy, size: sz, font: f, color: c })
    const r = (s: string, xr: number, yy: number, sz = 9.5, f: PDFFont = regular, c = ink) => { const v = safe(f, s); page.drawText(v, { x: xr - f.widthOfTextAtSize(v, sz), y: yy, size: sz, font: f, color: c }) }
    let x0 = M
    if (logo) { const s = 46 / Math.max(logo.width, logo.height); page.drawImage(logo, { x: M, y: y - 46, width: logo.width * s, height: logo.height * s }); x0 = M + 56 }
    else if (bill.showLogo) { monogram(page, M, y - 46, 46); x0 = M + 56 }
    t(shop.brand, x0, y - 14, 17, bold)
    t(shop.name, x0, y - 29, 10, bold, muted)
    let yy = y - 42
    for (const l of wrap(regular, shop.address, 9, 280).slice(0, 2)) { t(l, x0, yy, 9, regular, muted); yy -= 11 }
    t([shop.gstin ? `GSTIN ${shop.gstin}` : 'GSTIN not set', shop.phone ? `Ph ${shop.phone}` : ''].filter(Boolean).join('   '), x0, yy, 9, regular, muted)
    r('TAX INVOICE', W - M, y - 14, 15, bold)
    r('Demo sample - not valid for tax', W - M, y - 27, 8, regular, muted)
    r(`Invoice no. ${data.id}`, W - M, y - 42, 10, bold)
    r(`Date ${data.date}`, W - M, y - 55, 9, regular, muted)
    r(data.interstate ? 'Inter-state supply' : 'Intra-state supply', W - M, y - 67, 9, regular, muted)
    y = Math.min(yy, y - 67) - 16
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: rule })
    y -= 16
    t('BILL TO', M, y, 8, bold, muted); y -= 13
    t(data.customer, M, y, 10.5, bold); y -= 12
    if (data.customerGstin) { t(`GSTIN ${data.customerGstin}`, M, y, 9, regular, muted); y -= 12 }
    y -= 10
    // table
    const cQty = W - M - 120, cHsn = W - M - 190
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 20, color: rgb(0.94, 0.94, 0.96) })
    t('Item', M + 6, y, 9, bold); if (bill.showHsn) t('HSN', cHsn, y, 9, bold); r('Qty', cQty + 20, y, 9, bold); r('Amount', W - M - 6, y, 9, bold)
    y -= 22
    for (const line of data.lines) {
      const nameLines = wrap(regular, line.name, 9.5, cHsn - M - 20)
      const extra = bill.showImei ? line.imeis : []
      const h = (nameLines.length + extra.length) * 12 + 8
      if (y - h < 200) { page = doc.addPage([W, H]); y = H - M }
      nameLines.forEach((l, i) => t(l, M + 6, y - i * 12, 9.5, i === 0 ? bold : regular))
      extra.forEach((imei, i) => t(`IMEI ${imei}`, M + 6, y - (nameLines.length + i) * 12, 8.5, regular, muted))
      if (bill.showHsn) t(line.hsn, cHsn, y, 9.5, regular, muted)
      r(String(line.qty), cQty + 20, y, 9.5)
      r(pdfMoney(line.amount), W - M - 6, y, 9.5, bold)
      y -= h
      page.drawLine({ start: { x: M, y: y + 14 }, end: { x: W - M, y: y + 14 }, thickness: 0.5, color: rule })
    }
    // totals
    y -= 8
    const totals: Array<[string, string, boolean?]> = []
    if (data.discount > 0) totals.push(['Discount', `- ${pdfMoney(data.discount)}`])
    totals.push(['Taxable value', pdfMoney(taxable)])
    if (data.interstate) totals.push([`IGST ${GST_RATE * 100}%`, pdfMoney(tax)])
    else totals.push([`CGST ${half}%`, pdfMoney(tax / 2)], [`SGST ${half}%`, pdfMoney(tax / 2)])
    totals.push(['Total', pdfMoney(data.total), true])
    if (data.exchange) totals.push([`Less: old phone ${data.exchange.model}`, `- ${pdfMoney(data.exchange.value)}`])
    if (data.emi) totals.push([`EMI via ${data.emi.partner}`, `${pdfMoney(data.emi.monthly)} x ${data.emi.tenure}`])
    totals.push([paidLabel, pdfMoney(paidValue), true])
    const top = y
    for (const [l, v, b] of totals) { t(l, W - M - 230, y, b ? 10.5 : 9.5, b ? bold : regular, b ? ink : muted); r(v, W - M - 6, y, b ? 10.5 : 9.5, b ? bold : regular); y -= b ? 17 : 14 }
    if (qr) {
      drawQr(page, qr, M, top - 96, 100)
      t('Scan to pay by UPI', M + 110, top - 30, 9.5, bold)
      t(bill.upiId, M + 110, top - 44, 9, regular, muted)
      t(pdfMoney(due), M + 110, top - 58, 9, regular, muted)
      y = Math.min(y, top - 106)
    }
    y -= 14
    page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 0.8, color: rule })
    y -= 10
    if (terms.length) { t('Terms & conditions', M, y, 8.5, bold, muted); y -= 12 }
    terms.forEach((term, i) => { for (const l of wrap(regular, `${i + 1}. ${term}`, 8.5, 330)) { t(l, M, y, 8.5, regular, muted); y -= 11 } })
    if (bill.thanks) { y -= 4; t(bill.thanks, M, y, 9.5, bold) }
    if (bill.signatory) {
      r(`For ${shop.brand}`, W - M, 120, 9, regular, muted)
      page.drawLine({ start: { x: W - M - 150, y: 82 }, end: { x: W - M, y: 82 }, thickness: 0.6, color: rule })
      r(bill.signatory, W - M, 70, 9.5, bold)
      r('Authorised signatory', W - M, 58, 8, regular, muted)
    }
    t('This is a computer-generated bill from Mobi (demo).', M, 36, 7.5, regular, muted)
    return doc.save()
  }

  async function thermal(mm: number) {
    const W = mm * MM, M = mm === 80 ? 10 : 7, fs = mm === 80 ? 8.5 : 7.5, lh = fs + 3
    const cw = W - 2 * M
    // Lay out once as instructions, then size the page to fit.
    type Op = { kind: 'c' | 'l' | 'lr' | 'rule' | 'gap' | 'qr' | 'logo'; a?: string; b?: string; f?: PDFFont; s?: number; h: number }
    const ops: Op[] = []
    const c = (a: string, f: PDFFont = regular, s = fs) => wrap(f, a, s, cw).forEach((l) => ops.push({ kind: 'c', a: l, f, s, h: s + 3 }))
    const l = (a: string, f: PDFFont = regular, s = fs) => wrap(f, a, s, cw).forEach((x) => ops.push({ kind: 'l', a: x, f, s, h: s + 3 }))
    const lr = (a: string, b: string, f: PDFFont = regular) => ops.push({ kind: 'lr', a, b, f, s: fs, h: lh })
    const hr = () => ops.push({ kind: 'rule', h: 8 })
    if (bill.showLogo) ops.push({ kind: 'logo', h: 34 })
    c(shop.brand, bold, fs + 3)
    c(shop.name)
    if (shop.address) c(shop.address)
    if (shop.phone) c(`Ph: ${shop.phone}`)
    if (shop.gstin) c(`GSTIN: ${shop.gstin}`)
    ops.push({ kind: 'gap', h: 3 })
    c('TAX INVOICE (demo)', bold)
    hr()
    lr(`Bill: ${data.id}`, data.date)
    l(`To: ${data.customer}`)
    if (data.customerGstin) l(`GSTIN: ${data.customerGstin}`)
    hr()
    for (const line of data.lines) {
      l(line.name, bold)
      lr(`${line.qty} x${bill.showHsn ? `  HSN ${line.hsn}` : ''}`, pdfMoney(line.amount))
      if (bill.showImei) line.imeis.forEach((imei) => l(`IMEI ${imei}`))
    }
    hr()
    if (data.discount > 0) lr('Discount', `-${pdfMoney(data.discount)}`)
    lr('Taxable', pdfMoney(taxable))
    if (data.interstate) lr(`IGST ${GST_RATE * 100}%`, pdfMoney(tax))
    else { lr(`CGST ${half}%`, pdfMoney(tax / 2)); lr(`SGST ${half}%`, pdfMoney(tax / 2)) }
    lr('TOTAL', pdfMoney(data.total), bold)
    if (data.exchange) lr('Less old phone', `-${pdfMoney(data.exchange.value)}`)
    lr(paidLabel, pdfMoney(paidValue), bold)
    if (qr) { ops.push({ kind: 'gap', h: 4 }); ops.push({ kind: 'qr', a: qr, h: (mm === 80 ? 110 : 90) + 4 }); c(`Scan to pay ${bill.upiId}`) }
    if (terms.length || bill.thanks) hr()
    terms.forEach((term) => l(`* ${term}`))
    if (bill.thanks) { ops.push({ kind: 'gap', h: 3 }); c(bill.thanks, bold) }
    const H = ops.reduce((s, o) => s + o.h, 0) + 2 * M + 10
    const page = doc.addPage([W, H])
    let y = H - M
    for (const o of ops) {
      const f = o.f ?? regular, s = o.s ?? fs
      if (o.kind === 'logo' && !logo) monogram(page, (W - 28) / 2, y - 28, 28, true)
      else if (o.kind === 'logo' && logo) { const k = 28 / Math.max(logo.width, logo.height); page.drawImage(logo, { x: (W - logo.width * k) / 2, y: y - 28, width: logo.width * k, height: logo.height * k }) }
      else if (o.kind === 'c') { const v = safe(f, o.a!); page.drawText(v, { x: (W - f.widthOfTextAtSize(v, s)) / 2, y: y - s, size: s, font: f, color: ink }) }
      else if (o.kind === 'l') page.drawText(safe(f, o.a!), { x: M, y: y - s, size: s, font: f, color: ink })
      else if (o.kind === 'lr') { const b = safe(f, o.b!); const bw = f.widthOfTextAtSize(b, s); const a = wrap(f, o.a!, s, cw - bw - 4)[0] ?? ''; page.drawText(a, { x: M, y: y - s, size: s, font: f, color: ink }); page.drawText(b, { x: W - M - bw, y: y - s, size: s, font: f, color: ink }) }
      else if (o.kind === 'rule') page.drawLine({ start: { x: M, y: y - 4 }, end: { x: W - M, y: y - 4 }, thickness: 0.6, color: muted, dashArray: [2, 2] })
      else if (o.kind === 'qr') { const q = mm === 80 ? 110 : 90; drawQr(page, o.a!, (W - q) / 2, y - q - 2, q) }
      y -= o.h
    }
    return doc.save()
  }
}
