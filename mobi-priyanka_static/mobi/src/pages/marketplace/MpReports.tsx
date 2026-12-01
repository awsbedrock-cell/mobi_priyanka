import { useMemo, useState } from 'react'
import { LineChart } from '../../components/charts/Charts'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/Misc'
import { Tabs } from '../../components/ui/Tabs'
import { formatCompact, formatCurrency, formatNumber } from '../../lib/utils'
import { inRange, isRevenue, monthKey, months, productPerformance, ranges, type RangeKey } from '../../marketplace/analytics'
import { channelById, coreChannels } from '../../marketplace/channels'
import { mpCategories } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { BarRows, ChannelMark, chartColor, DemoTag, dshort, MpThumb, Ring, StackedColumns, useExport } from '../../marketplace/ui'

type R = 'sales' | 'orders' | 'products' | 'trend' | 'inventory' | 'returns' | 'profit' | 'movement'
const reports: Array<{ value: R; label: string }> = [
  { value: 'sales', label: 'Sales by Marketplace' }, { value: 'orders', label: 'Orders by Marketplace' }, { value: 'products', label: 'Product Performance' }, { value: 'trend', label: 'Revenue Trends' },
  { value: 'inventory', label: 'Inventory' }, { value: 'returns', label: 'Returns & Cancellations' }, { value: 'profit', label: 'Profitability' }, { value: 'movement', label: 'Stock Movement' },
]
const th = 'px-3 py-2 text-left text-[11.5px] font-semibold uppercase tracking-wide text-text-muted'
const td = 'px-3 py-2'

