import { RotateCcw, Send, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { cn, formatCurrency } from '../../lib/utils'
import { channelById, coreChannels, type ChannelId } from '../../marketplace/channels'
import { mpCategories, type MpProduct } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { BarRows, ChannelMark, chartColor, DemoTag, MpThumb, useExport } from '../../marketplace/ui'

type Key = `${string}:${ChannelId | 'base'}`
const PAGE = 8
/** Profit margin after the marketplace's sample fee. */
export const netMargin = (p: MpProduct, price: number, ch?: ChannelId) => {
  const fee = ch ? channelById(ch).feePct / 100 : 0
  return price > 0 ? ((price * (1 - fee) - p.cost) / price) * 100 : 0
}

export default function MpPricing() {
  const { products, setPrices, settings } = useMarketplace()
  const notify = useToast()
  const exp = useExport()
  const [edits, setEdits] = useState<Record<Key, number>>({})
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [page, setPage] = useState(1)
  const [focus, setFocus] = useState(products[0]?.id)
  const rows = useMemo(() => products.filter((p) => (cat === 'All' || p.category === cat) && (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))), [products, cat, q])
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const val = (p: MpProduct, ch: ChannelId | 'base') => edits[`${p.id}:${ch}`] ?? (ch === 'base' ? p.price : p.listings[ch]?.price ?? 0)
  const changed = Object.keys(edits).length
  const aboveMrp = Object.entries(edits).filter(([k, v]) => v > (products.find((p) => p.id === k.split(':')[0])?.mrp ?? Infinity)).length
  const focused = products.find((p) => p.id === focus) ?? products[0]

  function applyRules() {
    const next: Record<Key, number> = { ...edits }
    shown.forEach((p) => coreChannels.forEach((c) => {
      if (!p.listings[c.id]) return
      const s = settings[c.id]
      let v = Math.round(val(p, 'base') * (1 + s.markupPct / 100))
      if (s.roundTo9) v = Math.ceil(v / 10) * 10 - 1
      v = Math.min(v, p.mrp)
      if (v !== p.listings[c.id]!.price) next[`${p.id}:${c.id}`] = v
    }))
    setEdits(next)
    notify('Pricing rules applied to this page — review, then push')
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Platform Prices" subtitle="Set one base price, then fine-tune each platform. Margins are shown after each marketplace's sample fee." actions={<>
        <DemoTag />
        <Button variant="outline" onClick={() => exp.open('Marketplace prices', products.map((p) => ({ Product: p.name, SKU: p.sku, MRP: p.mrp, Base: p.price, Cost: p.cost, ...Object.fromEntries(coreChannels.map((c) => [c.name, p.listings[c.id]?.price ?? ''])) })))}>Export</Button>
      </>} />

      <Card className="flex flex-wrap items-center gap-3 p-3">
        <SearchInput className="sm:max-w-xs" placeholder="Search product or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <select aria-label="Category" className="field w-auto pr-8" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }}><option value="All">All categories</option>{mpCategories.map((c) => <option key={c}>{c}</option>)}</select>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button variant="outline" icon={<Wand2 className="h-4 w-4" />} onClick={applyRules}>Apply pricing rules</Button>
          <Button variant="ghost" icon={<RotateCcw className="h-4 w-4" />} disabled={!changed} onClick={() => setEdits({})}>Discard</Button>
          {aboveMrp > 0 && <span className="text-[12px] font-medium text-error">{aboveMrp} price{aboveMrp > 1 ? 's are' : ' is'} above MRP — fix before pushing</span>}
          <Button icon={<Send className="h-4 w-4" />} disabled={!changed || aboveMrp > 0} onClick={() => {
            setPrices(Object.entries(edits).map(([k, price]) => { const [productId, channel] = k.split(':'); return { productId, channel: channel as ChannelId | 'base', price } }))
            notify(`${changed} price change${changed > 1 ? 's' : ''} pushed (demo)`)
            setEdits({})
          }}>Push {changed || ''} change{changed === 1 ? '' : 's'} (demo)</Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Cost</th><th className="px-3 py-2.5 text-right">MRP</th><th className="px-3 py-2.5">Base price</th>{coreChannels.map((c) => <th key={c.id} className="px-3 py-2.5"><span className="inline-flex items-center gap-1"><ChannelMark id={c.id} size="xs" />{c.name} <span className="font-normal normal-case text-text-subtle">fee {c.feePct}%</span></span></th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((p) => (
                <tr key={p.id} onClick={() => setFocus(p.id)} className={cn('align-top', focus === p.id && 'bg-primary-soft/40')}>
                  <td className="px-4 py-2.5"><span className="flex min-w-0 items-center gap-3"><MpThumb product={p} size="sm" /><span className="min-w-0"><span className="block max-w-[200px] truncate font-medium">{p.name}</span><span className="block font-mono text-[11.5px] text-text-muted">{p.sku}</span></span></span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-text-muted">{formatCurrency(p.cost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(p.mrp)}</td>
                  {(['base', ...coreChannels.map((c) => c.id)] as Array<ChannelId | 'base'>).map((ch) => {
                    if (ch !== 'base' && !p.listings[ch]) return <td key={ch} className="px-3 py-2.5 text-text-subtle">Not listed</td>
                    const v = val(p, ch)
                    const m = netMargin(p, v, ch === 'base' ? undefined : ch)
                    const dirty = `${p.id}:${ch}` in edits
                    const disc = p.mrp > v ? Math.round(((p.mrp - v) / p.mrp) * 100) : 0
                    return (
                      <td key={ch} className="px-3 py-2.5">
                        <input aria-label={`${ch === 'base' ? 'Base' : channelById(ch).name} price for ${p.name}`} type="number" min={0} value={v}
                          onChange={(e) => { const n = Math.max(0, Number(e.target.value) || 0); setEdits((x) => { const k = `${p.id}:${ch}` as Key; const orig = ch === 'base' ? p.price : p.listings[ch]!.price; const y = { ...x }; if (n === orig) delete y[k]; else y[k] = n; return y }) }}
                          className={cn('field h-8 w-28 text-right tabular-nums', dirty && 'border-primary bg-primary-soft')} />
                        <span className="mt-1 flex gap-1.5 text-[11px]"><span className={cn(m < 3 ? 'text-error' : m < 8 ? 'text-warning' : 'text-success')}>{m.toFixed(1)}% margin</span>{disc > 0 && <span className="text-text-subtle">· {disc}% off</span>}</span>
                        {v > p.mrp && <span className="block text-[11px] text-error">Above MRP</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="products" /></div>
      </Card>

      {focused && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 p-5">
            <CardHeader title="Marketplace price comparison" subtitle={focused.name} action={<Badge tone="neutral">Click a row to compare</Badge>} />
            <div className="mt-4"><BarRows rows={coreChannels.filter((c) => focused.listings[c.id]).map((c) => ({ label: <span className="inline-flex items-center gap-2"><ChannelMark id={c.id} size="xs" />{c.name}</span>, value: val(focused, c.id), color: chartColor(c.id), hint: `· ${netMargin(focused, val(focused, c.id), c.id).toFixed(1)}% net` }))} format={(n) => formatCurrency(n)} /></div>
          </Card>
          <Card className="min-w-0 p-5">
            <CardHeader title="What you keep per unit" subtitle="Selling price − marketplace fee − purchase cost (sample fees)" />
            <ul className="mt-4 space-y-2 text-[13px]">
              {coreChannels.filter((c) => focused.listings[c.id]).map((c) => {
                const v = val(focused, c.id)
                const fee = Math.round((v * c.feePct) / 100)
                return <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border border-border p-2.5"><span className="inline-flex items-center gap-2"><ChannelMark id={c.id} size="xs" />{c.name}<span className="text-[12px] text-text-muted">{formatCurrency(v)} − fee {formatCurrency(fee)} − cost {formatCurrency(focused.cost)}</span></span><span className={cn('font-semibold tabular-nums', v - fee - focused.cost < 0 ? 'text-error' : 'text-success')}>{formatCurrency(v - fee - focused.cost)}</span></li>
              })}
            </ul>
          </Card>
        </div>
      )}
      {exp.modal}
    </div>
  )
}
