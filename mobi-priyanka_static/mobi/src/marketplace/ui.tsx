import { Check, Copy, ExternalLink, FlaskConical, Headphones, Laptop, Package, PlugZap, Radio, ShieldCheck, Smartphone, Tablet, Watch } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Badge, type Tone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { cn, formatCompact } from '../lib/utils'
import { channelById, type ChannelId } from './channels'
import type { AccountStatus, ListingStatus, MpCategory, MpProduct, OrderStatus, PaymentStatus, SyncStatus } from './seed'

const markSizes = { xs: 'h-5 w-5 rounded-md text-[10px]', sm: 'h-7 w-7 rounded-lg text-[13px]', md: 'h-10 w-10 rounded-xl text-[17px]', lg: 'h-12 w-12 rounded-2xl text-[20px]' }

/** Marketplace monogram in the marketplace's own colours (name shown next to it — no logo artwork is copied). */
export function ChannelMark({ id, size = 'sm', className }: { id: ChannelId | 'mobi'; size?: keyof typeof markSizes; className?: string }) {
  if (id === 'mobi') return <span className={cn('inline-flex shrink-0 items-center justify-center bg-primary font-extrabold text-white', markSizes[size], className)} title="MOBI">M</span>
  const c = channelById(id)
  return (
    <span title={c.name} aria-label={c.name} className={cn('inline-flex shrink-0 items-center justify-center font-extrabold lowercase', markSizes[size], className)} style={{ background: c.color, color: c.fg }}>
      {c.mark}
    </span>
  )
}

export function ChannelName({ id, sub }: { id: ChannelId | 'mobi'; sub?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <ChannelMark id={id} size="xs" />
      <span className="truncate font-medium">{id === 'mobi' ? 'MOBI' : sub ? channelById(id).portal : channelById(id).name}</span>
    </span>
  )
}

export function DemoTag({ children = 'Demo data', className }: { children?: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-warning/30 bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-warning', className)}>
      <FlaskConical className="h-3 w-3" />{children}
    </span>
  )
}

export const listingTone: Record<ListingStatus, Tone> = { Draft: 'neutral', 'Ready for Review': 'info', 'Demo Listed': 'success', 'Rejected (Sample)': 'error', Inactive: 'warning' }
export const orderTone: Record<OrderStatus, Tone> = { New: 'primary', Pending: 'warning', Processing: 'info', Packed: 'info', Shipped: 'primary', Delivered: 'success', Cancelled: 'error', Returned: 'warning' }
export const accountTone: Record<AccountStatus, Tone> = { 'Not Connected': 'neutral', 'Demo Connected': 'success', 'Authorization Pending': 'warning', Connected: 'success', 'Connection Error': 'error' }
export const syncTone: Record<SyncStatus, Tone> = { Success: 'success', Failed: 'error', Pending: 'warning', Info: 'info' }
export const paymentTone: Record<PaymentStatus, Tone> = { Paid: 'success', 'COD — due': 'warning', Refunded: 'neutral', 'Refund pending': 'error' }

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <Badge tone={tone}>{children}</Badge>
}

const catIcon: Record<MpCategory, typeof Smartphone> = {
  Smartphones: Smartphone, Tablets: Tablet, Smartwatches: Watch, Earphones: Headphones, Headphones: Headphones, Chargers: PlugZap, Accessories: Package, 'Covers & Glass': ShieldCheck, 'Other Electronics': Radio,
}
export const categoryIcon = (c: MpCategory) => catIcon[c] ?? Laptop

export function MpThumb({ product, size = 'md', className }: { product: Pick<MpProduct, 'image' | 'category' | 'brand'>; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const box = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-xl', lg: 'h-14 w-14 rounded-xl', xl: 'h-full w-full rounded-xl' }[size]
  if (product.image) return <img src={product.image} alt="" loading="lazy" className={cn('shrink-0 border border-border bg-white object-cover', box, className)} />
  const Icon = categoryIcon(product.category)
  return (
    <span className={cn('flex shrink-0 flex-col items-center justify-center gap-1 border border-border bg-gradient-to-b from-surface to-surface-muted text-text-subtle', box, className)}>
      <Icon className={size === 'xl' ? 'h-10 w-10' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} strokeWidth={1.5} />
      {size === 'xl' && <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">{product.brand}</span>}
    </span>
  )
}

export function PortalButton({ id, size = 'sm', label = 'Open Seller Dashboard' }: { id: ChannelId; size?: 'sm' | 'md'; label?: string }) {
  const c = channelById(id)
  return (
    <a href={c.portalUrl} target="_blank" rel="noopener noreferrer"
      className={cn('inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-border-strong bg-surface font-medium text-text hover:bg-surface-muted', size === 'sm' ? 'h-8 px-3 text-[12.5px]' : 'h-9 px-3.5 text-[13px]')}>
      {label} <ExternalLink className="h-3.5 w-3.5" />
    </a>
  )
}

/** Horizontal bars, one row per item. Colours come from data (marketplace brand colours) or the primary token. */
export function BarRows({ rows, format = formatCompact }: { rows: Array<{ label: ReactNode; value: number; color?: string; hint?: string }>; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={i} className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{format(r.value)}{r.hint && <span className="ml-1 font-normal text-text-subtle">{r.hint}</span>}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
            <div className={cn('h-full rounded-full', !r.color && 'bg-primary')} style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Stacked columns (e.g. revenue per month split by marketplace). */
export function StackedColumns({ data, series, format = formatCompact }: { data: Array<{ label: string; values: Record<string, number> }>; series: Array<{ key: string; label: string; color: string }>; format?: (n: number) => string }) {
  const totals = data.map((d) => series.reduce((s, x) => s + (d.values[x.key] ?? 0), 0))
  const max = Math.max(1, ...totals)
  return (
    <div>
      <div className="flex h-52 items-end gap-2 sm:gap-3" role="img" aria-label="Stacked chart">
        {data.map((d, i) => (
          <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="truncate text-[10.5px] font-semibold text-text-muted">{format(totals[i])}</span>
            <div className="flex w-full max-w-14 flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${Math.max(4, (totals[i] / max) * 80)}%` }} title={series.map((x) => `${x.label}: ${format(d.values[x.key] ?? 0)}`).join('\n')}>
              {series.map((x) => <div key={x.key} style={{ background: x.color, height: `${((d.values[x.key] ?? 0) / (totals[i] || 1)) * 100}%` }} />)}
            </div>
            <span className="truncate text-[10.5px] font-medium text-text-subtle">{d.label}</span>
          </div>
        ))}
      </div>
      <Legend items={series} />
    </div>
  )
}

export function Legend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-text-muted">
      {items.map((x) => <span key={x.label} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: x.color }} />{x.label}</span>)}
    </div>
  )
}

