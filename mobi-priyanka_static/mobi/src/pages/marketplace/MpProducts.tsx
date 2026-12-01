import { Download, Eye, Pencil, Plus, Trash2, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button, IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { cn, formatCurrency } from '../../lib/utils'
import { coreChannels, type ChannelId } from '../../marketplace/channels'
import { mpCategories, type MpProduct } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { useStore } from '../../context/StoreContext'
import { fromShopProduct } from '../../marketplace/modules'
import { ChannelMark, DemoTag, listingTone, MpThumb, useExport } from '../../marketplace/ui'
import { ProductForm } from './ProductForm'

type Sort = 'name' | 'price-desc' | 'price-asc' | 'stock-asc' | 'margin-desc' | 'newest'
const PAGE = 10
export const margin = (p: Pick<MpProduct, 'price' | 'cost'>) => ((p.price - p.cost) / p.price) * 100

export default function MpProducts() {
  const { products, deleteProduct } = useMarketplace()
  const notify = useToast()
  const exp = useExport()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [brand, setBrand] = useState('All')
  const [sort, setSort] = useState<Sort>('name')
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState<MpProduct | 'new' | null>(null)
  const [view, setView] = useState<MpProduct | null>(null)
  const [del, setDel] = useState<MpProduct | null>(null)
  const [importing, setImporting] = useState(false)
  const brands = [...new Set(products.map((p) => p.brand))].sort()

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const list = products.filter((p) => (cat === 'All' || p.category === cat) && (brand === 'All' || p.brand === brand) && (!t || [p.name, p.sku, p.brand, p.model, p.ean, ...p.imeis].some((f) => f.toLowerCase().includes(t))))
    const by: Record<Sort, (a: MpProduct, b: MpProduct) => number> = {
      name: (a, b) => a.name.localeCompare(b.name), 'price-desc': (a, b) => b.price - a.price, 'price-asc': (a, b) => a.price - b.price,
      'stock-asc': (a, b) => a.stock - b.stock, 'margin-desc': (a, b) => margin(b) - margin(a), newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    }
    return [...list].sort(by[sort])
  }, [products, q, cat, brand, sort])
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const reset = () => setPage(1)

  return (
    <div className="space-y-4">
      <PageHeader title="Products to List" subtitle="Products from your MOBI catalogue that you want to sell online. Bring them in from MOBI Products, add marketplace details (specs, MRP, IMEI), then prepare listings." actions={<>
        <DemoTag />
        <Button variant="outline" onClick={() => exp.open('Marketplace catalogue', rows.map((p) => ({ Name: p.name, SKU: p.sku, Brand: p.brand, Model: p.model, Category: p.category, EAN: p.ean, 'Purchase price': p.cost, 'Selling price': p.price, MRP: p.mrp, Stock: p.stock })))}>Export</Button>
        <Button variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit('new')} title="Create a product only for online selling">Create new</Button>
        <Button icon={<Download className="h-4 w-4" />} onClick={() => setImporting(true)}>Add from MOBI Products</Button>
      </>} />

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {['All', ...mpCategories].map((c) => {
          const n = c === 'All' ? products.length : products.filter((p) => p.category === c).length
          return <button key={c} type="button" aria-pressed={cat === c} onClick={() => { setCat(c); reset() }} className={cn('shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] font-medium', cat === c ? 'border-primary bg-primary text-white' : 'border-border bg-surface text-text-muted hover:text-text')}>{c === 'All' ? 'All categories' : c} <span className="opacity-70">{n}</span></button>
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 md:flex-row md:items-center">
          <SearchInput className="md:max-w-sm" placeholder="Search name, SKU, brand, EAN or IMEI" value={q} onChange={(e) => { setQ(e.target.value); reset() }} />
          <div className="flex flex-wrap gap-2 md:ml-auto">
            <select aria-label="Brand" className="field w-auto pr-8" value={brand} onChange={(e) => { setBrand(e.target.value); reset() }}><option value="All">All brands</option>{brands.map((b) => <option key={b}>{b}</option>)}</select>
            <select aria-label="Sort" className="field w-auto pr-8" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="name">Name A–Z</option><option value="newest">Newest first</option><option value="price-desc">Price: high to low</option><option value="price-asc">Price: low to high</option><option value="stock-asc">Stock: low first</option><option value="margin-desc">Margin: high first</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13px]">
            <thead className="bg-surface-muted text-left text-[11.5px] uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Product</th><th className="px-3 py-2.5">Category</th><th className="px-3 py-2.5 text-right">Cost</th><th className="px-3 py-2.5 text-right">Price / MRP</th><th className="px-3 py-2.5 text-right">Margin</th><th className="px-3 py-2.5 text-right">Stock</th><th className="px-3 py-2.5">Marketplaces</th><th className="px-3 py-2.5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((p) => (
                <tr key={p.id} className="hover:bg-surface-muted/60">
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => setView(p)} className="flex min-w-0 items-center gap-3 text-left">
                      <MpThumb product={p} />
                      <span className="min-w-0"><span className="block max-w-[260px] truncate font-medium">{p.name}</span><span className="block text-[11.5px] text-text-muted">{p.brand} · <span className="font-mono">{p.sku}</span>{p.imeiTracked && ' · IMEI'}</span></span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-text-muted">{p.category}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-text-muted">{formatCurrency(p.cost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums"><span className="font-semibold">{formatCurrency(p.price)}</span><span className="block text-[11.5px] text-text-subtle line-through">{p.mrp > p.price ? formatCurrency(p.mrp) : ''}</span></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{margin(p).toFixed(1)}%</td>
                  <td className="px-3 py-2.5 text-right"><Badge tone={p.stock === 0 ? 'error' : p.stock <= p.reorder ? 'warning' : 'success'} dot={false}>{p.stock}</Badge></td>
                  <td className="px-3 py-2.5"><span className="flex gap-1">{coreChannels.map((c) => { const l = p.listings[c.id]; return <span key={c.id} title={`${c.name}: ${l?.status ?? 'Not prepared'}`} className={cn(!l && 'opacity-20', l && l.status !== 'Demo Listed' && 'opacity-60')}><ChannelMark id={c.id} size="xs" /></span> })}</span></td>
                  <td className="px-3 py-2.5">
                    <span className="flex justify-end gap-1">
                      <IconButton label={`View ${p.name}`} onClick={() => setView(p)}><Eye className="h-4 w-4" /></IconButton>
                      <IconButton label={`Edit ${p.name}`} onClick={() => setEdit(p)}><Pencil className="h-4 w-4" /></IconButton>
                      <IconButton label={`Delete ${p.name}`} tone="danger" onClick={() => setDel(p)}><Trash2 className="h-4 w-4" /></IconButton>
                    </span>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-text-muted">No products match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-3"><Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} noun="products" /></div>
      </Card>

      {importing && <ImportModal onClose={() => setImporting(false)} />}
      {edit && <ProductForm product={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} onSaved={(p) => notify(`${p.name} saved (demo)`)} />}
      {view && <ProductDetail product={products.find((p) => p.id === view.id) ?? view} onClose={() => setView(null)} onEdit={() => { setEdit(view); setView(null) }} />}
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete product?" size="md" footer={<><Button variant="outline" onClick={() => setDel(null)}>Cancel</Button><Button variant="danger" onClick={() => { deleteProduct(del!.id); notify(`${del!.name} deleted (demo)`); setDel(null) }}>Delete</Button></>}>
        <p className="text-[13.5px]">This removes <b>{del?.name}</b> and its prepared marketplace listings from the demo catalogue. "Reset demo" brings sample data back.</p>
      </Modal>
      {exp.modal}
    </div>
  )
}

export function ProductDetail({ product: p, onClose, onEdit }: { product: MpProduct; onClose: () => void; onEdit?: () => void }) {
  const navigate = useNavigate()
  return (
    <Modal open onClose={onClose} title={p.name} size="xl" footer={<>
      <span className="mr-auto"><DemoTag /></span>
      {onEdit && <Button variant="outline" icon={<Pencil className="h-4 w-4" />} onClick={onEdit}>Edit</Button>}
      <Button icon={<Wand2 className="h-4 w-4" />} onClick={() => navigate(`/ecommerce/prepare/${p.id}`)}>Prepare marketplace listings</Button>
    </>}>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="aspect-square"><MpThumb product={p} size="xl" /></div>
        <div className="min-w-0 space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-3">
            {([['Brand', p.brand], ['Model', p.model], ['Category', p.category], ['SKU', p.sku], ['EAN', p.ean || '—'], ['IMEI', p.imeiTracked ? `Tracked · ${p.imeis.length} recorded` : 'Not tracked'], ['Purchase price', formatCurrency(p.cost)], ['Selling price', formatCurrency(p.price)], ['MRP', formatCurrency(p.mrp)], ['Margin', `${margin(p).toFixed(1)}%`], ['Stock', `${p.stock} (${p.reserved} reserved)`], ['Reorder at', String(p.reorder)]] as Array<[string, string]>).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[11.5px] text-text-subtle">{k}</dt><dd className="truncate font-medium">{v}</dd></div>)}
          </dl>
          <p className="text-[13.5px] text-text-muted">{p.description}</p>
          {p.specs.length > 0 && <div><p className="mb-1 text-[13px] font-semibold">Specifications</p><table className="w-full text-[12.5px]"><tbody>{p.specs.map(([k, v]) => <tr key={k} className="border-b border-border"><td className="w-36 py-1.5 text-text-muted">{k}</td><td className="py-1.5">{v}</td></tr>)}</tbody></table></div>}
          {p.imeis.length > 0 && <div><p className="mb-1 text-[13px] font-semibold">IMEI numbers on record (sample)</p><p className="flex flex-wrap gap-1.5">{p.imeis.map((x) => <span key={x} className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[12px]">{x}</span>)}</p></div>}
          <div>
            <p className="mb-1 text-[13px] font-semibold">Marketplace listings</p>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {coreChannels.map((c) => {
                const l = p.listings[c.id as ChannelId]
                return <li key={c.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-[13px]"><ChannelMark id={c.id} size="xs" /><span className="w-20 font-medium">{c.name}</span>{l ? <><Badge tone={listingTone[l.status]}>{l.status}</Badge><span className="tabular-nums">{formatCurrency(l.price)}</span><span className="text-text-muted">{l.qty} allocated</span><span className="min-w-0 flex-1 truncate text-right text-[11.5px] text-text-subtle">{l.category}</span></> : <span className="text-text-muted">Not prepared · <Link to={`/ecommerce/prepare/${p.id}`} className="text-primary">prepare</Link></span>}</li>
              })}
            </ul>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/** Step 1 → 3 bridge: bring products from the shop catalogue (MOBI Products) into the online-selling list. */
function ImportModal({ onClose }: { onClose: () => void }) {
  const { products: shop } = useStore()
  const { products, upsertProduct } = useMarketplace()
  const notify = useToast()
  const navigate = useNavigate()
  const [picked, setPicked] = useState<string[]>([])
  const [q, setQ] = useState('')
  const inList = (sku: string) => products.some((p) => p.sku.toLowerCase() === sku.toLowerCase())
  const rows = shop.filter((p) => !q || `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q.toLowerCase()))
  const available = rows.filter((p) => !inList(p.sku))
  const add = () => {
    const ids = products.map((p) => p.id)
    const made = shop.filter((p) => picked.includes(p.id) && !inList(p.sku)).map((p) => { const m = fromShopProduct(p, ids); ids.push(m.id); return m })
    made.forEach((m) => upsertProduct(m, true))
    notify(`${made.length} product${made.length === 1 ? '' : 's'} added to Products to List`)
    onClose()
    if (made.length === 1) navigate(`/ecommerce/prepare/${made[0].id}`)
  }
  return (
    <Modal open onClose={onClose} title="Add from MOBI Products" size="lg" footer={<>
      <span className="mr-auto text-[12.5px] text-text-muted">{picked.length} selected</span>
      <Button variant="outline" onClick={onClose}>Cancel</Button>
      <Button disabled={!picked.length} onClick={add}>Add {picked.length || ''} to Products to List</Button>
    </>}>
      <p className="mb-3 text-[13px] text-text-muted">These come from your shop catalogue (<Link to="/products" className="font-semibold text-primary hover:underline">Products</Link>). Name, brand, SKU, barcode, price, cost, stock and photo are copied; you can add marketplace specs after. Products already in the list are marked.</p>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput className="sm:max-w-xs" placeholder="Search shop products" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="text-[12.5px] font-semibold text-primary sm:ml-auto" onClick={() => setPicked(picked.length === available.length ? [] : available.map((p) => p.id))}>{picked.length === available.length && available.length ? 'Clear selection' : `Select all not yet listed (${available.length})`}</button>
      </div>
      <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
        {rows.map((p) => {
          const already = inList(p.sku)
          const on = picked.includes(p.id)
          return (
            <li key={p.id}>
              <label className={cn('flex cursor-pointer items-center gap-3 px-3 py-2.5 text-[13px]', already && 'cursor-default opacity-60')}>
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" disabled={already} checked={on} onChange={() => setPicked((x) => (on ? x.filter((i) => i !== p.id) : [...x, p.id]))} aria-label={`Select ${p.name}`} />
                {p.image ? <img src={p.image} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-surface-muted object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-lg bg-surface-muted" />}
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block font-mono text-[11.5px] text-text-muted">{p.sku} · {p.stock} in stock</span></span>
                <span className="shrink-0 text-right tabular-nums">{formatCurrency(p.price)}</span>
                {already && <Badge tone="success">In list</Badge>}
              </label>
            </li>
          )
        })}
        {rows.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-text-muted">No shop products match.</li>}
      </ul>
    </Modal>
  )
}
