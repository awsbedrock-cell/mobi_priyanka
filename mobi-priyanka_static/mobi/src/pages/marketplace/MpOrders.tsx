import { Ban, CheckCircle2, Clock, FileText, IndianRupee, PackageCheck, Plus, ShoppingBag, Truck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader, StatCard } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { cn, formatCurrency, formatNumber } from '../../lib/utils'
import { inRange, isOpen, isRevenue, ranges, type RangeKey } from '../../marketplace/analytics'
import { channelById, coreChannels, type ChannelId } from '../../marketplace/channels'
import { orderStatuses, type MpOrder, type OrderStatus } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { ChannelMark, DemoTag, dt, MpThumb, orderTone, paymentTone, useExport } from '../../marketplace/ui'

const PAGE = 15
const nextStep: Partial<Record<OrderStatus, OrderStatus>> = { New: 'Processing', Pending: 'Processing', Processing: 'Packed', Packed: 'Shipped', Shipped: 'Delivered' }

export default function MpOrders() {
  const { orders, simulateOrder } = useMarketplace()
  // /marketplace/orders/amazon filters by marketplace; /marketplace/orders/status-shipped by status (links from the Hub dashboard).
  const { filter } = useParams<{ filter?: string }>()
  const initial = useMemo(() => {
    const f = (filter ?? '').toLowerCase()
    const status = f.startsWith('status-') ? orderStatuses.find((s) => s.toLowerCase() === f.slice(7)) : undefined
    const channel = coreChannels.find((c) => c.id === f)?.id
    return { status, channel }
  }, [filter])
  const notify = useToast()
  const exp = useExport()
  const [q, setQ] = useState('')
  const [ch, setCh] = useState<'All' | ChannelId>(initial.channel ?? 'All')
  const [st, setSt] = useState<'All' | OrderStatus>(initial.status ?? 'All')
  useEffect(() => { setCh(initial.channel ?? 'All'); setSt(initial.status ?? 'All'); if (initial.status || initial.channel) setRange('all' as RangeKey) }, [initial])
  const [range, setRange] = useState<RangeKey>('30d')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(() => orders.filter((o) => (ch === 'All' || o.channel === ch) && (st === 'All' || o.status === st) && inRange(o.date, range) && (!q || `${o.id} ${o.customer} ${o.product} ${o.sku} ${o.city}`.toLowerCase().includes(q.toLowerCase()))), [orders, ch, st, range, q])
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const ranged = orders.filter((o) => inRange(o.date, range))
  const order = orders.find((o) => o.id === openId)

  return (
    <div className="space-y-4">
      <PageHeader title="Marketplace Order Tracking" subtitle="Track every Amazon, Flipkart, Meesho and Blinkit order from new to delivered — pack, ship and follow up from one table." actions={<>
        <DemoTag />
        <Button variant="outline" onClick={() => exp.open('Marketplace orders', rows.map((o) => ({ 'Order ID': o.id, Marketplace: channelById(o.channel).name, Customer: o.customer, Product: o.product, SKU: o.sku, Qty: o.qty, Amount: o.amount, Date: dt(o.date), Payment: o.payment, Status: o.status, City: o.city })))}>Export</Button>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => { simulateOrder(); notify('Sample order received (demo)') }}>Simulate new order</Button>
      </>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Orders" value={formatNumber(ranged.length)} icon={<ShoppingBag />} hint={ranges.find((r) => r.value === range)?.label} />
        <StatCard label="To ship" value={formatNumber(ranged.filter(isOpen).length)} icon={<Clock />} tone="warning" hint="New, pending, processing, packed" />
        <StatCard label="Order value" value={formatCurrency(ranged.filter(isRevenue).reduce((s, o) => s + o.amount, 0))} icon={<IndianRupee />} tone="success" hint="Excludes cancelled and returned" />
        <StatCard label="Cancelled / returned" value={formatNumber(ranged.filter((o) => !isRevenue(o)).length)} icon={<Ban />} tone="error" />
      </div>

      <Card className="overflow-hidden">
        <div className="space-y-2 border-b border-border p-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <SearchInput className="lg:max-w-xs" placeholder="Search order ID, customer, product or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {(['All', ...coreChannels.map((c) => c.id)] as Array<'All' | ChannelId>).map((c) => (
                <button key={c} type="button" aria-pressed={ch === c} onClick={() => { setCh(c); setPage(1) }} className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium', ch === c ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-muted')}>
                  {c !== 'All' && <ChannelMark id={c} size="xs" />}{c === 'All' ? 'All marketplaces' : channelById(c).name}
                </button>
              ))}
            </div>
            <div className="flex gap-2 lg:ml-auto">
              <select aria-label="Status" className="field w-auto pr-8" value={st} onChange={(e) => { setSt(e.target.value as OrderStatus | 'All'); setPage(1) }}><option value="All">All statuses</option>{orderStatuses.map((s) => <option key={s}>{s}</option>)}</select>
              <select aria-label="Date range" className="field w-auto pr-8" value={range} onChange={(e) => { setRange(e.target.value as RangeKey); setPage(1) }}>{ranges.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Order</th><th className="px-3 py-2.5">Customer</th><th className="px-3 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Qty</th><th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Payment</th><th className="px-3 py-2.5">Fulfilment</th><th className="px-3 py-2.5">Shipping</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((o) => (
                <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer hover:bg-surface-muted/60">
                  <td className="px-4 py-2.5"><span className="flex items-center gap-2"><ChannelMark id={o.channel} size="xs" /><span className="font-mono text-[12px] font-medium text-primary">{o.id}</span></span></td>
                  <td className="px-3 py-2.5"><span className="block font-medium">{o.customer}</span><span className="block text-[11.5px] text-text-muted">{o.city}</span></td>
                  <td className="px-3 py-2.5"><span className="block max-w-[220px] truncate">{o.product}</span><span className="block font-mono text-[11.5px] text-text-muted">{o.sku}</span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{o.qty}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(o.amount)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-text-muted">{dt(o.date)}</td>
                  <td className="px-3 py-2.5"><Badge tone={paymentTone[o.payment]} dot={false}>{o.payment}</Badge></td>
                  <td className="px-3 py-2.5"><Badge tone={orderTone[o.status]}>{o.status}</Badge></td>
                  <td className="px-3 py-2.5 text-[12px] text-text-muted"><span className="block">{o.courier}</span><span className="block font-mono">{['Shipped', 'Delivered', 'Returned'].includes(o.status) ? o.awb : '—'}</span></td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-text-muted">No orders match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="orders" /></div>
      </Card>
      {order && <OrderModal order={order} onClose={() => setOpenId(null)} />}
      {exp.modal}
    </div>
  )
}

