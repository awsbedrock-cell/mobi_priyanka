import { useBrand } from '../../branding/BrandProvider'
import { formatCurrency, cn } from '../../lib/utils'
import { GST_RATE, splitGst } from '../../lib/gst'
import { qrMatrix, upiLink, useBillSettings, type BillSettings } from '../../lib/billSettings'
import { BrandMark } from '../layout/Logo'

export interface InvoiceLine {
  name: string
  hsn: string
  qty: number
  amount: number
  imeis: string[]
}

export interface TaxInvoiceData {
  id: string
  date: string
  customer: string
  customerGstin: string
  interstate: boolean
  payment: string
  lines: InvoiceLine[]
  discount: number
  total: number
  exchange?: { model: string; imei: string; value: number }
  customerPhone?: string
  emi?: { partner: string; down: number; loan: number; tenure: number; rate: number; monthly: number; loanId: string }
}

const money = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** The invoice as plain text, for pasting into WhatsApp or email. */
export function invoiceText(data: TaxInvoiceData, store: { brand: string; name: string; address: string; gstin: string; phone?: string }, bill?: BillSettings) {
  const { taxable, tax } = splitGst(data.total)
  const rows = data.lines.flatMap((line) => [`${line.name}${bill?.showHsn === false ? '' : ` (HSN ${line.hsn})`} x${line.qty}  ${money(line.amount)}`, ...(bill?.showImei === false ? [] : line.imeis.map((imei) => `  IMEI ${imei}`))])
  const due = data.total - (data.exchange?.value ?? 0)
  const taxRows = data.interstate ? [`IGST ${GST_RATE * 100}%: ${money(tax)}`] : [`CGST ${(GST_RATE * 50).toFixed(0)}%: ${money(tax / 2)}`, `SGST ${(GST_RATE * 50).toFixed(0)}%: ${money(tax / 2)}`]
  return [
    `TAX INVOICE ${data.id} (DEMO SAMPLE, not valid for tax)`,
    `${store.brand} · ${store.name}`,
    store.address,
    store.gstin ? `GSTIN ${store.gstin}` : '',
    store.phone ? `Ph: ${store.phone}` : '',
    `Date: ${data.date}`,
    `Bill to: ${data.customer}${data.customerGstin ? ` (GSTIN ${data.customerGstin})` : ''}`,
    '',
    ...rows,
    '',
    data.discount > 0 ? `Discount: -${money(data.discount)}` : '',
    `Taxable value: ${money(taxable)}`,
    ...taxRows,
    `Invoice total: ${money(data.total)}`,
    data.exchange ? `Less: old phone ${data.exchange.model} (IMEI ${data.exchange.imei}): -${money(data.exchange.value)}` : '',
    data.emi
      ? `EMI via ${data.emi.partner}: down payment ${money(data.emi.down)}, loan ${money(data.emi.loan)}, ${money(data.emi.monthly)} x ${data.emi.tenure} months${data.emi.loanId ? ` (Loan ID ${data.emi.loanId})` : ''}`
      : `${data.payment === 'Udhaar' ? 'On udhaar' : `Paid by ${data.payment}`}: ${money(due)}`,
    bill?.upiId && data.payment === 'Udhaar' ? `Pay by UPI: ${bill.upiId}` : '',
    '',
    ...(bill?.terms ? bill.terms.split('\n').filter(Boolean) : []),
    bill?.thanks ?? '',
  ]
    .filter((row, index, all) => row !== '' || all[index - 1] !== '')
    .join('\n')
}

/** UPI payment QR drawn as SVG squares (encoded in the browser, nothing sent anywhere). */
export function UpiQr({ text, size = 112 }: { text: string; size?: number }) {
  let m: boolean[][] = []
  try { m = qrMatrix(text) } catch { return null }
  const n = m.length + 8
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} role="img" aria-label="UPI payment QR code" className="bg-white" shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      {m.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x + 4} y={y + 4} width={1} height={1} fill="#000" /> : null)))}
    </svg>
  )
}

