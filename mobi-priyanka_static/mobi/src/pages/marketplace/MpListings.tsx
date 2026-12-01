import { CheckCircle2, Eye, PauseCircle, PlayCircle, Send, Wand2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button, IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { cn, formatCurrency } from '../../lib/utils'
import { channelById, coreChannels, type ChannelId } from '../../marketplace/channels'
import { listingStatuses, mpCategories, type ListingStatus } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { ChannelMark, DemoTag, dt, listingTone, MpThumb, relTime, useExport } from '../../marketplace/ui'
import { ListingPreviewCard } from './MpCatalogue'

const PAGE = 15

const statusHelp: Record<ListingStatus, string> = {
  Draft: 'Prepared in MOBI, not sent for review yet.',
  'Ready for Review': 'Waiting for marketplace approval (simulated in this demo).',
  'Demo Listed': 'Approved and live — simulated, nothing is really on sale.',
  'Rejected (Sample)': 'Rejected by the marketplace — fix the content and resubmit.',
  Inactive: 'Paused by you or because stock ran out.',
}

export default function MpListings() {
  const { products, accounts, setListingStatus } = useMarketplace()
  // A listing can only go live (even as a demo) on a platform whose seller account is connected.
  const linked = (c: ChannelId) => accounts.find((a) => a.channel === c)?.status === 'Demo Connected'
  // /ecommerce/listings/amazon opens filtered to one platform (links from Platforms & Connections).
  const { channel: chParam } = useParams<{ channel?: string }>()
  const notify = useToast()
  const exp = useExport()
  const [q, setQ] = useState('')
  const [ch, setCh] = useState<'All' | ChannelId>(coreChannels.find((c) => c.id === chParam)?.id ?? 'All')
  useEffect(() => { setCh(coreChannels.find((c) => c.id === chParam)?.id ?? 'All'); setPage(1) }, [chParam])
  const [cat, setCat] = useState('All')
  const [st, setSt] = useState<'All' | ListingStatus>('All')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<{ productId: string; channel: ChannelId } | null>(null)

  const all = useMemo(() => products.flatMap((p) => coreChannels.filter((c) => p.listings[c.id]).map((c) => ({ p, c: c.id, l: p.listings[c.id]! }))), [products])
  const rows = all.filter(({ p, c, l }) => (ch === 'All' || c === ch) && (cat === 'All' || p.category === cat) && (st === 'All' || l.status === st) && (!q || `${p.name} ${p.sku} ${l.sellerSku}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.l.updatedAt.localeCompare(a.l.updatedAt))
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const count = (s: ListingStatus) => all.filter((x) => x.l.status === s && (ch === 'All' || x.c === ch)).length
  const act = (pid: string, c: ChannelId, s: ListingStatus, msg: string) => { setListingStatus(pid, c, s); notify(msg) }
  const viewed = view && products.find((p) => p.id === view.productId)

  return (
    <div className="space-y-4">
      <PageHeader title="Listings & Approval" subtitle="Every listing on every platform with its approval status. Submit drafts for review, fix rejected listings and pause or re-activate them." actions={<>
        <DemoTag />
        <Button variant="outline" onClick={() => exp.open('Marketplace listings', rows.map(({ p, c, l }) => ({ Product: p.name, SKU: l.sellerSku, Marketplace: channelById(c).name, Category: l.category, Price: l.price, Quantity: l.qty, Status: l.status, 'Last updated': dt(l.updatedAt) })))}>Export</Button>
        <Link to="/ecommerce/prepare" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-white"><Wand2 className="h-4 w-4" /> Prepare a listing</Link>
      </>} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {listingStatuses.map((s) => (
          <button key={s} type="button" aria-pressed={st === s} onClick={() => { setSt(st === s ? 'All' : s); setPage(1) }} className={cn('rounded-xl border p-3 text-left transition', st === s ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:border-border-strong')}>
            <Badge tone={listingTone[s]}>{s}</Badge>
            <p className="mt-2 text-[22px] font-semibold tabular-nums">{count(s)}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-text-muted">{statusHelp[s]}</p>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 lg:flex-row lg:items-center">
          <SearchInput className="lg:max-w-xs" placeholder="Search product or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {(['All', ...coreChannels.map((c) => c.id)] as Array<'All' | ChannelId>).map((c) => (
              <button key={c} type="button" aria-pressed={ch === c} onClick={() => { setCh(c); setPage(1) }} className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium', ch === c ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-muted')}>
                {c !== 'All' && <ChannelMark id={c} size="xs" />}{c === 'All' ? 'All marketplaces' : channelById(c).name}
              </button>
            ))}
          </div>
          <div className="flex gap-2 lg:ml-auto">
            <select aria-label="Category" className="field w-auto pr-8" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }}><option value="All">All categories</option>{mpCategories.map((c) => <option key={c}>{c}</option>)}</select>
            <select aria-label="Status" className="field w-auto pr-8" value={st} onChange={(e) => { setSt(e.target.value as ListingStatus | 'All'); setPage(1) }}><option value="All">All statuses</option>{listingStatuses.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Product</th><th className="px-3 py-2.5">Marketplace</th><th className="px-3 py-2.5 text-right">Selling price</th><th className="px-3 py-2.5 text-right">Available qty</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Last updated</th><th className="px-3 py-2.5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map(({ p, c, l }) => (
                <tr key={`${p.id}-${c}`} className="align-top hover:bg-surface-muted/60">
                  <td className="px-4 py-2.5"><span className="flex min-w-0 items-center gap-3"><MpThumb product={p} size="sm" /><span className="min-w-0"><span className="block max-w-[240px] truncate font-medium">{p.name}</span><span className="block font-mono text-[11.5px] text-text-muted">{l.sellerSku}</span></span></span></td>
                  <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2"><ChannelMark id={c} size="xs" />{channelById(c).name}</span><span className="block max-w-[200px] truncate text-[11.5px] text-text-subtle">{l.category}</span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(l.price)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{l.qty}</td>
                  <td className="px-3 py-2.5"><Badge tone={listingTone[l.status]}>{l.status}</Badge>{l.note && <span className="mt-1 block max-w-[220px] text-[11.5px] text-error">{l.note}</span>}</td>
                  <td className="px-3 py-2.5 text-text-muted" title={dt(l.updatedAt)}>{relTime(l.updatedAt)}</td>
                  <td className="px-3 py-2.5">
                    <span className="flex justify-end gap-1">
                      <IconButton label="Preview listing" onClick={() => setView({ productId: p.id, channel: c })}><Eye className="h-4 w-4" /></IconButton>
                      {l.status === 'Draft' && <IconButton label="Submit for review" onClick={() => act(p.id, c, 'Ready for Review', 'Sent for review (demo)')}><Send className="h-4 w-4" /></IconButton>}
                      {(l.status === 'Ready for Review' || l.status === 'Rejected (Sample)') && (linked(c)
                        ? <IconButton label="Mark Demo Listed" onClick={() => act(p.id, c, 'Demo Listed', `${p.name} demo listed on ${channelById(c).name}`)}><CheckCircle2 className="h-4 w-4" /></IconButton>
                        : <IconButton label={`Connect ${channelById(c).name} first to approve`} onClick={() => notify(`${channelById(c).name} is not connected, so this listing cannot go live. Connect it in Platforms & Connections.`, 'error')}><CheckCircle2 className="h-4 w-4 opacity-40" /></IconButton>)}
                      {l.status === 'Demo Listed' && <IconButton label="Deactivate" onClick={() => act(p.id, c, 'Inactive', 'Listing set to Inactive (demo)')}><PauseCircle className="h-4 w-4" /></IconButton>}
                      {l.status === 'Inactive' && <IconButton label="Reactivate" onClick={() => (linked(c) ? act(p.id, c, 'Demo Listed', 'Listing reactivated (demo)') : notify(`Connect ${channelById(c).name} first to reactivate this listing.`, 'error'))}><PlayCircle className="h-4 w-4" /></IconButton>}
                    </span>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-text-muted">No listings match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="listings" /></div>
      </Card>
      {viewed && view && (
        <Modal open onClose={() => setView(null)} title={`${channelById(view.channel).name} listing`} size="xl" footer={<><span className="mr-auto"><DemoTag>Preview only</DemoTag></span><Link to={`/ecommerce/prepare/${viewed.id}`} className="inline-flex h-9 items-center rounded-lg border border-border-strong px-3.5 text-[13px] font-medium">Edit in List Once</Link><Button onClick={() => setView(null)}>Close</Button></>}>
          <ListingPreviewCard product={viewed} ch={view.channel} price={viewed.listings[view.channel]?.price ?? viewed.price} />
        </Modal>
      )}
      {exp.modal}
    </div>
  )
}