/** Ring split by marketplace, drawn with brand colours. */
export function Ring({ parts, center, sub }: { parts: Array<{ label: string; value: number; color: string }>; center: string; sub: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  const r = 15.9155
  let offset = 25
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 42 42" className="h-full w-full" role="img" aria-label={sub}>
          <circle cx="21" cy="21" r={r} fill="none" className="stroke-surface-muted" strokeWidth="5" />
          {parts.map((p) => {
            const share = (p.value / total) * 100
            const el = <circle key={p.label} cx="21" cy="21" r={r} fill="none" stroke={p.color} strokeWidth="5" strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={offset} />
            offset -= share
            return el
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[17px] font-bold tabular-nums">{center}</span>
          <span className="text-[10.5px] text-text-muted">{sub}</span>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="inline-flex items-center gap-2 text-text-muted"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.label}</span>
            <span className="font-semibold tabular-nums">{p.value.toLocaleString('en-IN')} <span className="font-normal text-text-subtle">({Math.round((p.value / total) * 100)}%)</span></span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Brand colour for charts; Blinkit's yellow is darkened slightly so it reads on white. */
export const chartColor = (id: ChannelId) => (id === 'blinkit' ? '#e0b000' : id === 'amazon' ? '#ff9900' : channelById(id).color)

/** Export = CSV preview with Copy (the artifact viewer blocks file downloads). */
export function useExport() {
  const [data, setData] = useState<{ title: string; rows: Array<Record<string, string | number>> } | null>(null)
  const notify = useToast()
  const csv = data ? toCsv(data.rows) : ''
  const modal = (
    <Modal open={!!data} onClose={() => setData(null)} title={data ? `Export — ${data.title}` : ''} size="xl"
      footer={<>
        <span className="mr-auto"><DemoTag>Sample report</DemoTag></span>
        <Button variant="outline" onClick={() => setData(null)}>Close</Button>
        <Button icon={<Copy className="h-4 w-4" />} onClick={() => navigator.clipboard?.writeText(csv).then(() => notify('CSV copied — paste it into Excel or Google Sheets'), () => notify('Copy blocked here — select the text and copy', 'error'))}>Copy CSV</Button>
      </>}>
      <p className="mb-2 text-[13px] text-text-muted">{data?.rows.length} rows of sample data. In the live app this downloads as .csv / .xlsx.</p>
      <pre className="max-h-[50vh] overflow-auto rounded-lg border border-border bg-surface-muted p-3 text-[11.5px] leading-relaxed">{csv}</pre>
    </Modal>
  )
  return { open: (title: string, rows: Array<Record<string, string | number>>) => setData({ title, rows }), modal }
}

export function toCsv(rows: Array<Record<string, string | number>>) {
  if (!rows.length) return ''
  const head = Object.keys(rows[0])
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
  return [head.join(','), ...rows.map((r) => head.map((h) => esc(r[h] ?? '')).join(','))].join('\n')
}

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
      {steps.map((s, i) => (
        <li key={s} className={cn('flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium', i < current ? 'border-success/30 bg-success-soft text-success' : i === current ? 'border-primary bg-primary-soft text-primary' : 'border-border text-text-subtle')}>
          <span className={cn('grid grid-cols-1 h-5 w-5 place-items-center rounded-full text-[11px] font-bold', i < current ? 'bg-success text-white' : i === current ? 'bg-primary text-white' : 'bg-surface-muted')}>{i < current ? <Check className="h-3 w-3" /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  )
}

export const relTime = (iso?: string) => {
  if (!iso) return '—'
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export const dt = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const dshort = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
