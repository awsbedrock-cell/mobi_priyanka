import { AlertTriangle, ArrowRight, Boxes, CheckCircle2, Loader2, Lock, PackageX, RefreshCcw, ShieldCheck, SlidersHorizontal, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { FormField, SearchInput } from '../../components/ui/Field'
import { PageHeader, StatCard } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { cn, formatNumber } from '../../lib/utils'
import { channelById, coreChannels } from '../../marketplace/channels'
import { mpCategories, type MpProduct } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { ChannelMark, DemoTag, dt, MpThumb, relTime, useExport } from '../../marketplace/ui'

const reasons = ['Purchase received', 'Stock count correction', 'Return restocked', 'Damaged — written off', 'Moved to another store']
const PAGE = 10

/**
 * mode 'manage' (E-commerce Platforms → Stock Rules): adjust stock, reorder levels, run sync.
 * mode 'monitor' (Marketplace Hub → Stock Overview): read-only combined view; changes link to E-commerce Platforms.
 */
export default function MpInventory({ mode = 'manage' }: { mode?: 'manage' | 'monitor' }) {
  const monitor = mode === 'monitor'
  const { products, moves, queue, dirty, runSync, setReorder, accounts } = useMarketplace()
  const notify = useToast()
  const exp = useExport()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [page, setPage] = useState(1)
  const [adjust, setAdjust] = useState<MpProduct | null>(null)
  const total = products.reduce((s, p) => s + p.stock, 0)
  const reserved = products.reduce((s, p) => s + p.reserved, 0)
  const low = products.filter((p) => p.stock > 0 && p.stock <= p.reorder).length
  const out = products.filter((p) => p.stock === 0).length
  const rows = products.filter((p) => (cat === 'All' || p.category === cat) && (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.stock - a.reorder - (b.stock - b.reorder))
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const running = queue.some((j) => j.stage === 'Queued' || j.stage === 'Validating')
  const stage = !queue.length ? -1 : queue.some((j) => j.stage === 'Queued') ? 1 : queue.some((j) => j.stage === 'Validating') ? 2 : 3
  const allocTotal = (c: string) => products.reduce((s, p) => s + (p.listings[c as 'amazon']?.qty ?? 0), 0)

  return (
    <div className="space-y-4">
      <PageHeader title={monitor ? 'Combined Stock Overview' : 'Stock Rules & Sync'} subtitle={monitor ? 'Read-only view of one MOBI stock count and how it is shared between marketplaces. To change stock or reorder levels, use E-commerce Platforms → Stock Rules.' : 'Platform-wise stock settings: adjust stock, set reorder levels and push quantities to each platform (demo sync).'} actions={<>
        <DemoTag />
        {monitor && <Link to="/ecommerce/stock" className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-semibold hover:border-primary/50">Change stock in E-commerce Platforms <ArrowRight className="h-3.5 w-3.5" /></Link>}
        <Button variant="outline" onClick={() => exp.open('Stock allocation', products.map((p) => ({ Product: p.name, SKU: p.sku, Stock: p.stock, Reserved: p.reserved, Available: Math.max(0, p.stock - p.reserved), 'Reorder level': p.reorder, ...Object.fromEntries(coreChannels.map((c) => [c.name, p.listings[c.id]?.qty ?? 0])) })))}>Export</Button>
      </>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total stock" value={`${formatNumber(total)} units`} icon={<Boxes />} />
        <StatCard label="Reserved" value={formatNumber(reserved)} icon={<Lock />} tone="info" hint="Held for open orders" />
        <StatCard label="Available" value={formatNumber(total - reserved)} icon={<ShieldCheck />} tone="success" hint="Can be sold on any channel" />
        <StatCard label="Low stock" value={formatNumber(low)} icon={<AlertTriangle />} tone="warning" hint="At or below reorder level" />
        <StatCard label="Out of stock" value={formatNumber(out)} icon={<PackageX />} tone="error" hint="Listings paused automatically" />
      </div>

      {!monitor && <Card className="min-w-0 p-5">
        <CardHeader title="Stock synchronisation" subtitle="MOBI Inventory Update → Marketplace Sync Queue → Validation → Simulated Sync Result" action={<DemoTag>Demo sync</DemoTag>} />
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
          {['MOBI inventory update', 'Marketplace sync queue', 'Validation', 'Simulated sync result'].map((s, i) => (
            <div key={s} className={cn('flex items-center gap-2 rounded-xl border p-3 text-[13px] font-medium', stage > i || (stage === 3 && i === 3) ? 'border-success/30 bg-success-soft text-success' : stage === i ? 'border-primary bg-primary-soft text-primary' : 'border-border text-text-muted')}>
              {stage > i || (stage === 3 && i === 3) ? <CheckCircle2 className="h-4 w-4" /> : stage === i ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="grid grid-cols-1 h-4 w-4 place-items-center rounded-full border border-current text-[10px]">{i + 1}</span>}
              {s}{i < 3 && <ArrowRight className="ml-auto hidden h-3.5 w-3.5 opacity-50 sm:block" />}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button icon={<RefreshCcw className={cn('h-4 w-4', running && 'animate-spin')} />} disabled={running} onClick={() => { runSync(); notify('Demo sync started') }}>{dirty.length ? `Sync ${dirty.length} changed product${dirty.length > 1 ? 's' : ''}` : 'Run demo sync'}</Button>
          <span className="text-[12.5px] text-text-muted">{dirty.length ? `${dirty.length} product${dirty.length > 1 ? 's' : ''} changed since the last sync.` : 'No pending changes — the demo run re-checks 4 sample products.'} Accounts not Demo Connected fail on purpose to show error handling.</span>
        </div>
        {queue.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead className="text-left text-[11.5px] uppercase tracking-wide text-text-muted"><tr><th className="py-2">Marketplace</th><th className="py-2">SKU</th><th className="py-2 text-right">Qty sent</th><th className="py-2">Stage</th><th className="py-2">Result</th></tr></thead>
              <tbody className="divide-y divide-border">
                {queue.map((j) => (
                  <tr key={j.id}>
                    <td className="py-2"><span className="inline-flex items-center gap-2"><ChannelMark id={j.channel} size="xs" />{channelById(j.channel).name}</span></td>
                    <td className="py-2 font-mono text-[12px]">{j.sku}</td>
                    <td className="py-2 text-right tabular-nums">{j.qty}</td>
                    <td className="py-2"><Badge tone={j.stage === 'Success' ? 'success' : j.stage === 'Failed' ? 'error' : j.stage === 'Validating' ? 'info' : 'neutral'}>{j.stage}</Badge></td>
                    <td className="py-2 text-[12.5px]">{j.stage === 'Failed' ? <span className="inline-flex items-start gap-1 text-error"><XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{j.message}</span> : j.message ?? '…'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {coreChannels.map((c) => {
          const a = accounts.find((x) => x.channel === c.id)!
          return (
            <Card key={c.id} className="flex items-center gap-3 p-4">
              <ChannelMark id={c.id} size="md" />
              <div className="min-w-0"><p className="font-semibold">{c.name}</p><p className="text-[12.5px] text-text-muted">{formatNumber(allocTotal(c.id))} units allocated · {a.status === 'Demo Connected' ? `synced ${relTime(a.lastConnection)}` : a.status}</p></div>
            </Card>
          )
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 md:flex-row md:items-center">
          <p className="text-[14px] font-semibold md:mr-2">Marketplace-wise stock allocation</p>
          <SearchInput className="md:max-w-xs" placeholder="Search product or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select aria-label="Category" className="field w-auto pr-8 md:ml-auto" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }}><option value="All">All categories</option>{mpCategories.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Stock</th><th className="px-3 py-2.5 text-right">Reserved</th><th className="px-3 py-2.5 text-right">Available</th>{coreChannels.map((c) => <th key={c.id} className="px-3 py-2.5 text-right"><span className="inline-flex items-center gap-1"><ChannelMark id={c.id} size="xs" />{c.name}</span></th>)}<th className="px-3 py-2.5 text-right">Reorder at</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((p) => (
                <tr key={p.id} className="hover:bg-surface-muted/60">
                  <td className="px-4 py-2"><span className="flex min-w-0 items-center gap-3"><MpThumb product={p} size="sm" /><span className="min-w-0"><span className="block max-w-[220px] truncate font-medium">{p.name}</span><span className="block font-mono text-[11.5px] text-text-muted">{p.sku}</span></span></span></td>
                  <td className="px-3 py-2 text-right"><Badge tone={p.stock === 0 ? 'error' : p.stock <= p.reorder ? 'warning' : 'success'} dot={false}>{p.stock}</Badge></td>
                  <td className="px-3 py-2 text-right tabular-nums text-text-muted">{p.reserved}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{Math.max(0, p.stock - p.reserved)}</td>
                  {coreChannels.map((c) => { const l = p.listings[c.id]; return <td key={c.id} className="px-3 py-2 text-right tabular-nums">{l ? (l.status === 'Demo Listed' ? l.qty : <span className="text-[11.5px] text-text-subtle">{l.status}</span>) : <span className="text-text-subtle">—</span>}</td> })}
                  <td className="px-3 py-2 text-right">{monitor ? <span className="tabular-nums text-text-muted">{p.reorder}</span> : <input aria-label={`Reorder level for ${p.name}`} type="number" min={0} className="field h-8 w-16 text-right" value={p.reorder} onChange={(e) => setReorder(p.id, Math.max(0, Number(e.target.value) || 0))} />}</td>
                  <td className="px-3 py-2 text-right">{!monitor && <IconButton label={`Adjust ${p.name}`} onClick={() => setAdjust(p)}><SlidersHorizontal className="h-4 w-4" /></IconButton>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="products" /></div>
      </Card>

      <Card className="min-w-0 p-5">
        <CardHeader title="Stock movement history" subtitle="Every change to stock, with the reason and who made it" action={<Button size="sm" variant="outline" onClick={() => exp.open('Stock movements', moves.map((m) => ({ Date: dt(m.at), Product: products.find((p) => p.id === m.productId)?.name ?? m.productId, Change: m.change, Reason: m.reason, By: m.by })))}>Export</Button>} />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead className="text-left text-[11.5px] uppercase tracking-wide text-text-muted"><tr><th className="py-2">Date</th><th className="py-2">Product</th><th className="py-2 text-right">Change</th><th className="py-2">Reason</th><th className="py-2">By</th></tr></thead>
            <tbody className="divide-y divide-border">
              {moves.slice(0, 15).map((m) => (
                <tr key={m.id}><td className="whitespace-nowrap py-2 text-text-muted">{dt(m.at)}</td><td className="max-w-[260px] truncate py-2">{products.find((p) => p.id === m.productId)?.name ?? '—'}</td><td className={cn('py-2 text-right font-semibold tabular-nums', m.change > 0 ? 'text-success' : 'text-error')}>{m.change > 0 ? `+${m.change}` : m.change}</td><td className="py-2">{m.reason}</td><td className="py-2 text-text-muted">{m.by}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {adjust && <AdjustModal product={adjust} onClose={() => setAdjust(null)} />}
      {exp.modal}
    </div>
  )
}

function AdjustModal({ product, onClose }: { product: MpProduct; onClose: () => void }) {
  const { adjustStock } = useMarketplace()
  const notify = useToast()
  const [dir, setDir] = useState<1 | -1>(1)
  const [qty, setQty] = useState(1)
  const [reason, setReason] = useState(reasons[0])
  const next = Math.max(0, product.stock + dir * qty)
  return (
    <Modal open onClose={onClose} title={`Adjust stock — ${product.name}`} size="md" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={qty < 1} onClick={() => { adjustStock(product.id, dir * qty, reason); notify(`Stock updated to ${next}. Run the demo sync to push it.`); onClose() }}>Save adjustment</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {([1, -1] as const).map((d) => <button key={d} type="button" aria-pressed={dir === d} onClick={() => setDir(d)} className={cn('h-10 rounded-lg border text-[13px] font-semibold', dir === d ? 'border-primary bg-primary-soft text-primary' : 'border-border')}>{d === 1 ? 'Add stock' : 'Remove stock'}</button>)}
        </div>
        <FormField label="Quantity"><input type="number" min={1} className="field" value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))} /></FormField>
        <FormField label="Reason"><select className="field" value={reason} onChange={(e) => setReason(e.target.value)}>{reasons.map((r) => <option key={r}>{r}</option>)}</select></FormField>
        <p className="rounded-lg bg-surface-muted p-3 text-[13px]">Stock {product.stock} → <b>{next}</b>. Marketplace allocations are recalculated and queued for the next demo sync.</p>
      </div>
    </Modal>
  )
}
