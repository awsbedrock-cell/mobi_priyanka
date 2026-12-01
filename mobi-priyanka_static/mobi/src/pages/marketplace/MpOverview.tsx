/**
 * Marketplace Hub — central MONITORING dashboard. Read-only view of the whole marketplace business:
 * account status, sales, orders, marketplace-wise performance, combined stock, order tracking and sync health.
 * Every "change something" action links out to E-commerce Platforms instead of being duplicated here.
 */
import { AlertTriangle, ArrowRight, Boxes, CheckCircle2, Clock, Download, IndianRupee, PlugZap, ShoppingBag, Truck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { cn, formatCompact, formatCurrency, formatNumber } from '../../lib/utils'
import { isOpen, isRevenue, monthlyByChannel } from '../../marketplace/analytics'
import { coreChannels } from '../../marketplace/channels'
import { InfoTip } from '../../marketplace/modules'
import { orderStatuses } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { accountTone, ChannelMark, chartColor, DemoTag, MpThumb, orderTone, relTime, Ring, StackedColumns, syncTone, useExport } from '../../marketplace/ui'

const DAY = 864e5

export default function MpOverview() {
  const { products, orders, accounts, logs } = useMarketplace()
  const exp = useExport()
  const now = Date.now()

  const revenue = orders.filter(isRevenue).reduce((s, o) => s + o.amount, 0)
  const open = orders.filter(isOpen)
  const shipped = orders.filter((o) => o.status === 'Shipped').length
  const connectedCount = coreChannels.filter((c) => accounts.find((a) => a.channel === c.id)?.status === 'Demo Connected').length
  const recentLogs = logs.filter((l) => l.channel !== 'mobi' && now - new Date(l.at).getTime() <= 7 * DAY && (l.status === 'Success' || l.status === 'Failed'))
  const okLogs = recentLogs.filter((l) => l.status === 'Success').length
  const health = recentLogs.length ? Math.round((okLogs / recentLogs.length) * 100) : 100
  const failures = logs.filter((l) => l.status === 'Failed').slice(0, 4)
  const units = products.reduce((s, p) => s + p.stock, 0)
  const reserved = products.reduce((s, p) => s + p.reserved, 0)
  const low = products.filter((p) => p.stock > 0 && p.stock <= p.reorder)
  const out = products.filter((p) => p.stock === 0)

  const perChannel = coreChannels.map((c) => {
    const a = accounts.find((x) => x.channel === c.id)!
    const os = orders.filter((o) => o.channel === c.id)
    const sales = os.filter(isRevenue).reduce((s, o) => s + o.amount, 0)
    const chLogs = logs.filter((l) => l.channel === c.id && (l.status === 'Success' || l.status === 'Failed'))
    const lastOk = chLogs.find((l) => l.status === 'Success')
    const lastFail = chLogs.find((l) => l.status === 'Failed')
    const wk = chLogs.filter((l) => now - new Date(l.at).getTime() <= 7 * DAY)
    const h = wk.length ? Math.round((wk.filter((l) => l.status === 'Success').length / wk.length) * 100) : null
    const live = products.filter((p) => p.listings[c.id]?.status === 'Demo Listed').length
    const allocated = products.reduce((s, p) => s + (p.listings[c.id]?.qty ?? 0), 0)
    return { c, a, orders: os.length, open: os.filter(isOpen).length, sales, share: revenue ? (sales / revenue) * 100 : 0, aov: os.length ? sales / Math.max(1, os.filter(isRevenue).length) : 0, cancelled: os.filter((o) => o.status === 'Cancelled' || o.status === 'Returned').length, live, allocated, lastOk, lastFail, health: h }
  })

  const pipeline = orderStatuses.map((s) => ({ s, n: orders.filter((o) => o.status === s).length }))

  const exportSummary = () => exp.open('Marketplace business summary', perChannel.map((r) => ({
    Marketplace: r.c.name, 'Account status': r.a.status, 'Sales (₹)': r.sales, 'Share of sales %': Number(r.share.toFixed(1)), Orders: r.orders, 'Open orders': r.open,
    'Cancelled/returned': r.cancelled, 'Live listings': r.live, 'Stock allocated': r.allocated, 'Sync health % (7d)': r.health ?? '—', 'Last successful sync': r.lastOk ? new Date(r.lastOk.at).toLocaleString('en-IN') : '—',
  })))

  return (
    <div className="space-y-4">
      {/* Primary actions for a monitoring screen: track, export. Nothing here edits listings. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold">Business dashboard</h1>
          <p className="text-[13px] text-text-muted">All marketplaces together · sample figures for the last 6 months</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={exportSummary}>Export summary</Button>
          <Link to="/marketplace/orders" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13.5px] font-semibold text-white hover:bg-primary/90"><Truck className="h-4 w-4" />Track orders</Link>
        </div>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<IndianRupee />} tone="success" label="Marketplace sales" value={formatCurrency(revenue)} sub="Excludes cancelled and returned" tip="Total value of marketplace orders that were not cancelled or returned, across every connected marketplace." />
        <Kpi icon={<ShoppingBag />} tone="primary" label="Marketplace orders" value={formatNumber(orders.length)} sub={`${open.length} need action · ${shipped} in transit`} tip="All orders received from marketplaces. 'Need action' = New, Pending, Processing or Packed." />
        <Kpi icon={<PlugZap />} tone={connectedCount === coreChannels.length ? 'success' : 'warning'} label="Accounts connected" value={`${connectedCount} of ${coreChannels.length}`} sub="Demo connections only" tip="Seller accounts linked to MOBI. In this demo the best possible status is 'Demo Connected' — no real authorisation exists." />
        <Kpi icon={<CheckCircle2 />} tone={health >= 90 ? 'success' : health >= 70 ? 'warning' : 'error'} label="Sync health (7 days)" value={`${health}%`} sub={`${okLogs} of ${recentLogs.length} sync events succeeded`} tip="Share of stock, price, listing and order sync events in the last 7 days that succeeded. Failures are listed below." />
      </div>

      {/* Marketplace-wise performance + account status */}
      <Card className="min-w-0 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-3">
          <div className="flex items-center gap-1.5"><h3 className="text-[15px] font-semibold">Marketplace performance</h3><InfoTip text="One row per marketplace: account status, sales, orders, live listings, stock allocated to it and how healthy its sync is." /></div>
          <DemoTag />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13px]">
            <thead className="border-y border-border bg-surface-muted/60 text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-5 py-2.5">Marketplace</th><th className="px-3 py-2.5">Account</th><th className="px-3 py-2.5 text-right">Sales</th><th className="px-3 py-2.5 text-right">Share</th><th className="px-3 py-2.5 text-right">Orders</th><th className="px-3 py-2.5 text-right">Open</th><th className="px-3 py-2.5 text-right">Live listings</th><th className="px-3 py-2.5 text-right">Stock allocated</th><th className="px-3 py-2.5">Sync</th><th className="px-5 py-2.5 text-right">Details</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {perChannel.map((r) => (
                <tr key={r.c.id} className="align-middle">
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-2.5 font-semibold"><ChannelMark id={r.c.id} size="sm" />{r.c.name}</span></td>
                  <td className="px-3 py-3"><Badge tone={accountTone[r.a.status]}>{r.a.status}</Badge>{r.a.status !== 'Demo Connected' && <span className="mt-1 block text-[11px] text-text-muted" title="This account is not connected. The figures are sample history only; nothing new can sync or go live until it is connected.">Sample history only</span>}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(r.sales)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className="inline-flex items-center gap-2"><span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-surface-muted sm:block"><span className="block h-full rounded-full" style={{ width: `${r.share}%`, background: chartColor(r.c.id) }} /></span>{r.share.toFixed(0)}%</span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.orders)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{r.open > 0 ? <span className="font-semibold text-warning">{r.open}</span> : 0}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{r.live}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatNumber(r.allocated)}</td>
                  <td className="px-3 py-3">
                    <span className="flex flex-col">
                      <span className={cn('font-semibold', r.health === null ? 'text-text-muted' : r.health >= 90 ? 'text-success' : r.health >= 70 ? 'text-warning' : 'text-error')}>{r.health === null ? 'No sync yet' : `${r.health}% healthy`}</span>
                      <span className="text-[11.5px] text-text-muted">{r.lastOk ? `Last OK ${relTime(r.lastOk.at)}` : 'Never synced'}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex gap-1">
                      <Link to={`/marketplace/orders/${r.c.id}`} className="rounded-md px-2 py-1 text-[12.5px] font-semibold text-primary hover:bg-primary-soft">Orders</Link>
                      <Link to={`/ecommerce/settings/${r.c.id}`} title={`Manage ${r.c.name} in E-commerce Platforms`} className="rounded-md px-2 py-1 text-[12.5px] font-medium text-text-muted hover:bg-surface-muted">Manage</Link>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-border bg-surface-muted/40 font-semibold">
              <tr><td className="px-5 py-2.5">All marketplaces</td><td className="px-3 py-2.5 text-text-muted">{connectedCount}/{coreChannels.length} connected</td><td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(revenue)}</td><td className="px-3 py-2.5 text-right">100%</td><td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(orders.length)}</td><td className="px-3 py-2.5 text-right tabular-nums">{open.length}</td><td className="px-3 py-2.5 text-right tabular-nums">{perChannel.reduce((s, r) => s + r.live, 0)}</td><td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(perChannel.reduce((s, r) => s + r.allocated, 0))}</td><td className="px-3 py-2.5">{health}%</td><td /></tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="min-w-0 p-5 lg:col-span-3">
          <CardHeader title="Sales by month" subtitle="Stacked by marketplace" action={<Link to="/marketplace/performance" className="text-[12.5px] font-semibold text-primary">Full performance</Link>} />
          <div className="mt-4"><StackedColumns data={monthlyByChannel(orders, coreChannels.map((c) => c.id))} series={coreChannels.map((c) => ({ key: c.id, label: c.name, color: chartColor(c.id) }))} format={(n) => `₹${formatCompact(n)}`} /></div>
        </Card>
        <Card className="min-w-0 p-5 lg:col-span-2">
          <CardHeader title="Orders by marketplace" subtitle="Share of all orders" />
          <div className="mt-4"><Ring parts={perChannel.map((r) => ({ label: r.c.name, value: r.orders, color: chartColor(r.c.id) }))} center={formatNumber(orders.length)} sub="orders" /></div>
        </Card>
      </div>

      {/* Order tracking pipeline */}
      <Card className="min-w-0 p-5">
        <CardHeader title="Order tracking" subtitle="Where every marketplace order is right now — click a stage to see those orders" action={<Link to="/marketplace/orders" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary">Open order tracking <ArrowRight className="h-3.5 w-3.5" /></Link>} />
        <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
          {pipeline.map(({ s, n }) => (
            <li key={s}>
              <Link to={`/marketplace/orders/status-${s.toLowerCase()}`} className="flex h-full flex-col rounded-xl border border-border p-3 hover:border-primary/40 hover:bg-surface-muted">
                <Badge tone={orderTone[s]}>{s}</Badge>
                <span className="mt-2 text-[22px] font-semibold tabular-nums">{n}</span>
                <span className="text-[11.5px] text-text-muted">{orders.length ? ((n / orders.length) * 100).toFixed(0) : 0}% of orders</span>
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Combined inventory overview */}
        <Card className="min-w-0 p-5">
          <CardHeader title="Combined stock" subtitle="One MOBI stock count shared by every marketplace" action={<Link to="/marketplace/stock" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary">Stock overview <ArrowRight className="h-3.5 w-3.5" /></Link>} />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Mini label="Units in stock" value={formatNumber(units)} icon={<Boxes className="h-4 w-4" />} />
            <Mini label="Reserved for orders" value={formatNumber(reserved)} icon={<Clock className="h-4 w-4" />} />
            <Mini label="Low stock" value={formatNumber(low.length)} icon={<AlertTriangle className="h-4 w-4" />} warn={low.length > 0} />
            <Mini label="Out of stock" value={formatNumber(out.length)} icon={<AlertTriangle className="h-4 w-4" />} bad={out.length > 0} />
          </div>
          <p className="mb-1 mt-4 text-[12.5px] font-semibold text-text-muted">Needs restocking</p>
          <ul className="divide-y divide-border">
            {[...out, ...low].slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <MpThumb product={p} size="sm" />
                <span className="min-w-0 flex-1 truncate text-[13px]">{p.name}</span>
                <Badge tone={p.stock === 0 ? 'error' : 'warning'}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</Badge>
              </li>
            ))}
            {out.length + low.length === 0 && <li className="py-3 text-[13px] text-text-muted">Every product is above its reorder level.</li>}
          </ul>
        </Card>

        {/* Connection status and sync health */}
        <Card className="min-w-0 p-5">
          <CardHeader title="Connection & sync health" subtitle="Accounts, last successful sync and recent failures" action={<Link to="/ecommerce/sync-logs" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary">Fix in E-commerce Platforms <ArrowRight className="h-3.5 w-3.5" /></Link>} />
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {perChannel.map((r) => (
              <li key={r.c.id} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border p-2.5">
                <ChannelMark id={r.c.id} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{r.c.name}</span>
                  <span className="block truncate text-[11.5px] text-text-muted">{r.a.lastConnection ? `Linked ${relTime(r.a.lastConnection)}` : 'Not linked'}</span>
                </span>
                <Badge tone={accountTone[r.a.status]}>{r.a.status === 'Demo Connected' ? 'Demo' : r.a.status === 'Not Connected' ? 'Off' : r.a.status}</Badge>
              </li>
            ))}
          </ul>
          <p className="mb-1 mt-4 text-[12.5px] font-semibold text-text-muted">Recent sync failures</p>
          <ul className="divide-y divide-border">
            {failures.map((l) => (
              <li key={l.id} className="flex items-start gap-2.5 py-2">
                <ChannelMark id={l.channel} size="xs" className="mt-0.5" />
                <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{l.activity}</span><span className="block truncate text-[12px] text-text-muted">{l.description}</span></span>
                <span className="flex shrink-0 flex-col items-end gap-1"><Badge tone={syncTone[l.status]}>{l.status}</Badge><span className="text-[11px] text-text-subtle">{relTime(l.at)}</span></span>
              </li>
            ))}
            {failures.length === 0 && <li className="py-3 text-[13px] text-text-muted">No failed sync events.</li>}
          </ul>
        </Card>
      </div>

      <p className="text-[12px] text-text-subtle">All figures are sample data. No marketplace API is connected, so nothing here comes from a real seller account. To connect platforms or change listings, prices or stock, use <Link to="/ecommerce" className="font-semibold text-primary hover:underline">E-commerce Platforms</Link>.</p>
    </div>
  )
}

function Kpi({ icon, label, value, sub, tip, tone }: { icon: ReactNode; label: string; value: string; sub: string; tip: string; tone: 'primary' | 'success' | 'warning' | 'error' }) {
  const tones = { primary: 'bg-primary-soft text-primary', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', error: 'bg-error-soft text-error' }
  return (
    <Card className="flex min-w-0 flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-start gap-1 text-[13px] font-medium leading-tight text-text-muted"><span>{label}</span><InfoTip text={tip} className="-mt-0.5" /></p>
        <span className={cn('grid grid-cols-1 h-8 w-8 shrink-0 place-items-center rounded-lg [&>svg]:h-4 [&>svg]:w-4', tones[tone])}>{icon}</span>
      </div>
      <p className="truncate text-[22px] font-semibold tabular-nums sm:text-[26px]">{value}</p>
      <p className="text-[12px] leading-snug text-text-muted">{sub}</p>
    </Card>
  )
}

function Mini({ label, value, icon, warn, bad }: { label: string; value: string; icon: ReactNode; warn?: boolean; bad?: boolean }) {
  return (
    <div className={cn('rounded-xl border p-3', bad ? 'border-error/30 bg-error-soft/40' : warn ? 'border-warning/30 bg-warning-soft/40' : 'border-border')}>
      <span className={cn('flex items-center gap-1.5 text-[11.5px] font-medium', bad ? 'text-error' : warn ? 'text-warning' : 'text-text-muted')}>{icon}{label}</span>
      <span className="mt-1 block text-[18px] font-semibold tabular-nums">{value}</span>
    </div>
  )
}