function OrderModal({ order: o, onClose }: { order: MpOrder; onClose: () => void }) {
  const { products, setOrderStatus } = useMarketplace()
  const notify = useToast()
  const [tab, setTab] = useState<'details' | 'invoice'>('details')
  const p = products.find((x) => x.id === o.productId)
  const next = nextStep[o.status]
  const c = channelById(o.channel)
  const taxable = Math.round((o.amount / 1.18) * 100) / 100
  const gst = Math.round((o.amount - taxable) * 100) / 100
  const igst = o.city !== 'New Delhi'
  return (
    <Modal open onClose={onClose} title={`Order ${o.id}`} size="xl" footer={<>
      <span className="mr-auto"><DemoTag>Demo order</DemoTag></span>
      {!['Cancelled', 'Delivered', 'Returned', 'Shipped'].includes(o.status) && <Button variant="outline" icon={<Ban className="h-4 w-4" />} onClick={() => { setOrderStatus(o.id, 'Cancelled'); notify('Order cancelled (demo)') }}>Cancel order</Button>}
      {next && <Button icon={next === 'Packed' ? <PackageCheck className="h-4 w-4" /> : next === 'Shipped' ? <Truck className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />} onClick={() => { setOrderStatus(o.id, next); notify(`Order marked ${next} (demo)`) }}>Mark {next}</Button>}
    </>}>
      <Tabs items={[{ value: 'details', label: 'Order details' }, { value: 'invoice', label: 'Invoice preview', icon: <FileText className="h-3.5 w-3.5" /> }]} value={tab} onChange={setTab} className="mb-3" />
      {tab === 'details' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2"><ChannelMark id={o.channel} /><span className="font-semibold">{c.name}</span><Badge tone={orderTone[o.status]}>{o.status}</Badge><Badge tone={paymentTone[o.payment]} dot={false}>{o.payment}</Badge><span className="text-[12.5px] text-text-muted">{dt(o.date)}</span></div>
            <div className="flex items-center gap-3 rounded-xl border border-border p-3">
              {p && <MpThumb product={p} size="lg" />}
              <div className="min-w-0 flex-1"><p className="font-medium">{o.product}</p><p className="font-mono text-[12px] text-text-muted">{o.sku}</p></div>
              <div className="text-right"><p className="text-[12px] text-text-muted">{o.qty} × {formatCurrency(o.amount / o.qty)}</p><p className="font-semibold tabular-nums">{formatCurrency(o.amount)}</p></div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-3 text-[13px]"><p className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-text-subtle">Customer</p><p className="font-medium">{o.customer}</p><p className="text-text-muted">Phone masked by {c.name}</p></div>
              <div className="rounded-xl border border-border p-3 text-[13px]"><p className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-text-subtle">Shipping</p><p>{o.address}</p><p className="mt-1 text-text-muted">{o.courier} · <span className="font-mono">{['Shipped', 'Delivered', 'Returned'].includes(o.status) ? o.awb : 'AWB on dispatch'}</span></p></div>
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold">Order timeline</p>
            <ol className="relative space-y-3 border-l border-border pl-4">
              {o.history.map((h, i) => (
                <li key={i} className="relative">
                  <span className={cn('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-surface', i === o.history.length - 1 ? 'bg-primary' : 'bg-success')} />
                  <p className="text-[13px] font-medium">{h.status}</p><p className="text-[11.5px] text-text-muted">{dt(h.at)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[560px] rounded-xl border border-border p-5 text-[12.5px]">
            <div className="flex justify-between gap-4 border-b border-dashed border-border pb-3">
              <div><p className="text-[15px] font-semibold">Tax Invoice <span className="ml-1 rounded bg-warning-soft px-1.5 text-[10.5px] font-bold text-warning">SAMPLE</span></p><p className="text-text-muted">Sold by Mobi Mobiles · GSTIN 07ABCDE1234F1Z5</p><p className="text-text-muted">Lajpat Nagar, New Delhi 110024</p></div>
              <div className="text-right"><p>Invoice no. <b>MOBI/MP/{o.id.slice(-5)}</b></p><p>Order {o.id}</p><p>{dt(o.date)}</p><p>Channel: {c.name}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4 border-b border-dashed border-border py-3"><div><p className="font-semibold">Bill / Ship to</p><p>{o.customer}</p><p className="text-text-muted">{o.address}</p></div><div className="text-right"><p className="font-semibold">Place of supply</p><p>{o.city}</p></div></div>
            <table className="mt-3 w-full"><thead className="text-left text-[11px] uppercase text-text-muted"><tr><th className="py-1">Item</th><th className="py-1">HSN</th><th className="py-1 text-right">Qty</th><th className="py-1 text-right">Taxable</th><th className="py-1 text-right">{igst ? 'IGST 18%' : 'CGST+SGST 18%'}</th><th className="py-1 text-right">Total</th></tr></thead>
              <tbody><tr className="border-t border-border"><td className="py-2">{o.product}<span className="block font-mono text-[11px] text-text-muted">{o.sku}</span></td><td className="py-2">{p?.category === 'Smartphones' ? '8517' : p?.category === 'Chargers' ? '8504' : '8518'}</td><td className="py-2 text-right">{o.qty}</td><td className="py-2 text-right tabular-nums">{formatCurrency(taxable)}</td><td className="py-2 text-right tabular-nums">{formatCurrency(gst)}</td><td className="py-2 text-right font-semibold tabular-nums">{formatCurrency(o.amount)}</td></tr></tbody>
            </table>
            <p className="mt-4 border-t border-border pt-3 text-right text-[14px] font-semibold">Grand total {formatCurrency(o.amount)}</p>
            <p className="mt-3 text-[11px] text-text-subtle">Sample invoice for the demo — not a valid tax document. Live invoices follow each marketplace's invoicing rules.</p>
          </div>
        </div>
      )}
    </Modal>
  )
}