export default function MpReports() {
  const { orders, products, moves } = useMarketplace()
  const exp = useExport()
  const [r, setR] = useState<R>('sales')
  const [range, setRange] = useState<RangeKey>('180d')
  const os = useMemo(() => orders.filter((o) => inRange(o.date, range)), [orders, range])
  const rev = os.filter(isRevenue)
  const perCh = coreChannels.map((c) => {
    const mine = os.filter((o) => o.channel === c.id)
    const good = mine.filter(isRevenue)
    const revenue = good.reduce((s, o) => s + o.amount, 0)
    const cost = good.reduce((s, o) => s + (products.find((p) => p.id === o.productId)?.cost ?? 0) * o.qty, 0)
    const fees = Math.round((revenue * c.feePct) / 100)
    return { c, orders: mine.length, units: good.reduce((s, o) => s + o.qty, 0), revenue, aov: good.length ? revenue / good.length : 0, cancelled: mine.filter((o) => o.status === 'Cancelled').length, returned: mine.filter((o) => o.status === 'Returned').length, cost, fees, profit: revenue - cost - fees }
  })
  const perf = productPerformance(os, products)
  const label = ranges.find((x) => x.value === range)?.label

  const exportRows = (): Array<Record<string, string | number>> => {
    if (r === 'products') return perf.map((x) => ({ Product: x.product?.name ?? x.id, Units: x.units, Revenue: x.revenue, 'Gross profit': Math.round(x.profit) }))
    if (r === 'inventory') return products.map((p) => ({ Product: p.name, Category: p.category, Stock: p.stock, Reserved: p.reserved, 'Value at cost': p.stock * p.cost, 'Reorder level': p.reorder }))
    if (r === 'movement') return moves.map((m) => ({ Date: dshort(m.at), Product: products.find((p) => p.id === m.productId)?.name ?? '', Change: m.change, Reason: m.reason, By: m.by }))
    if (r === 'trend') return months().map((m) => ({ Month: m.label, Revenue: rev.filter((o) => monthKey(o.date) === m.key).reduce((s, o) => s + o.amount, 0) }))
    return perCh.map((x) => ({ Marketplace: x.c.name, Orders: x.orders, Units: x.units, Revenue: x.revenue, 'Avg order value': Math.round(x.aov), Cancelled: x.cancelled, Returned: x.returned, 'Cost of goods': x.cost, 'Fees (sample)': x.fees, 'Gross profit': x.profit }))
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Marketplace Performance" subtitle="How each marketplace is doing: sales, orders, products, stock and profitability. Read-only reports with export." actions={<>
        <DemoTag>Sample data</DemoTag>
        <select aria-label="Date range" className="field w-auto pr-8" value={range} onChange={(e) => setRange(e.target.value as RangeKey)}>{ranges.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
        <Button variant="outline" onClick={() => exp.open(`${reports.find((x) => x.value === r)!.label} (${label})`, exportRows())}>Export report</Button>
      </>} />
      <Tabs items={reports} value={r} onChange={setR} />

      {r === 'sales' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Revenue by marketplace" subtitle={label} /><div className="mt-4"><BarRows rows={perCh.map((x) => ({ label: <Ch id={x.c.id} />, value: x.revenue, color: chartColor(x.c.id) }))} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Share of revenue" subtitle={label} /><div className="mt-4"><Ring parts={perCh.map((x) => ({ label: x.c.name, value: x.revenue, color: chartColor(x.c.id) }))} center={`₹${formatCompact(rev.reduce((s, o) => s + o.amount, 0))}`} sub="revenue" /></div></Card>
          <Table className="lg:col-span-2" head={['Marketplace', 'Orders', 'Units', 'Revenue', 'Avg order value']} rows={perCh.map((x) => [<Ch id={x.c.id} key="c" />, formatNumber(x.orders), formatNumber(x.units), formatCurrency(x.revenue), formatCurrency(Math.round(x.aov))])} />
        </div>
      )}
      {r === 'orders' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Orders by marketplace" subtitle={label} /><div className="mt-4"><Ring parts={perCh.map((x) => ({ label: x.c.name, value: x.orders, color: chartColor(x.c.id) }))} center={formatNumber(os.length)} sub="orders" /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Orders per month" subtitle="Stacked by marketplace" /><div className="mt-4"><StackedColumns data={months().map((m) => ({ label: m.label, values: Object.fromEntries(coreChannels.map((c) => [c.id, os.filter((o) => o.channel === c.id && monthKey(o.date) === m.key).length])) }))} series={coreChannels.map((c) => ({ key: c.id, label: c.name, color: chartColor(c.id) }))} format={(n) => String(n)} /></div></Card>
          <Table className="lg:col-span-2" head={['Marketplace', 'Orders', 'Delivered', 'Open', 'Cancelled', 'Returned']} rows={perCh.map((x) => { const mine = os.filter((o) => o.channel === x.c.id); return [<Ch id={x.c.id} key="c" />, x.orders, mine.filter((o) => o.status === 'Delivered').length, mine.filter((o) => ['New', 'Pending', 'Processing', 'Packed', 'Shipped'].includes(o.status)).length, x.cancelled, x.returned].map(String) as Array<string | JSX.Element> })} />
        </div>
      )}
      {r === 'products' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Top products by revenue" subtitle={label} /><div className="mt-4"><BarRows rows={perf.slice(0, 8).map((x) => ({ label: x.product?.name ?? x.id, value: x.revenue, hint: `· ${x.units} units` }))} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Top products by units" subtitle={label} /><div className="mt-4"><BarRows rows={[...perf].sort((a, b) => b.units - a.units).slice(0, 8).map((x) => ({ label: x.product?.name ?? x.id, value: x.units }))} format={(n) => `${n}`} /></div></Card>
          <Table className="lg:col-span-2" head={['Product', 'Units', 'Revenue', 'Gross profit', 'Margin']} rows={perf.map((x) => [<span key="p" className="flex min-w-0 items-center gap-2">{x.product && <MpThumb product={x.product} size="sm" />}<span className="max-w-[260px] truncate">{x.product?.name}</span></span>, formatNumber(x.units), formatCurrency(x.revenue), formatCurrency(Math.round(x.profit)), `${((x.profit / Math.max(1, x.revenue)) * 100).toFixed(1)}%`])} />
        </div>
      )}
      {r === 'trend' && (
        <div className="grid grid-cols-1 gap-4">
          <Card className="min-w-0 p-5"><CardHeader title="Monthly revenue" subtitle="Last 6 months, stacked by marketplace" /><div className="mt-4"><StackedColumns data={months().map((m) => ({ label: m.label, values: Object.fromEntries(coreChannels.map((c) => [c.id, rev.filter((o) => o.channel === c.id && monthKey(o.date) === m.key).reduce((s, o) => s + o.amount, 0)])) }))} series={coreChannels.map((c) => ({ key: c.id, label: c.name, color: chartColor(c.id) }))} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Revenue trend" subtitle="Monthly total" /><div className="mt-4"><LineChart data={months().map((m) => ({ label: m.label, value: rev.filter((o) => monthKey(o.date) === m.key).reduce((s, o) => s + o.amount, 0) }))} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
        </div>
      )}
      {r === 'inventory' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Stock value by category" subtitle="At purchase cost" /><div className="mt-4"><BarRows rows={mpCategories.map((c) => ({ label: c, value: products.filter((p) => p.category === c).reduce((s, p) => s + p.stock * p.cost, 0) })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value)} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Allocated to marketplaces" subtitle="Units currently offered" /><div className="mt-4"><BarRows rows={coreChannels.map((c) => ({ label: <Ch id={c.id} />, value: products.reduce((s, p) => s + (p.listings[c.id]?.qty ?? 0), 0), color: chartColor(c.id) }))} format={(n) => `${n} units`} /></div></Card>
          <Table className="lg:col-span-2" head={['Product', 'Category', 'Stock', 'Reserved', 'Value at cost', 'Status']} rows={[...products].sort((a, b) => a.stock - b.stock).map((p) => [p.name, p.category, String(p.stock), String(p.reserved), formatCurrency(p.stock * p.cost), p.stock === 0 ? 'Out of stock' : p.stock <= p.reorder ? 'Low stock' : 'Healthy'])} />
        </div>
      )}
      {r === 'returns' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Cancellation rate" subtitle={label} /><div className="mt-4"><BarRows rows={perCh.map((x) => ({ label: <Ch id={x.c.id} />, value: x.orders ? (x.cancelled / x.orders) * 100 : 0, color: chartColor(x.c.id) }))} format={(n) => `${n.toFixed(1)}%`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Return rate" subtitle={label} /><div className="mt-4"><BarRows rows={perCh.map((x) => ({ label: <Ch id={x.c.id} />, value: x.orders ? (x.returned / x.orders) * 100 : 0, color: chartColor(x.c.id) }))} format={(n) => `${n.toFixed(1)}%`} /></div></Card>
          <Table className="lg:col-span-2" head={['Order', 'Marketplace', 'Product', 'Amount', 'Status', 'Date']} rows={os.filter((o) => !isRevenue(o)).slice(0, 30).map((o) => [o.id, channelById(o.channel).name, o.product, formatCurrency(o.amount), o.status, dshort(o.date)])} />
        </div>
      )}
      {r === 'profit' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Gross profit by marketplace" subtitle="Revenue − cost of goods − sample fees" /><div className="mt-4"><BarRows rows={perCh.map((x) => ({ label: <Ch id={x.c.id} />, value: Math.max(0, x.profit), color: chartColor(x.c.id), hint: `· ${((x.profit / Math.max(1, x.revenue)) * 100).toFixed(1)}%` }))} format={(n) => `₹${formatCompact(n)}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Where the money goes" subtitle={label} /><div className="mt-4"><Ring parts={[{ label: 'Cost of goods', value: perCh.reduce((s, x) => s + x.cost, 0), color: '#94a3b8' }, { label: 'Marketplace fees (sample)', value: perCh.reduce((s, x) => s + x.fees, 0), color: '#f97316' }, { label: 'Gross profit', value: Math.max(0, perCh.reduce((s, x) => s + x.profit, 0)), color: '#16a34a' }]} center={`₹${formatCompact(rev.reduce((s, o) => s + o.amount, 0))}`} sub="revenue" /></div></Card>
          <Table className="lg:col-span-2" head={['Marketplace', 'Revenue', 'Cost of goods', 'Fees (sample)', 'Gross profit', 'Margin']} rows={perCh.map((x) => [<Ch id={x.c.id} key="c" />, formatCurrency(x.revenue), formatCurrency(x.cost), formatCurrency(x.fees), formatCurrency(x.profit), `${((x.profit / Math.max(1, x.revenue)) * 100).toFixed(1)}%`])} />
        </div>
      )}
      {r === 'movement' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5"><CardHeader title="Movements by reason" subtitle="Units in (+) and out (−)" /><div className="mt-4"><BarRows rows={[...new Set(moves.map((m) => m.reason))].map((reason) => ({ label: reason, value: Math.abs(moves.filter((m) => m.reason === reason).reduce((s, m) => s + m.change, 0)), hint: moves.filter((m) => m.reason === reason).reduce((s, m) => s + m.change, 0) >= 0 ? '· in' : '· out' }))} format={(n) => `${n}`} /></div></Card>
          <Card className="min-w-0 p-5"><CardHeader title="Most moved products" subtitle="All recorded movements" /><div className="mt-4"><BarRows rows={[...new Set(moves.map((m) => m.productId))].map((id) => ({ label: products.find((p) => p.id === id)?.name ?? id, value: moves.filter((m) => m.productId === id).reduce((s, m) => s + Math.abs(m.change), 0) })).sort((a, b) => b.value - a.value).slice(0, 7)} format={(n) => `${n}`} /></div></Card>
          <Table className="lg:col-span-2" head={['Date', 'Product', 'Change', 'Reason', 'By']} rows={moves.slice(0, 40).map((m) => [dshort(m.at), products.find((p) => p.id === m.productId)?.name ?? '', m.change > 0 ? `+${m.change}` : String(m.change), m.reason, m.by])} />
        </div>
      )}
      {exp.modal}
    </div>
  )
}

function Ch({ id }: { id: (typeof coreChannels)[number]['id'] }) {
  return <span className="inline-flex items-center gap-2"><ChannelMark id={id} size="xs" />{channelById(id).name}</span>
}

function Table({ head, rows, className }: { head: string[]; rows: Array<Array<string | JSX.Element>>; className?: string }) {
  return (
    <Card className={`min-w-0 overflow-hidden ${className ?? ''}`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead className="bg-surface-muted"><tr>{head.map((h, i) => <th key={h} className={`${th} ${i > 0 && i < head.length ? '' : ''}`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={`${td} ${j > 0 ? 'tabular-nums' : 'font-medium'}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="border-t border-border px-3 py-2 text-[11.5px] text-text-subtle">Sample data · {rows.length} rows</p>
    </Card>
  )
}
