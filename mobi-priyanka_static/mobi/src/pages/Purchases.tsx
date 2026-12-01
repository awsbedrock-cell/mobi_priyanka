import { AlertTriangle, Ban, Check, CheckCircle2, ClipboardList, Download, Eye, FileText, IndianRupee, Loader2, Mail, PackageCheck, Pencil, Plus, RotateCcw, Send, Trash2, Truck } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../branding/BrandProvider'
import { ProductThumb } from '../components/products/ProductThumb'
import { Badge, type Tone } from '../components/ui/Badge'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput, Select } from '../components/ui/Field'
import { PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { poTotal, useBusiness } from '../context/BusinessContext'
import { stockStatus, useStore } from '../context/StoreContext'
import type { PoEmail, PoEmailAttempt, PurchaseLine, PurchaseOrder, PurchaseStatus, Supplier } from '../data/business'
import { mailerState, sendMail } from '../lib/mailer'
import { buildPoPdf, pdfMoney, toBase64, type PoPdfInput } from '../lib/poPdf'
import { renderPdfInto } from '../lib/pdfPreview'
import { cn, downloadFile, formatCurrency, formatDate, localToday } from '../lib/utils'

const tone: Record<PurchaseStatus, Tone> = { Draft: 'neutral', Ordered: 'info', 'Partially Received': 'warning', Received: 'success', Cancelled: 'error' }
type View = 'All' | 'Open' | PurchaseStatus
const plusDays = (days: number) => {
  const d = new Date(Date.now() + days * 864e5)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const validEmail = (email?: string) => Boolean(email && EMAIL_RE.test(email.trim()))

/** What the purchase order's email shows: Draft (never sent), Sending, Sent or Failed. */
type SendLabel = 'Draft' | 'Sending' | 'Sent' | 'Failed' | 'Not emailed'
const sendLabel = (po: PurchaseOrder): SendLabel => po.email?.status ?? (po.status === 'Draft' ? 'Draft' : 'Not emailed')
const sendTone: Record<SendLabel, Tone> = { Draft: 'neutral', Sending: 'info', Sent: 'success', Failed: 'error', 'Not emailed': 'neutral' }

export default function Purchases() {
  const { purchases, suppliers, createPurchase, setPurchaseStatus, receivePurchase, setPurchaseEmail, saveSupplier } = useBusiness()
  const { products } = useStore()
  const { brand, store } = useBrand()
  const notify = useToast()
  const [view, setView] = useState<View>('Open')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [expected, setExpected] = useState(plusDays(3))
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<PurchaseLine[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  /** Email typed to fix a supplier with no (or a bad) email, keyed by supplier id. */
  const [fixEmail, setFixEmail] = useState('')
  /** Problem that stopped a send before anything went to the provider (no email, no mail setup). */
  const [blocked, setBlocked] = useState<{ poId: string; kind: 'email' | 'config'; text: string; fix?: string } | null>(null)
  const [preview, setPreview] = useState<{ po: PurchaseOrder } | null>(null)
  const sendingRef = useRef<Set<string>>(new Set())


  const productOf = (id: string) => products.find((p) => p.id === id)
  const supplierOf = (id: string) => suppliers.find((s) => s.id === id)
  const isOpen = (po: PurchaseOrder) => po.status === 'Ordered' || po.status === 'Partially Received' || po.status === 'Draft'

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return purchases.filter((po) => (view === 'All' || (view === 'Open' ? isOpen(po) : po.status === view)) && (!term || `${po.id} ${supplierOf(po.supplierId)?.name}`.toLowerCase().includes(term)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchases, view, query, suppliers])

  const pending = purchases.filter((po) => po.status === 'Ordered' || po.status === 'Partially Received')
  const monthSpend = purchases.filter((po) => po.status !== 'Cancelled' && po.date.startsWith(localToday().slice(0, 7))).reduce((sum, po) => sum + poTotal(po), 0)
  const reorder = products.filter((p) => stockStatus(p) !== 'In Stock')

  /** Everything the PDF needs, from the live shop, supplier and product records. */
  const pdfInput = (po: PurchaseOrder): PoPdfInput => {
    const s = supplierOf(po.supplierId)
    return {
      id: po.id, date: po.date, expected: po.expected, status: po.status, note: po.note,
      shop: { brand: brand.name, name: store.name, address: store.address, phone: store.phone, gstin: store.gstin },
      supplier: { name: s?.name ?? 'Supplier', contact: s?.contact, phone: s?.phone, email: s?.email, city: s?.city, gstin: s?.gstin, terms: s?.terms },
      lines: po.lines.map((l) => { const p = productOf(l.productId); return { name: p?.name ?? l.productId, sku: p?.sku, qty: l.qty, cost: l.cost } }),
    }
  }

  const startNew = (prefill?: PurchaseLine[]) => {
    setSupplierId('')
    setExpected(plusDays(3))
    setNote('')
    setLines(prefill ?? [])
    setErrors({})
    setFixEmail('')
    setCreating(true)
  }

  const addLine = (productId: string) => {
    const p = productOf(productId)
    if (!p || lines.some((l) => l.productId === productId)) return
    setLines((ls) => [...ls, { productId, qty: Math.max(p.reorderLevel * 2 - p.stock, 1), received: 0, cost: p.cost }])
  }
  const setLine = (productId: string, changes: Partial<PurchaseLine>) => setLines((ls) => ls.map((l) => (l.productId === productId ? { ...l, ...changes } : l)))

  /** Save a corrected email onto the supplier record (Suppliers module). */
  const saveSupplierEmail = (supplier: Supplier, email: string) => {
    const value = email.trim()
    if (!validEmail(value)) { notify('Enter a complete email address, like orders@supplier.in', 'error'); return false }
    saveSupplier({ ...supplier, email: value })
    notify(`${supplier.name}'s email saved`)
    setFixEmail('')
    return true
  }

  /**
   * Email the PO as a PDF to the supplier's registered email. Status moves Sending → Sent only when
   * Gmail returns a message id; anything else is Failed with the reason. Nothing is marked sent when
   * email is not configured.
   */
  const sendPo = async (po: PurchaseOrder) => {
    if (sendingRef.current.has(po.id)) return
    const supplier = supplierOf(po.supplierId)
    if (!supplier) return
    setBlocked(null)
    if (!validEmail(supplier.email)) {
      setBlocked({ poId: po.id, kind: 'email', text: supplier.email ? `${supplier.name}'s email "${supplier.email}" is not a valid address.` : `${supplier.name} has no email saved in Suppliers.`, fix: 'Add the email below (it is saved to the supplier), then send again.' })
      setFixEmail(supplier.email ?? '')
      return
    }
    const state = await mailerState()
    if (!state.ready) {
      setBlocked({ poId: po.id, kind: 'config', text: `Not sent. ${state.reason}`, fix: state.fix })
      return
    }

    sendingRef.current.add(po.id)
    const to = supplier.email.trim()
    const startedAt = new Date().toISOString()
    const previous = po.email?.attempts ?? []
    const base: PoEmail = { status: 'Sending', to, provider: state.provider, reference: po.id, attempts: [...previous, { at: startedAt, to, status: 'Sending' }] }
    setPurchaseEmail(po.id, base)
    try {
      const input = pdfInput({ ...po, status: 'Ordered' })
      const bytes = await buildPoPdf(input)
      const total = input.lines.reduce((s, l) => s + l.qty * l.cost, 0)
      const itemsText = input.lines.map((l, i) => `${i + 1}. ${l.name} - ${l.qty} x ${pdfMoney(l.cost)} = ${pdfMoney(l.qty * l.cost)}`).join('\n')
      const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
      const result = await sendMail({
        to,
        subject: `Purchase Order ${po.id} from ${brand.name} – ${store.name}`,
        body: [
          `Dear ${supplier.contact || supplier.name},`,
          '',
          `Please find attached our Purchase Order ${po.id}.`,
          '',
          itemsText,
          '',
          `Order total: ${pdfMoney(total)}`,
          `Expected delivery: ${formatDate(po.expected)}`,
          po.note ? `Note: ${po.note}` : '',
          '',
          `Please confirm the order and delivery date by replying to this email, and quote ${po.id} on your invoice.`,
          '',
          `Regards,`,
          `${brand.name} – ${store.name}`,
          store.address,
          store.phone ? `Phone: ${store.phone}` : '',
          store.gstin ? `GSTIN: ${store.gstin}` : '',
        ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n'),
        htmlBody: `<p>Dear ${esc(supplier.contact || supplier.name)},</p><p>Please find attached our <b>Purchase Order ${esc(po.id)}</b>.</p>`
          + `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px"><tr style="background:#f1eefb"><th align="left">Item</th><th align="right">Qty</th><th align="right">Unit cost</th><th align="right">Amount</th></tr>`
          + input.lines.map((l) => `<tr style="border-top:1px solid #e3e3ea"><td>${esc(l.name)}</td><td align="right">${l.qty}</td><td align="right">${esc(pdfMoney(l.cost))}</td><td align="right">${esc(pdfMoney(l.qty * l.cost))}</td></tr>`).join('')
          + `<tr style="border-top:2px solid #5b33bf"><td colspan="3"><b>Order total</b></td><td align="right"><b>${esc(pdfMoney(total))}</b></td></tr></table>`
          + `<p>Expected delivery: <b>${esc(formatDate(po.expected))}</b>${po.note ? `<br>Note: ${esc(po.note)}` : ''}</p>`
          + `<p>Please confirm the order and delivery date by replying to this email, and quote ${esc(po.id)} on your invoice.</p>`
          + `<p>Regards,<br>${esc(brand.name)} – ${esc(store.name)}<br>${esc(store.address)}${store.phone ? `<br>Phone: ${esc(store.phone)}` : ''}${store.gstin ? `<br>GSTIN: ${esc(store.gstin)}` : ''}</p>`,
        attachment: { filename: `${po.id}.pdf`, base64: toBase64(bytes), mimeType: 'application/pdf' },
      })
      const finishedAt = new Date().toISOString()
      if (result.ok) {
        const attempt: PoEmailAttempt = { at: finishedAt, to, status: 'Sent', messageId: result.messageId, threadId: result.threadId }
        setPurchaseEmail(po.id, { ...base, status: 'Sent', sentAt: finishedAt, messageId: result.messageId, threadId: result.threadId, deliveryStatus: `Accepted by ${result.provider}`, error: undefined, outcomeUnknown: undefined, attempts: [...previous, attempt] }, po.status === 'Draft' ? 'Ordered' : undefined)
        notify(`${po.id} emailed to ${to}`)
      } else {
        const attempt: PoEmailAttempt = { at: finishedAt, to, status: 'Failed', error: result.error, outcomeUnknown: result.outcomeUnknown }
        setPurchaseEmail(po.id, { ...base, status: 'Failed', error: result.fix ? `${result.error} ${result.fix}` : result.error, outcomeUnknown: result.outcomeUnknown, attempts: [...previous, attempt] })
        notify(`${po.id} was not sent: ${result.error}`, 'error')
      }
    } catch (error) {
      const message = `Could not prepare the purchase order PDF (${(error as Error)?.message ?? 'error'}). Nothing was sent.`
      setPurchaseEmail(po.id, { ...base, status: 'Failed', error: message, attempts: [...previous, { at: new Date().toISOString(), to, status: 'Failed', error: message }] })
      notify(message, 'error')
    } finally {
      sendingRef.current.delete(po.id)
    }
  }

  const save = (mode: 'Draft' | 'Send') => {
    const next: Record<string, string> = {}
    if (!supplierId) next.supplier = 'Choose a supplier'
    if (lines.length === 0) next.lines = 'Add at least one product'
    if (lines.some((l) => l.qty < 1 || l.cost <= 0)) next.lines = 'Every line needs a quantity and a cost above zero'
    if (!expected) next.expected = 'Pick the expected delivery date'
    const supplier = supplierOf(supplierId)
    if (mode === 'Send' && supplier && !validEmail(supplier.email)) next.email = supplier.email ? `"${supplier.email}" is not a valid email. Correct it to send the order.` : `${supplier.name} has no email saved. Add it to send the order.`
    setErrors(next)
    if (Object.keys(next).length) return
    // Saved as Draft first; it becomes Ordered only once the email is accepted by the provider.
    const po = createPurchase({ supplierId, expected, status: 'Draft', lines, note: note.trim() || undefined })
    setCreating(false)
    if (mode === 'Draft') { notify(`${po.id} saved as draft`); return }
    setOpenId(po.id)
    void sendPo(po)
  }

  const columns: Column<PurchaseOrder>[] = [
    { key: 'id', header: 'Order', mobile: 'title', render: (po) => (
      <div className="flex items-center gap-3">
        <div className="flex -space-x-2">{po.lines.slice(0, 3).map((l) => { const p = productOf(l.productId); return p ? <ProductThumb key={l.productId} category={p.category} image={p.image} className="ring-2 ring-surface" /> : null })}</div>
        <div><p className="font-semibold">{po.id}</p><p className="text-xs text-text-muted">{po.lines.reduce((n, l) => n + l.qty, 0)} units · {po.lines.length} products</p></div>
      </div>
    ) },
    { key: 'supplier', header: 'Supplier', render: (po) => <span className="font-medium">{supplierOf(po.supplierId)?.name}</span> },
    { key: 'date', header: 'Ordered', render: (po) => <span className="text-text-muted">{formatDate(po.date)}</span> },
    { key: 'expected', header: 'Expected', render: (po) => <span className={isOpen(po) && po.expected < localToday() ? 'font-semibold text-error' : 'text-text-muted'}>{formatDate(po.expected)}</span> },
    { key: 'status', header: 'Status', render: (po) => <Badge tone={tone[po.status]}>{po.status}</Badge> },
    { key: 'email', header: 'Email', render: (po) => { const l = sendLabel(po); return <Badge tone={sendTone[l]}>{l === 'Sending' ? 'Sending…' : l}</Badge> } },
    { key: 'total', header: 'Value', align: 'right', mobile: 'aside', render: (po) => <span className="font-semibold tabular-nums">{formatCurrency(poTotal(po))}</span> },
  ]

  const formTotal = lines.reduce((sum, l) => sum + l.qty * l.cost, 0)
  const live = openId ? purchases.find((po) => po.id === openId) ?? null : null
  const liveSupplier = live ? supplierOf(live.supplierId) : undefined
  const formSupplier = supplierOf(supplierId)
  const liveLabel = live ? sendLabel(live) : 'Draft'
  const sending = liveLabel === 'Sending'
  const canSend = live && live.status !== 'Cancelled' && live.status !== 'Received' && !sending

  const onDownload = async (po: PurchaseOrder) => {
    try {
      const bytes = await buildPoPdf(pdfInput(po))
      const outcome = await downloadFile(`${po.id}.pdf`, new Blob([bytes], { type: 'application/pdf' }))
      if (outcome === 'failed') notify('The download could not start in this view.', 'error')
    } catch (error) {
      notify(`Could not build the PDF (${(error as Error).message})`, 'error')
    }
  }

  return (
    <>
      <PageHeader
        title="Purchases"
        subtitle="Orders to distributors, goods received and what you owe."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => startNew()}>New purchase order</Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 lg:grid-cols-4 sm:gap-4">
        <StatCard label="Open orders" value={pending.length} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Awaiting delivery" value={formatCurrency(pending.reduce((s, po) => s + poTotal(po), 0))} icon={<Truck className="h-5 w-5" />} tone="info" />
        <StatCard label="Bought this month" value={formatCurrency(monthSpend)} icon={<IndianRupee className="h-5 w-5" />} tone="success" />
        <StatCard label="Need reorder" value={reorder.length} icon={<PackageCheck className="h-5 w-5" />} tone="warning" />
      </div>

      {reorder.length > 0 && (
        <Card className="mb-4 flex flex-col gap-3 border-warning/30 bg-warning-soft/40 p-4 sm:mb-5 sm:flex-row sm:items-center">
          <div className="flex -space-x-2">{reorder.slice(0, 5).map((p) => <ProductThumb key={p.id} category={p.category} image={p.image} className="ring-2 ring-surface" />)}</div>
          <p className="flex-1 text-sm"><span className="font-semibold">{reorder.length} products are low or out of stock.</span> <span className="text-text-muted">{reorder.slice(0, 3).map((p) => p.name).join(', ')}{reorder.length > 3 ? '…' : ''}</span></p>
          <Button variant="outline" size="sm" onClick={() => startNew(reorder.map((p) => ({ productId: p.id, qty: Math.max(p.reorderLevel * 2 - p.stock, 1), received: 0, cost: p.cost })))}>Reorder all</Button>
        </Card>
      )}

      <Card>
        <Toolbar>
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search order or supplier…" aria-label="Search purchase orders" className="sm:max-w-xs sm:flex-1" />
          <Tabs className="sm:ml-auto" value={view} onChange={setView} items={(['Open', 'Draft', 'Ordered', 'Partially Received', 'Received', 'Cancelled', 'All'] as const).map((value) => ({ value, label: value }))} />
        </Toolbar>
        <DataTable columns={columns} rows={rows} rowKey={(po) => po.id} onRowClick={(po) => { setOpenId(po.id); setBlocked(null) }} empty="No purchase orders here." />
      </Card>

      <Modal
        open={Boolean(live)}
        onClose={() => { setOpenId(null); setBlocked(null) }}
        title={live ? `${live.id} · ${liveSupplier?.name ?? ''}` : ''}
        size="lg"
        footer={live && (
          <div className="flex w-full flex-wrap justify-end gap-2">
            <Button variant="ghost" icon={<Eye className="h-4 w-4" />} onClick={() => setPreview({ po: live })}>Preview PDF</Button>
            <Button variant="ghost" icon={<Download className="h-4 w-4" />} onClick={() => void onDownload(live)}>Download PDF</Button>
            {(live.status === 'Draft' || live.status === 'Ordered') && !sending && <Button variant="ghost" icon={<Ban className="h-4 w-4" />} onClick={() => { setPurchaseStatus(live.id, 'Cancelled'); notify(`${live.id} cancelled`) }}>Cancel order</Button>}
            {(live.status === 'Ordered' || live.status === 'Partially Received') && <Button variant="outline" icon={<PackageCheck className="h-4 w-4" />} onClick={() => { receivePurchase(live.id); notify('Goods received. Stock updated.') }}>Receive all goods</Button>}
            {canSend && (
              <Button icon={liveLabel === 'Sent' || liveLabel === 'Failed' ? <RotateCcw className="h-4 w-4" /> : <Send className="h-4 w-4" />} onClick={() => void sendPo(live)}>
                {liveLabel === 'Sent' ? 'Resend email' : liveLabel === 'Failed' ? 'Try sending again' : live.status === 'Draft' ? 'Send order' : 'Email to supplier'}
              </Button>
            )}
            {sending && <Button disabled icon={<Loader2 className="h-4 w-4 animate-spin" />}>Sending…</Button>}
          </div>
        )}
      >
        {live && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone={tone[live.status]}>{live.status}</Badge>
              <Badge tone={sendTone[liveLabel]}>Email: {liveLabel === 'Sending' ? 'Sending…' : liveLabel}</Badge>
              <Badge dot={false}>Created {formatDate(live.date)}</Badge>
              <Badge dot={false}>Expected {formatDate(live.expected)}</Badge>
            </div>

            {blocked?.poId === live.id && (
              <Card className="space-y-3 border-warning/40 bg-warning-soft/40 p-4 text-sm" role="alert">
                <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" /><span><span className="font-semibold">{blocked.text}</span> {blocked.fix}</span></p>
                {blocked.kind === 'email' && liveSupplier && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input className="field h-10 w-full sm:flex-1" type="email" inputMode="email" placeholder="orders@supplier.in" aria-label={`Email for ${liveSupplier.name}`} value={fixEmail} onChange={(e) => setFixEmail(e.target.value)} />
                    <Button onClick={() => { if (saveSupplierEmail(liveSupplier, fixEmail)) setBlocked(null) }}>Save email</Button>
                    <Link to={`/suppliers/edit/${liveSupplier.id}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-control px-3 text-sm font-semibold text-primary hover:underline"><Pencil className="h-4 w-4" />Edit supplier</Link>
                  </div>
                )}
              </Card>
            )}

            <EmailStatusCard po={live} supplier={liveSupplier} label={liveLabel} />

            <ul className="divide-y divide-border rounded-card border border-border">
              {live.lines.map((l) => {
                const p = productOf(l.productId)
                return (
                  <li key={l.productId} className="flex items-center gap-3 p-3">
                    <div className="h-14 w-14 shrink-0">{p && <ProductThumb category={p.category} image={p.image} brand={p.brand} size="xl" className="!p-1" />}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p?.name}</p>
                      <p className="text-xs text-text-muted">{l.qty} × {formatCurrency(l.cost)} · received {l.received}/{l.qty}</p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"><div className="h-full rounded-full bg-success" style={{ width: `${(l.received / l.qty) * 100}%` }} /></div>
                    </div>
                    <p className="font-semibold tabular-nums">{formatCurrency(l.qty * l.cost)}</p>
                  </li>
                )
              })}
            </ul>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between text-base font-semibold"><dt>Order value</dt><dd className="tabular-nums">{formatCurrency(poTotal(live))}</dd></div>
              <div className="flex justify-between"><dt className="text-text-muted">Paid</dt><dd className="tabular-nums">{formatCurrency(live.paid)}</dd></div>
            </dl>
            {live.note && <p className="rounded-control bg-surface-muted px-3 py-2 text-sm text-text-muted">Note to supplier: {live.note}</p>}
          </div>
        )}
      </Modal>

      <PdfPreviewModal
        po={preview?.po ?? null}
        build={(po) => buildPoPdf(pdfInput(po))}
        onClose={() => setPreview(null)}
        onDownload={(po) => void onDownload(po)}
      />

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New purchase order"
        size="lg"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-sm">Total <span className="font-semibold tabular-nums">{formatCurrency(formTotal)}</span></p>
            <div className="flex gap-2"><Button variant="outline" onClick={() => save('Draft')}>Save draft</Button><Button icon={<Send className="h-4 w-4" />} onClick={() => save('Send')}>Send order</Button></div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Supplier" required>
              <Select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setErrors((x) => ({ ...x, email: '' })); setFixEmail('') }} options={[{ value: '', label: 'Choose a supplier' }, ...suppliers.map((s) => ({ value: s.id, label: `${s.name} · ${s.city}` }))]} />
              {errors.supplier && <p className="mt-1 text-xs text-error">{errors.supplier}</p>}
              {formSupplier && (validEmail(formSupplier.email)
                ? <p className="mt-1 text-xs text-text-muted"><Mail className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />PDF will be emailed to <span className="block font-semibold text-text [overflow-wrap:anywhere] sm:inline">{formSupplier.email}</span></p>
                : <p className="mt-1 flex items-center gap-1 text-xs text-warning"><AlertTriangle className="h-3.5 w-3.5" />No valid email saved for this supplier</p>)}
            </FormField>
            <FormField label="Expected delivery" required>
              <input type="date" className="field" value={expected} min={localToday()} onChange={(e) => setExpected(e.target.value)} />
              {errors.expected && <p className="mt-1 text-xs text-error">{errors.expected}</p>}
            </FormField>
          </div>
          {errors.email && formSupplier && (
            <Card className="space-y-2 border-error/30 bg-error-soft/30 p-3 text-sm" role="alert">
              <p className="font-semibold text-error">{errors.email}</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input className="field h-10 w-full sm:flex-1" type="email" inputMode="email" placeholder="orders@supplier.in" aria-label={`Email for ${formSupplier.name}`} value={fixEmail} onChange={(e) => setFixEmail(e.target.value)} />
                <Button onClick={() => { if (saveSupplierEmail(formSupplier, fixEmail)) setErrors((x) => ({ ...x, email: '' })) }}>Save to supplier</Button>
              </div>
              <p className="text-xs text-text-muted">The email is saved in Suppliers, so future orders use it too. Or <Link to={`/suppliers/edit/${formSupplier.id}`} className="font-semibold text-primary hover:underline">edit all supplier details</Link>.</p>
            </Card>
          )}
          <ProductPicker products={products} added={lines.map((l) => l.productId)} onAdd={addLine} />
          {lines.length > 0 && (
            <ul className="divide-y divide-border rounded-card border border-border">
              {lines.map((l) => {
                const p = productOf(l.productId)
                return (
                  <li key={l.productId} className="flex flex-wrap items-center gap-3 p-3">
                    <ProductThumb category={p?.category ?? 'Accessories'} image={p?.image} />
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">{p?.name}</p>
                    <label className="flex items-center gap-1 text-xs text-text-muted">Qty<input type="number" min={1} className="field h-9 w-20 text-right" value={l.qty} onChange={(e) => setLine(l.productId, { qty: Math.max(0, Number(e.target.value) || 0) })} /></label>
                    <label className="flex items-center gap-1 text-xs text-text-muted">Cost ₹<input type="number" min={0} className="field h-9 w-28 text-right" value={l.cost} onChange={(e) => setLine(l.productId, { cost: Math.max(0, Number(e.target.value) || 0) })} /></label>
                    <IconButton label="Remove" onClick={() => setLines((ls) => ls.filter((x) => x.productId !== l.productId))}><Trash2 className="h-4 w-4" /></IconButton>
                  </li>
                )
              })}
            </ul>
          )}
          {errors.lines && <p className="text-xs text-error">{errors.lines}</p>}
          <FormField label="Note to supplier">
            <input className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional, e.g. deliver before 11 AM" />
          </FormField>
          <p className="flex items-start gap-2 rounded-control bg-surface-muted px-3 py-2 text-xs text-text-muted">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span><b>Send order</b> makes the PO PDF and emails it to the supplier from your connected Gmail. It shows <b>Sent</b> only after Gmail accepts the message. <b>Save draft</b> sends nothing.</span>
          </p>
        </div>
      </Modal>
    </>
  )
}

function EmailStatusCard({ po, supplier, label }: { po: PurchaseOrder; supplier?: Supplier; label: SendLabel }) {
  const e = po.email
  const dt = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')
  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold"><Mail className="h-4 w-4 text-text-subtle" />Email to supplier</p>
        <Badge tone={sendTone[label]}>{label === 'Sending' ? 'Sending…' : label}</Badge>
      </div>
      {!e && (
        <p className="text-sm text-text-muted">
          {label === 'Draft' ? 'Not sent yet. ' : 'This order was not emailed from Mobi. '}
          {supplier?.email ? <>Will go to <span className="font-semibold text-text">{supplier.email}</span> as <span className="font-mono">{po.id}.pdf</span>.</> : 'The supplier has no email saved.'}
        </p>
      )}
      {e && (
        <>
          {e.status === 'Sending' && <p className="mb-3 flex items-center gap-2 text-sm text-info"><Loader2 className="h-4 w-4 animate-spin" />Sending {po.id}.pdf to {e.to} through {e.provider}… If Claude asks for permission, choose Allow.</p>}
          {e.status === 'Sent' && <p className="mb-3 flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" />{e.deliveryStatus ?? 'Accepted'} — the supplier's mail server handles delivery from here.</p>}
          {e.status === 'Failed' && <p className="mb-3 flex items-start gap-2 text-sm text-error"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{e.error}</span></p>}
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-text-muted">Recipient</dt><dd className="break-all font-medium">{e.to}</dd></div>
            <div><dt className="text-xs text-text-muted">PO reference</dt><dd className="font-medium">{e.reference} <span className="text-text-muted">({e.reference}.pdf)</span></dd></div>
            <div><dt className="text-xs text-text-muted">Sent at</dt><dd className="font-medium">{e.status === 'Sent' ? dt(e.sentAt) : '—'}</dd></div>
            <div><dt className="text-xs text-text-muted">Delivery status</dt><dd className="font-medium">{e.status === 'Sent' ? e.deliveryStatus : e.status === 'Sending' ? 'Waiting for Gmail' : e.outcomeUnknown ? 'Not confirmed' : 'Not sent'}</dd></div>
            {e.messageId && <div className="sm:col-span-2"><dt className="text-xs text-text-muted">{e.provider} message ID</dt><dd className="break-all font-mono text-xs">{e.messageId}</dd></div>}
          </dl>
          {e.attempts.length > 0 && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer font-semibold text-text-muted">Send history ({e.attempts.filter((a) => a.status !== 'Sending' || e.status === 'Sending').length})</summary>
              <ul className="mt-2 space-y-1">
                {e.attempts.map((a, i) => (a.status === 'Sending' && i < e.attempts.length - 1 ? null : (
                  <li key={`${a.at}-${i}`} className="flex flex-wrap gap-x-2 text-text-muted"><span className="tabular-nums">{dt(a.at)}</span><span className="font-semibold text-text">{a.status}</span><span>→ {a.to}</span>{a.error && <span>· {a.error}</span>}</li>
                )))}
              </ul>
            </details>
          )}
        </>
      )}
    </Card>
  )
}

function PdfPreviewModal({ po, build, onClose, onDownload }: { po: PurchaseOrder | null; build: (po: PurchaseOrder) => Promise<Uint8Array>; onClose: () => void; onDownload: (po: PurchaseOrder) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  useEffect(() => {
    if (!po) return
    let cancelled = false
    setState('loading')
    const run = async () => {
      // Wait a frame so the modal body has its width.
      await new Promise((r) => requestAnimationFrame(() => r(null)))
      try {
        const bytes = await build(po)
        if (cancelled || !host.current) return
        await renderPdfInto(host.current, bytes)
        if (!cancelled) setState('ready')
      } catch (e) {
        if (!cancelled) { setError((e as Error)?.message ?? 'unknown error'); setState('error') }
      }
    }
    void run()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [po?.id])
  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title={po ? `${po.id}.pdf` : ''}
      size="xl"
      footer={po && <div className="flex w-full justify-end gap-2"><Button variant="outline" onClick={onClose}>Close</Button><Button icon={<Download className="h-4 w-4" />} onClick={() => onDownload(po)}>Download PDF</Button></div>}
    >
      <div className="rounded-card bg-surface-muted p-2 sm:p-4">
        {state === 'loading' && <p className="flex items-center justify-center gap-2 py-16 text-sm text-text-muted"><Loader2 className="h-4 w-4 animate-spin" />Making the PDF…</p>}
        {state === 'error' && <p className="py-10 text-center text-sm text-error">The preview could not be drawn here ({error}). Download the PDF to view it.</p>}
        <div ref={host} className="mx-auto max-w-[760px] space-y-4" data-testid="po-pdf-pages" />
      </div>
    </Modal>
  )
}

/** All products listed by default, with a search box to narrow them; one tap adds a product to the order. */
function ProductPicker({ products, added, onAdd }: { products: ReturnType<typeof useStore>['products']; added: string[]; onAdd: (id: string) => void }) {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const list = products
    .filter((p) => !term || [p.name, p.brand, p.sku, p.category, p.barcode ?? ''].some((f) => f.toLowerCase().includes(term)))
    .sort((a, b) => Number(added.includes(a.id)) - Number(added.includes(b.id)) || a.stock - a.reorderLevel - (b.stock - b.reorderLevel) || a.name.localeCompare(b.name))
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="label !mb-0">Add products</span>
        <span className="text-[12px] text-text-muted">{list.length} of {products.length} products</span>
      </div>
      <div className="overflow-hidden rounded-card border border-border">
        <div className="border-b border-border bg-surface-muted/60 p-2">
          <input type="search" className="field h-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, brand, SKU or category…" aria-label="Search products to add" />
        </div>
        <ul className="scroll-thin max-h-64 divide-y divide-border overflow-y-auto" aria-label="Products to add">
          {list.length === 0 && <li className="p-4 text-center text-sm text-text-muted">No product matches “{q}”.</li>}
          {list.map((p) => {
            const isAdded = added.includes(p.id)
            const low = p.stock <= p.reorderLevel
            return (
              <li key={p.id}>
                <button type="button" disabled={isAdded} onClick={() => onAdd(p.id)} aria-label={isAdded ? `${p.name} already added` : `Add ${p.name} to order`}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-surface-muted disabled:cursor-default disabled:opacity-60">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{p.name}</span>
                    <span className="block truncate text-[11.5px] text-text-muted">{p.brand} · <span className="font-mono">{p.sku}</span> · cost {formatCurrency(p.cost)}</span>
                  </span>
                  <span className={cn('shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums', p.stock === 0 ? 'bg-error-soft text-error' : low ? 'bg-warning-soft text-warning' : 'bg-bg-subtle text-text-muted')}>{p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}</span>
                  <span className={cn('inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold', isAdded ? 'text-success' : 'border border-border-strong text-text-muted')}>{isAdded ? <><Check className="h-3.5 w-3.5" />Added</> : <><Plus className="h-3.5 w-3.5" />Add</>}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="mt-1 text-[11.5px] text-text-muted">Out-of-stock and low-stock products are listed first.</p>
    </div>
  )
}
