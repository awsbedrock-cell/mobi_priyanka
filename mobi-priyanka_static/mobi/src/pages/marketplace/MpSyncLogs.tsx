import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { cn } from '../../lib/utils'
import { inRange, ranges, type RangeKey } from '../../marketplace/analytics'
import { channelById, channels, type ChannelId } from '../../marketplace/channels'
import type { ActivityLog, SyncStatus } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { ChannelMark, DemoTag, dt, syncTone, useExport } from '../../marketplace/ui'

const PAGE = 15
const types = ['All', 'Product', 'Listing', 'Stock', 'Sync', 'Order', 'Price', 'Account', 'Settings']

export default function MpSyncLogs() {
  const { logs } = useMarketplace()
  const exp = useExport()
  const [q, setQ] = useState('')
  const [ch, setCh] = useState<'All' | ChannelId | 'mobi'>('All')
  const [st, setSt] = useState<'All' | SyncStatus>('All')
  const [type, setType] = useState('All')
  const [range, setRange] = useState<RangeKey>('30d')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<ActivityLog | null>(null)
  const rows = useMemo(() => logs.filter((l) => (ch === 'All' || l.channel === ch) && (st === 'All' || l.status === st) && (type === 'All' || l.ref === type) && inRange(l.at, range) && (!q || `${l.activity} ${l.description}`.toLowerCase().includes(q.toLowerCase()))), [logs, ch, st, type, range, q])
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const count = (s: SyncStatus) => rows.filter((l) => l.status === s).length
  const name = (c: ChannelId | 'mobi') => (c === 'mobi' ? 'MOBI' : channelById(c).name)

  return (
    <div className="space-y-4">
      <PageHeader title="Sync Logs & Errors" subtitle="Every listing, stock, price, order and connection event per platform. Failed events say what went wrong so you can fix the listing or connection." actions={<>
        <DemoTag />
        <Button variant="outline" onClick={() => exp.open('Activity log', rows.map((l) => ({ 'Date and time': dt(l.at), Marketplace: name(l.channel), Activity: l.activity, Status: l.status, Description: l.description })))}>Export</Button>
      </>} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(['Success', 'Failed', 'Pending', 'Info'] as SyncStatus[]).map((s) => (
          <button key={s} type="button" aria-pressed={st === s} onClick={() => { setSt(st === s ? 'All' : s); setPage(1) }} className={cn('rounded-xl border p-3 text-left', st === s ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:border-border-strong')}>
            <Badge tone={syncTone[s]}>{s}</Badge><p className="mt-2 text-[22px] font-semibold tabular-nums">{count(s)}</p>
          </button>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 lg:flex-row lg:items-center">
          <SearchInput className="lg:max-w-xs" placeholder="Search activity" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <select aria-label="Marketplace" className="field w-auto pr-8" value={ch} onChange={(e) => { setCh(e.target.value as ChannelId | 'mobi' | 'All'); setPage(1) }}><option value="All">All sources</option><option value="mobi">MOBI</option>{channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select aria-label="Type" className="field w-auto pr-8" value={type} onChange={(e) => { setType(e.target.value); setPage(1) }}>{types.map((t) => <option key={t} value={t}>{t === 'All' ? 'All activity types' : t}</option>)}</select>
            <select aria-label="Status" className="field w-auto pr-8" value={st} onChange={(e) => { setSt(e.target.value as SyncStatus | 'All'); setPage(1) }}><option value="All">All statuses</option>{(['Success', 'Failed', 'Pending', 'Info'] as SyncStatus[]).map((s) => <option key={s}>{s}</option>)}</select>
            <select aria-label="Date range" className="field w-auto pr-8" value={range} onChange={(e) => { setRange(e.target.value as RangeKey); setPage(1) }}>{ranges.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted"><tr><th className="px-4 py-2.5">Date and time</th><th className="px-3 py-2.5">Marketplace</th><th className="px-3 py-2.5">Activity</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Description</th></tr></thead>
            <tbody className="divide-y divide-border">
              {shown.map((l) => (
                <tr key={l.id} onClick={() => setOpen(l)} className="cursor-pointer hover:bg-surface-muted/60">
                  <td className="whitespace-nowrap px-4 py-2.5 text-text-muted">{dt(l.at)}</td>
                  <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2"><ChannelMark id={l.channel} size="xs" />{name(l.channel)}</span></td>
                  <td className="px-3 py-2.5 font-medium">{l.activity}</td>
                  <td className="px-3 py-2.5"><Badge tone={syncTone[l.status]}>{l.status}</Badge></td>
                  <td className="max-w-[360px] truncate px-3 py-2.5 text-text-muted">{l.description}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">No activity matches these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="events" /></div>
      </Card>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.activity ?? ''} size="md" footer={<><span className="mr-auto"><DemoTag /></span><Button onClick={() => setOpen(null)}>Close</Button></>}>
        {open && (
          <dl className="divide-y divide-border text-[13px]">
            {([['Date and time', dt(open.at)], ['Source', name(open.channel)], ['Type', open.ref ?? '—'], ['Status', open.status], ['Description', open.description], ['Event ID', open.id], ['Mode', 'Demo simulation — no request was sent to any marketplace']] as Array<[string, string]>).map(([k, v]) => <div key={k} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-[130px_minmax(0,1fr)]"><dt className="text-text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
          </dl>
        )}
      </Modal>
      {exp.modal}
    </div>
  )
}
