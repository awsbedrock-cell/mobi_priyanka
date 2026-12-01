import { Download, IndianRupee, Minus, Pencil, Plus, ReceiptText, RotateCcw, ShoppingBag, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ProductThumb } from '../components/products/ProductThumb'
import { WhatsAppButton } from '../components/share/WhatsAppButton'
import { Badge, type Tone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput, Select } from '../components/ui/Field'
import { Avatar, PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { saleTotal, useBusiness } from '../context/BusinessContext'
import { useStore } from '../context/StoreContext'
import type { PaymentMode, SaleLine, SaleRecord, SaleStatus } from '../data/business'
import { downloadCsv, formatCurrency, formatDate } from '../lib/utils'

const statusTone: Record<SaleStatus, Tone> = { Paid: 'success', Udhaar: 'warning', Returned: 'error' }
const payTone: Record<PaymentMode, Tone> = { Cash: 'neutral', UPI: 'primary', Card: 'info', EMI: 'warning', Udhaar: 'error' }
const ranges = ['Today', 'Last 7 days', 'Last 30 days', 'All time'] as const
type Range = (typeof ranges)[number]

/** The prototype's "today" follows the sample data, so filters stay meaningful whenever it is opened. */
const payModes: PaymentMode[] = ['Cash', 'UPI', 'Card', 'EMI', 'Udhaar']
type Draft = { customer: string; phone: string; payment: PaymentMode; discount: string; lines: SaleLine[] }

const anchor = (sales: SaleRecord[]) => sales.reduce((max, s) => (s.date > max ? s.date : max), '2026-11-18T00:00:00').slice(0, 10)

export default function Sales() {
  const { sales, staff, returnSale, updateSale } = useBusiness()
  const { products } = useStore()
  const notify = useToast()
  const [payment, setPayment] = useState<'All' | PaymentMode>('All')
  const [range, setRange] = useState<Range>('Last 7 days')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<SaleRecord | null>(null)
  const [confirmReturn, setConfirmReturn] = useState(false)
  const [editing, setEditing] = useState<SaleRecord | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)

  const startEdit = (sale: SaleRecord) => {
    setOpen(null)
    setEditing(sale)
    setDraft({ customer: sale.customer, phone: sale.phone, payment: sale.payment, discount: String(sale.discount || ''), lines: sale.lines.map((line) => ({ ...line })) })
  }
  const stopEdit = () => { setEditing(null); setDraft(null) }
  const setLine = (productId: string, patch: Partial<SaleLine>) =>
    setDraft((d) => (d ? { ...d, lines: d.lines.map((line) => (line.productId === productId ? { ...line, ...patch } : line)) } : d))
  const draftTotal = draft ? draft.lines.reduce((sum, line) => sum + line.qty * line.price, 0) - (Number(draft.discount) || 0) : 0
  const saveEdit = () => {
    if (!editing || !draft) return
    const kept = draft.lines.filter((line) => line.qty > 0)
    if (!kept.length) return notify('Keep at least one item. To cancel the whole bill, use Return bill.', 'error')
    if (kept.some((line) => !(line.price >= 0))) return notify('Enter a valid price for every item', 'error')
    const discount = Math.max(0, Math.round(Number(draft.discount) || 0))
    if (discount > kept.reduce((sum, line) => sum + line.qty * line.price, 0)) return notify('Discount is more than the bill', 'error')
    updateSale(editing.id, { customer: draft.customer.trim() || 'Walk-in customer', phone: draft.phone.trim(), payment: draft.payment, discount, lines: kept })
    notify(`${editing.id} updated`)
    stopEdit()
  }

  const productOf = (id: string) => products.find((p) => p.id === id)
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? '—'
  const itemsText = (sale: SaleRecord) => sale.lines.map((l) => `${productOf(l.productId)?.name ?? 'Item'}${l.qty > 1 ? ` ×${l.qty}` : ''}`).join(', ')

  const rows = useMemo(() => {
    const end = new Date(anchor(sales) + 'T23:59:59').getTime()
    const days = { Today: 1, 'Last 7 days': 7, 'Last 30 days': 30, 'All time': 99999 }[range]
    const term = query.trim().toLowerCase()
    return sales.filter((s) => {
      const age = (end - new Date(s.date).getTime()) / 864e5
      return age < days && (payment === 'All' || s.payment === payment) && (!term || `${s.id} ${s.customer} ${s.phone} ${itemsText(s)}`.toLowerCase().includes(term))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales, range, payment, query, products])

  const valid = rows.filter((s) => s.status !== 'Returned')
  const revenue = valid.reduce((sum, s) => sum + saleTotal(s), 0)
  const profit = valid.reduce((sum, s) => sum + s.lines.reduce((p, l) => p + (l.price - (productOf(l.productId)?.cost ?? l.price)) * l.qty, 0) - s.discount, 0)
  const units = valid.reduce((sum, s) => sum + s.lines.reduce((n, l) => n + l.qty, 0), 0)

  const columns: Column<SaleRecord>[] = [
    { key: 'id', header: 'Bill', mobile: 'title', render: (s) => (
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex -space-x-2">
          {s.lines.slice(0, 2).map((l) => { const p = productOf(l.productId); return p ? <ProductThumb key={l.productId} category={p.category} image={p.image} className="ring-2 ring-surface" /> : null })}
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{s.id}</p>
          <p className="max-w-[220px] truncate text-xs text-text-muted">{itemsText(s)}</p>
        </div>
      </div>
    ) },
    { key: 'customer', header: 'Customer', render: (s) => <div><p className="font-medium">{s.customer}</p><p className="text-xs text-text-muted">{s.phone || 'No phone'}</p></div> },
    { key: 'date', header: 'Date', render: (s) => <span className="whitespace-nowrap text-text-muted">{formatDate(s.date, true)}</span> },
    { key: 'payment', header: 'Payment', render: (s) => <Badge tone={payTone[s.payment]} dot={false}>{s.payment}</Badge> },
    { key: 'status', header: 'Status', render: (s) => <Badge tone={statusTone[s.status]}>{s.status}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', mobile: 'aside', render: (s) => <span className={s.status === 'Returned' ? 'font-semibold tabular-nums text-text-subtle line-through' : 'font-semibold tabular-nums'}>{formatCurrency(saleTotal(s))}</span> },
    { key: 'edit', header: '', align: 'right', mobile: 'field', render: (s) => (
      s.status === 'Returned' ? <span className="text-xs text-text-subtle">—</span> : (
        <button type="button" onClick={(event) => { event.stopPropagation(); startEdit(s) }} aria-label={`Edit bill ${s.id}`} title={`Edit ${s.id}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] font-semibold text-text-muted transition hover:border-primary hover:text-primary">
          <Pencil className="h-3.5 w-3.5" /><span className="md:hidden xl:inline">Edit</span>
        </button>
      )
    ) },
  ]

  const exportCsv = () => {
    downloadCsv('mobi-sales.csv', rows.map((s) => ({ Bill: s.id, Date: s.date, Customer: s.customer, Phone: s.phone, Items: itemsText(s), Payment: s.payment, Status: s.status, Amount: saleTotal(s), Staff: staffName(s.staffId) })))
    notify('Sales exported as CSV')
  }

  return (
    <>
      <PageHeader
        title="Sales History"
        subtitle="Every bill from the counter, with returns, payment modes and who billed it."
        actions={<Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>Export CSV</Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 lg:grid-cols-4 sm:gap-4">
        <StatCard label="Revenue" value={formatCurrency(revenue)} icon={<IndianRupee className="h-5 w-5" />} />
        <StatCard label="Bills" value={valid.length} icon={<ReceiptText className="h-5 w-5" />} tone="info" />
        <StatCard label="Units sold" value={units} icon={<ShoppingBag className="h-5 w-5" />} tone="warning" />
        <StatCard label="Gross profit" value={formatCurrency(profit)} icon={<TrendingUp className="h-5 w-5" />} tone="success" />
      </div>
      <Card>
        <Toolbar className="sm:flex-wrap">
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bill, customer, phone or product…" aria-label="Search sales" className="sm:max-w-sm sm:flex-1" />
          <Select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value as Range)} options={[...ranges]} className="sm:w-44" />
          <Tabs className="sm:ml-auto" value={payment} onChange={setPayment} items={(['All', 'Cash', 'UPI', 'Card', 'EMI', 'Udhaar'] as const).map((value) => ({ value, label: value }))} />
        </Toolbar>
        <DataTable columns={columns} rows={rows} rowKey={(s) => s.id} onRowClick={(s) => { setOpen(s); setConfirmReturn(false) }} empty="No bills match these filters." />
      </Card>

      <Modal
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open ? `Bill ${open.id}` : ''}
        size="md"
        footer={open && (
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            {open.status !== 'Returned' && <Button variant="outline" icon={<Pencil className="h-4 w-4" />} onClick={() => startEdit(open)}>Edit bill</Button>}
            {open.phone && <WhatsAppButton phone={open.phone} text={`Thank you for shopping with us. Bill ${open.id}: ${formatCurrency(saleTotal(open))}.`} />}
            {open.status !== 'Returned' && (confirmReturn ? (
              <Button variant="danger" icon={<RotateCcw className="h-4 w-4" />} onClick={() => { returnSale(open.id); notify(`${open.id} returned, items back in stock`); setOpen(null) }}>Confirm return</Button>
            ) : (
              <Button variant="outline" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setConfirmReturn(true)}>Return bill</Button>
            ))}
          </div>
        )}
      >
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={open.customer} />
                <div><p className="font-semibold">{open.customer}</p><p className="text-xs text-text-muted">{open.phone || 'Walk-in'} · {formatDate(open.date, true)}</p></div>
              </div>
              <div className="flex gap-2"><Badge tone={payTone[open.payment]} dot={false}>{open.payment}</Badge><Badge tone={statusTone[open.status]}>{open.status}</Badge></div>
            </div>
            <ul className="divide-y divide-border rounded-card border border-border">
              {open.lines.map((l) => {
                const p = productOf(l.productId)
                return (
                  <li key={l.productId} className="flex items-center gap-3 p-3">
                    <div className="h-14 w-14 shrink-0">{p && <ProductThumb category={p.category} image={p.image} brand={p.brand} size="xl" className="!p-1" />}</div>
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{p?.name ?? 'Item'}</p><p className="text-xs text-text-muted">{l.qty} × {formatCurrency(l.price)}</p></div>
                    <p className="font-semibold tabular-nums">{formatCurrency(l.qty * l.price)}</p>
                  </li>
                )
              })}
            </ul>
            <dl className="space-y-1 text-sm">
              {open.discount > 0 && <div className="flex justify-between"><dt className="text-text-muted">Discount</dt><dd className="tabular-nums">−{formatCurrency(open.discount)}</dd></div>}
              <div className="flex justify-between text-base font-semibold"><dt>Total (incl. GST)</dt><dd className="tabular-nums">{formatCurrency(saleTotal(open))}</dd></div>
              <div className="flex justify-between"><dt className="text-text-muted">Billed by</dt><dd>{staffName(open.staffId)}</dd></div>
            </dl>
            {confirmReturn && <p className="rounded-control bg-error-soft px-3 py-2 text-sm text-error">Returning puts every item back in stock and marks the bill as refunded.</p>}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(editing && draft)}
        onClose={stopEdit}
        title={editing ? `Edit bill ${editing.id}` : ''}
        size="md"
        footer={<><Button variant="outline" onClick={stopEdit}>Cancel</Button><Button onClick={saveEdit}>Save changes</Button></>}
      >
        {editing && draft && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Customer">
                <input className="field" value={draft.customer} onChange={(e) => setDraft({ ...draft, customer: e.target.value })} />
              </FormField>
              <FormField label="Phone">
                <input className="field" type="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="Optional" />
              </FormField>
            </div>
            <FormField label="Payment">
              <Tabs value={draft.payment} onChange={(payment) => setDraft({ ...draft, payment })} items={payModes.map((value) => ({ value, label: value }))} className="flex-wrap" />
            </FormField>
            <ul className="divide-y divide-border rounded-card border border-border">
              {draft.lines.map((line) => {
                const p = productOf(line.productId)
                return (
                  <li key={line.productId} className={line.qty === 0 ? 'flex flex-wrap items-center gap-3 p-3 opacity-50' : 'flex flex-wrap items-center gap-3 p-3'}>
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate text-sm font-semibold">{p?.name ?? 'Item'}</p>
                      <p className="text-xs text-text-muted">{line.qty === 0 ? 'Removed from bill' : `Line total ${formatCurrency(line.qty * line.price)}`}</p>
                    </div>
                    <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${p?.name ?? 'item'}`}>
                      <button type="button" aria-label="One less" onClick={() => setLine(line.productId, { qty: Math.max(0, line.qty - 1) })} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-surface-muted"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">{line.qty}</span>
                      <button type="button" aria-label="One more" onClick={() => setLine(line.productId, { qty: line.qty + 1 })} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-surface-muted"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <label className="flex items-center gap-1 text-xs text-text-muted">₹
                      <input type="number" min={0} aria-label={`Price of ${p?.name ?? 'item'}`} className="field h-8 w-24 text-right" value={line.price} onChange={(e) => setLine(line.productId, { price: Math.max(0, Number(e.target.value)) })} />
                    </label>
                  </li>
                )
              })}
            </ul>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <FormField label="Discount (₹)">
                <input className="field w-32" type="number" min={0} value={draft.discount} onChange={(e) => setDraft({ ...draft, discount: e.target.value })} placeholder="0" />
              </FormField>
              <p className="text-right"><span className="block text-xs text-text-muted">New total (incl. GST)</span><span className="text-xl font-bold tabular-nums">{formatCurrency(Math.max(0, draftTotal))}</span></p>
            </div>
            <p className="text-xs text-text-muted">Changing a quantity updates stock by the difference. Set it to 0 to drop an item.</p>
          </div>
        )}
      </Modal>
    </>
  )
}
