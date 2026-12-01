import type { ChannelId } from './channels'
import type { MpOrder, MpProduct } from './seed'

export const isRevenue = (o: MpOrder) => o.status !== 'Cancelled' && o.status !== 'Returned'
export const isOpen = (o: MpOrder) => ['New', 'Pending', 'Processing', 'Packed'].includes(o.status)

export type RangeKey = '7d' | '30d' | '90d' | '180d' | 'all'
export const ranges: Array<{ value: RangeKey; label: string }> = [
  { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }, { value: '90d', label: 'Last 90 days' }, { value: '180d', label: 'Last 6 months' }, { value: 'all', label: 'All time' },
]
export const inRange = (iso: string, r: RangeKey) => r === 'all' || Date.now() - new Date(iso).getTime() <= { '7d': 7, '30d': 30, '90d': 90, '180d': 183 }[r] * 86400000

export function sumBy<T>(rows: T[], key: (r: T) => string, val: (r: T) => number) {
  const m = new Map<string, number>()
  rows.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + val(r)))
  return m
}

export function months(n = 6) {
  const out: Array<{ key: string; label: string }> = []
  const d = new Date()
  d.setDate(1)
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
    out.push({ key: `${x.getFullYear()}-${x.getMonth()}`, label: x.toLocaleDateString('en-IN', { month: 'short' }) })
  }
  return out
}
export const monthKey = (iso: string) => { const x = new Date(iso); return `${x.getFullYear()}-${x.getMonth()}` }

export function monthlyByChannel(orders: MpOrder[], chs: ChannelId[]) {
  return months().map((m) => ({
    label: m.label,
    values: Object.fromEntries(chs.map((c) => [c, orders.filter((o) => o.channel === c && isRevenue(o) && monthKey(o.date) === m.key).reduce((s, o) => s + o.amount, 0)])),
  }))
}

/** Weekly revenue for the last n weeks (daily figures are too spiky for a small shop). */
export function weeklySeries(orders: MpOrder[], weeks = 12) {
  const out: Array<{ label: string; value: number }> = []
  const now = Date.now()
  for (let i = weeks - 1; i >= 0; i--) {
    const end = now - i * 7 * 86400000
    const start = end - 7 * 86400000
    out.push({ label: new Date(start + 86400000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), value: orders.filter((o) => { const t = new Date(o.date).getTime(); return isRevenue(o) && t > start && t <= end }).reduce((s, o) => s + o.amount, 0) })
  }
  return out
}

export function productPerformance(orders: MpOrder[], products: MpProduct[]) {
  const by = new Map<string, { units: number; revenue: number; profit: number }>()
  orders.filter(isRevenue).forEach((o) => {
    const p = products.find((x) => x.id === o.productId)
    const row = by.get(o.productId) ?? { units: 0, revenue: 0, profit: 0 }
    row.units += o.qty
    row.revenue += o.amount
    row.profit += o.amount - (p?.cost ?? 0) * o.qty
    by.set(o.productId, row)
  })
  return [...by.entries()].map(([id, v]) => ({ id, product: products.find((p) => p.id === id), ...v })).sort((a, b) => b.revenue - a.revenue)
}