export function TaxInvoice({ data, settings, size }: { data: TaxInvoiceData; settings?: BillSettings; size?: BillSettings['size'] }) {
  const { brand, store } = useBrand()
  const saved = useBillSettings(store.id)
  const bill = settings ?? saved
  const paper = size ?? bill.size
  const thermal = paper !== 'A4'
  const { taxable, tax } = splitGst(data.total)
  const half = GST_RATE * 50
  const due = data.total - (data.exchange?.value ?? 0)
  const qr = bill.showUpiQr && bill.upiId && data.payment !== 'Card' ? upiLink(bill, due, `Bill ${data.id}`) : ''
  const terms = bill.terms.split('\n').map((t) => t.trim()).filter(Boolean)

  if (thermal) {
    const w = paper === '80mm' ? 'max-w-[302px]' : 'max-w-[219px]'
    const Row = ({ l, r, b }: { l: string; r: string; b?: boolean }) => (
      <div className={cn('flex justify-between gap-2', b && 'font-bold')}><span className="min-w-0">{l}</span><span className="shrink-0 tabular-nums">{r}</span></div>
    )
    return (
      <div className={cn('mx-auto w-full rounded-md border border-dashed border-border-strong bg-white px-3 py-4 font-mono text-[11px] leading-snug text-[#111]', w, paper === '58mm' && 'text-[10px]')} data-bill-size={paper}>
        <div className="text-center">
          {bill.showLogo && <BrandMark brand={brand} className="mx-auto mb-1 h-9 w-9 rounded-md grayscale" />}
          <p className="text-[13px] font-bold">{brand.name}</p>
          <p>{store.name}</p>
          {store.address && <p>{store.address}</p>}
          {store.phone && <p>Ph: {store.phone}</p>}
          {store.gstin && <p>GSTIN: {store.gstin}</p>}
          <p className="mt-1 font-bold">TAX INVOICE <span className="font-normal">(demo)</span></p>
        </div>
        <div className="my-1.5 border-t border-dashed border-[#999]" />
        <Row l={`Bill: ${data.id}`} r={data.date} />
        <p className="truncate">To: {data.customer}</p>
        <div className="my-1.5 border-t border-dashed border-[#999]" />
        {data.lines.map((line) => (
          <div key={line.name} className="mb-1">
            <p className="font-semibold">{line.name}</p>
            <Row l={`${line.qty} x${bill.showHsn ? `  HSN ${line.hsn}` : ''}`} r={money(line.amount)} />
            {bill.showImei && line.imeis.map((imei) => <p key={imei}>IMEI {imei}</p>)}
          </div>
        ))}
        <div className="my-1.5 border-t border-dashed border-[#999]" />
        {data.discount > 0 && <Row l="Discount" r={`-${money(data.discount)}`} />}
        <Row l="Taxable" r={money(taxable)} />
        {data.interstate ? <Row l={`IGST ${GST_RATE * 100}%`} r={money(tax)} /> : <><Row l={`CGST ${half}%`} r={money(tax / 2)} /><Row l={`SGST ${half}%`} r={money(tax / 2)} /></>}
        <Row l="TOTAL" r={money(data.total)} b />
        {data.exchange && <Row l="Less old phone" r={`-${money(data.exchange.value)}`} />}
        <Row l={data.emi ? 'Down payment' : data.payment === 'Udhaar' ? 'On udhaar' : `Paid (${data.payment})`} r={money(data.emi ? data.emi.down : due)} />
        {qr && (
          <div className="mt-2 flex flex-col items-center">
            <UpiQr text={qr} size={paper === '80mm' ? 120 : 96} />
            <p>Scan to pay {bill.upiId}</p>
          </div>
        )}
        {(terms.length > 0 || bill.thanks) && <div className="my-1.5 border-t border-dashed border-[#999]" />}
        {terms.map((t) => <p key={t}>* {t}</p>)}
        {bill.thanks && <p className="mt-1 text-center font-semibold">{bill.thanks}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-4 text-sm" data-bill-size="A4">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:justify-between">
        <div className="flex min-w-0 gap-3">
          {bill.showLogo && <BrandMark brand={brand} className="h-12 w-12 shrink-0 rounded-lg" />}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Tax Invoice <span className="rounded bg-accent-soft px-1 text-accent">Demo sample</span></p>
            <p className="mt-1 text-base font-extrabold">
              {brand.name} · {store.name}
            </p>
            <p className="text-xs text-text-muted">{store.address || 'Store address not set'}</p>
            <p className="text-xs text-text-muted">GSTIN {store.gstin || 'not set'}{store.phone ? ` · Ph ${store.phone}` : ''}</p>
          </div>
        </div>
        <dl className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-1 text-xs sm:text-right">
          <dt className="text-text-muted">Invoice no.</dt>
          <dd className="font-semibold">{data.id}</dd>
          <dt className="text-text-muted">Date</dt>
          <dd className="font-semibold">{data.date}</dd>
          <dt className="text-text-muted">Supply</dt>
          <dd className="font-semibold">{data.interstate ? 'Inter-state' : 'Intra-state'}</dd>
        </dl>
      </div>

      <div>
        <p className="text-xs font-semibold text-text-muted">Bill to</p>
        <p className="font-semibold">{data.customer}</p>
        {data.customerGstin && <p className="text-xs text-text-muted">GSTIN {data.customerGstin}</p>}
      </div>

      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[22rem] border-collapse text-sm">
          <thead>
            <tr className="bg-table-head text-xs text-table-head-fg">
              <th scope="col" className="px-3 py-2 text-left font-semibold">Item</th>
              {bill.showHsn && <th scope="col" className="px-3 py-2 text-left font-semibold">HSN</th>}
              <th scope="col" className="px-3 py-2 text-right font-semibold">Qty</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.lines.map((line) => (
              <tr key={line.name} className="border-t border-table-border align-top">
                <td className="px-3 py-2">
                  <p className="font-semibold">{line.name}</p>
                  {bill.showImei && line.imeis.map((imei) => (
                    <p key={imei} className="font-mono text-xs text-text-muted">
                      IMEI {imei}
                    </p>
                  ))}
                </td>
                {bill.showHsn && <td className="px-3 py-2 tabular-nums text-text-muted">{line.hsn}</td>}
                <td className="px-3 py-2 text-right tabular-nums">{line.qty}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatCurrency(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-end sm:justify-between">
        {qr ? (
          <div className="flex items-center gap-3">
            <UpiQr text={qr} />
            <div className="text-xs text-text-muted">
              <p className="font-semibold text-text">Scan to pay by UPI</p>
              <p>{bill.upiId}</p>
              <p>{money(due)}</p>
            </div>
          </div>
        ) : <span />}
      <dl className="w-full max-w-xs space-y-1 tabular-nums sm:ml-auto">
        {data.discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-text-muted">Discount</dt>
            <dd className="text-success">−{money(data.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-text-muted">Taxable value</dt>
          <dd>{money(taxable)}</dd>
        </div>
        {data.interstate ? (
          <div className="flex justify-between">
            <dt className="text-text-muted">IGST {GST_RATE * 100}%</dt>
            <dd>{money(tax)}</dd>
          </div>
        ) : (
          <>
            <div className="flex justify-between">
              <dt className="text-text-muted">CGST {half}%</dt>
              <dd>{money(tax / 2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">SGST {half}%</dt>
              <dd>{money(tax / 2)}</dd>
            </div>
          </>
        )}
        <div className="flex items-baseline justify-between border-t border-border pt-2">
          <dt className="font-bold">Total</dt>
          <dd className="text-xl font-extrabold text-primary">{money(data.total)}</dd>
        </div>
        {data.exchange && (
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Less: old phone {data.exchange.model}</dt>
            <dd className="shrink-0 text-success">−{money(data.exchange.value)}</dd>
          </div>
        )}
        {data.emi ? (
          <>
            <div className="flex justify-between font-semibold">
              <dt>Down payment</dt>
              <dd>{money(data.emi.down)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">EMI via {data.emi.partner}</dt>
              <dd>{money(data.emi.monthly)} × {data.emi.tenure}</dd>
            </div>
            <p className="text-right text-xs text-text-muted">
              Loan {money(data.emi.loan)} · {data.emi.rate === 0 ? 'no-cost EMI' : `${data.emi.rate}% p.a.`}{data.emi.loanId ? ` · Loan ID ${data.emi.loanId}` : ''}
            </p>
          </>
        ) : (
          <div className="flex justify-between font-semibold">
            <dt>{data.payment === 'Udhaar' ? 'On udhaar' : `Paid by ${data.payment}`}</dt>
            <dd>{money(data.total - (data.exchange?.value ?? 0))}</dd>
          </div>
        )}
      </dl>
      </div>

      {(terms.length > 0 || bill.signatory || bill.thanks) && (
        <div className="flex flex-col gap-3 border-t border-border pt-3 text-xs sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {terms.length > 0 && <p className="font-semibold text-text-muted">Terms &amp; conditions</p>}
            <ol className="list-decimal pl-4 text-text-muted">{terms.map((t) => <li key={t}>{t}</li>)}</ol>
            {bill.thanks && <p className="mt-2 font-semibold">{bill.thanks}</p>}
          </div>
          {bill.signatory && (
            <div className="shrink-0 text-center sm:text-right">
              <p className="text-text-muted">For {brand.name}</p>
              <p className="mt-6 border-t border-border pt-1 font-semibold">{bill.signatory}</p>
              <p className="text-text-subtle">Authorised signatory</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
