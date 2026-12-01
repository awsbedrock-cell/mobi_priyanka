import { ArrowUpDown, Download, Ellipsis, FileUp, LayoutGrid, LayoutList, Pencil, Plus, SlidersHorizontal, Tag, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PlatformLogo } from '../components/ecommerce/PlatformLogo'
import { ProductFormModal } from '../components/products/ProductFormModal'
import { ProductThumb } from '../components/products/ProductThumb'
import { Badge } from '../components/ui/Badge'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Dropdown, DropdownItem } from '../components/ui/Dropdown'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { useToast } from '../components/ui/Toast'
import { stockStatus, useStore } from '../context/StoreContext'
import type { Product, StockStatus } from '../data/types'
import { hsnCodes } from '../lib/gst'
import { categoryBoxes } from '../lib/categoryBoxes'
import { cn, downloadCsv, formatCurrency } from '../lib/utils'

const PAGE_SIZE = 20
type View = 'All' | StockStatus
const views: View[] = ['All', 'In Stock', 'Low Stock', 'Out of Stock']
const sorts = { 'Name A–Z': (a: Product, b: Product) => a.name.localeCompare(b.name), 'Price: high to low': (a: Product, b: Product) => b.price - a.price, 'Price: low to high': (a: Product, b: Product) => a.price - b.price, 'Stock: low first': (a: Product, b: Product) => a.stock - b.stock, 'Margin: high first': (a: Product, b: Product) => margin(b) - margin(a) }
type Sort = keyof typeof sorts
const margin = (p: Product) => Math.round(((p.price - p.cost) / p.price) * 100)
const stockTone: Record<StockStatus, string> = { 'In Stock': 'text-text', 'Low Stock': 'text-warning', 'Out of Stock': 'text-error' }

function Photo({ product, className }: { product: Product; className?: string }) {
  return (
    <span className={cn('block overflow-hidden rounded-lg border border-border bg-[#f4f3f7]', className)}>
      {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <ProductThumb category={product.category} size="xl" className="!rounded-none !border-0 !bg-transparent [&>span]:hidden" />}
    </span>
  )
}

function Channels({ product }: { product: Product }) {
  const shown = product.platforms.slice(0, 4)
  return (
    <span className="flex items-center -space-x-1">
      {shown.map((id) => <PlatformLogo key={id} id={id} size="xs" className="ring-2 ring-surface" />)}
      {product.platforms.length > 4 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-bg-subtle px-1 text-[10px] font-semibold text-text-muted ring-2 ring-surface">+{product.platforms.length - 4}</span>}
    </span>
  )
}

export default function Products() {
  const { products, deleteProduct } = useStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [view, setView] = useState<View>('All')
  const { slug } = useParams()
  const activeBox = categoryBoxes.find((b) => b.slug && b.slug === slug) ?? categoryBoxes[0]
  const category = activeBox.slug || 'All'
  const setCategory = (c: string) => navigate(c && c !== 'All' ? `/products/category/${c}` : '/products')
  const [brand, setBrand] = useState('All')
  const [brandQuery, setBrandQuery] = useState('')
  const pickCategory = (c: string) => { setCategory(c); setBrand('All'); setPage(1); setSelected([]) }
  const [sort, setSort] = useState<Sort>('Price: high to low')
  const [layout, setLayout] = useState<'table' | 'grid'>(() => {
    try { return (localStorage.getItem('mobi-products-layout') as 'table') || 'grid' } catch { return 'grid' }
  })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [editing, setEditing] = useState<Product | null>(null)
  const [detail, setDetail] = useState<Product | null>(null)
  const [removing, setRemoving] = useState<Product[] | null>(null)

  const brands = [...new Set(products.map((p) => p.brand))].sort()
  const inCategory = products.filter(activeBox.test)
  const brandCounts = [...new Set(inCategory.map((p) => p.brand))].sort().map((name) => ({ name, count: inCategory.filter((p) => p.brand === name).length }))
  const counts = Object.fromEntries(views.map((v) => [v, v === 'All' ? inCategory.length : inCategory.filter((p) => stockStatus(p) === v).length])) as Record<View, number>

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products
      .filter((p) => (view === 'All' || stockStatus(p) === view) && activeBox.test(p) && (brand === 'All' || p.brand === brand) && (!term || [p.name, p.sku, p.barcode, p.brand].some((f) => f.toLowerCase().includes(term))))
      .sort(sorts[sort])
  }, [products, query, view, activeBox, brand, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const allOnPage = rows.length > 0 && rows.every((r) => selected.includes(r.id))
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const setLayoutSaved = (value: 'table' | 'grid') => {
    setLayout(value)
    try { localStorage.setItem('mobi-products-layout', value) } catch { /* storage blocked */ }
  }
  const filtersOn = category !== 'All' || brand !== 'All' || view !== 'All' || query

  const exportRows = (list: Product[]) => {
    downloadCsv('mobi-products.csv', list.map((p) => ({ Name: p.name, Brand: p.brand, SKU: p.sku, Barcode: p.barcode, Category: p.category, Price: p.price, Cost: p.cost, Stock: p.stock })))
    notify(`${list.length} products exported`)
  }

  const live = detail ? products.find((p) => p.id === detail.id) ?? null : null

  return (
    <>
      <div className="mb-3 flex flex-col gap-2.5 rounded-xl bg-surface px-3.5 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-bold leading-tight sm:text-[18px]"><span aria-hidden className="h-4 w-1 rounded-full bg-primary" />{category === 'All' ? 'Products' : activeBox.label} <span className="text-[15px] font-medium text-text-subtle tabular-nums">{inCategory.length}</span></h1>
          <p className="mt-0.5 text-[12.5px] text-text-muted">Your catalogue across the shop, your online store and marketplaces.</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => exportRows(filtered)}>Export</Button>
          <Dropdown
            trigger={({ toggle: t, open }) => <Button variant="outline" onClick={t} aria-expanded={open} iconRight={<Ellipsis className="h-4 w-4" />}>More</Button>}
          >
            {(close) => (
              <>
                <DropdownItem icon={<FileUp className="h-4 w-4" />} onClick={() => { navigate('/products/import-export'); close() }}>Import products</DropdownItem>
                <DropdownItem icon={<LayoutGrid className="h-4 w-4" />} onClick={() => { navigate('/products/categories'); close() }}>Categories</DropdownItem>
                <DropdownItem icon={<Tag className="h-4 w-4" />} onClick={() => { navigate('/products/brands'); close() }}>Brands</DropdownItem>
              </>
            )}
          </Dropdown>
          <Link to="/products/add"><Button icon={<Plus className="h-4 w-4" />}>Add product</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Shop by: filters on the side */}
        <Card className="hidden overflow-hidden lg:sticky lg:top-4 lg:block">
          <p className="bg-primary px-4 py-2.5 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-white">Shop by</p>
          <div className="space-y-4 p-4">
            <div>
              <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-text-subtle">Category</p>
              <ul className="space-y-0.5">
                {categoryBoxes.map((b) => {
                  const n = products.filter(b.test).length
                  return (
                    <li key={b.label}>
                      <button type="button" aria-pressed={activeBox === b} onClick={() => pickCategory(b.slug)} className={cn('flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition', activeBox === b ? 'bg-primary-soft font-semibold text-primary' : 'text-text hover:bg-surface-muted')}>
                        <span className="truncate">{b.label}</span><span className="text-[11.5px] text-text-subtle tabular-nums">{n}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="border-t border-border pt-4">
              <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-text-subtle">Availability</p>
              <ul className="space-y-0.5">
                {views.map((v) => (
                  <li key={v}>
                    <button type="button" aria-pressed={view === v} onClick={() => { setView(v); setPage(1) }} className={cn('flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition', view === v ? 'bg-primary-soft font-semibold text-primary' : 'text-text hover:bg-surface-muted')}>
                      <span>{v === 'All' ? 'All' : v}</span><span className="text-[11.5px] text-text-subtle tabular-nums">{counts[v]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-border pt-4">
              <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-text-subtle">Brand</p>
              <input type="search" className="field h-8 text-[12.5px]" placeholder="Type brand here" aria-label="Search brands" value={brandQuery} onChange={(e) => setBrandQuery(e.target.value)} />
              <ul className="scroll-thin mt-1.5 max-h-56 space-y-0.5 overflow-y-auto">
                {[{ name: 'All', count: inCategory.length }, ...brandCounts].filter((b) => !brandQuery.trim() || b.name.toLowerCase().includes(brandQuery.trim().toLowerCase())).map((b) => (
                  <li key={b.name}>
                    <button type="button" aria-pressed={brand === b.name} onClick={() => { setBrand(b.name); setPage(1) }} className={cn('flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition', brand === b.name ? 'bg-primary-soft font-semibold text-primary' : 'text-text hover:bg-surface-muted')}>
                      <span className="truncate">{b.name === 'All' ? 'All brands' : b.name}</span><span className="text-[11.5px] text-text-subtle tabular-nums">{b.count}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

      <Card className="min-w-0 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-2 border-b border-border p-3 xl:flex-row xl:items-center">
          <p className="shrink-0 text-[13px] text-text-muted xl:mr-2"><span className="font-semibold text-text">Items {filtered.length ? `${(current - 1) * PAGE_SIZE + 1}–${Math.min(current * PAGE_SIZE, filtered.length)}` : '0'}</span> of {filtered.length}</p>
          <div className="relative flex-1">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input type="search" className="field pl-9" value={query} onChange={(e) => { setParams(e.target.value ? { q: e.target.value } : {}, { replace: true }); setPage(1) }} placeholder="Filter by name, brand, SKU or barcode" aria-label="Search products" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Category" className="field h-9 w-auto pr-8 lg:hidden" value={activeBox.slug} onChange={(e) => pickCategory(e.target.value)}>
              {categoryBoxes.map((b) => <option key={b.label} value={b.slug}>{b.slug ? b.label : 'All categories'} ({products.filter(b.test).length})</option>)}
            </select>
            <select aria-label="Brand" className="field h-9 w-auto pr-8 lg:hidden" value={brand} onChange={(e) => { setBrand(e.target.value); setPage(1) }}>
              {[{ name: 'All', count: inCategory.length }, ...brandCounts].map((b) => <option key={b.name} value={b.name}>{b.name === 'All' ? 'All brands' : b.name} ({b.count})</option>)}
            </select>
            <select aria-label="Availability" className="field h-9 w-auto pr-8 lg:hidden" value={view} onChange={(e) => { setView(e.target.value as View); setPage(1) }}>
              {views.map((v) => <option key={v} value={v}>{v === 'All' ? 'All stock' : v} ({counts[v]})</option>)}
            </select>
            <label className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
              <select aria-label="Sort" className="field h-9 w-auto pl-8 pr-8" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                {Object.keys(sorts).map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <div className="inline-flex rounded-lg border border-border-strong p-0.5" role="group" aria-label="Layout">
              <button type="button" aria-pressed={layout === 'table'} onClick={() => setLayoutSaved('table')} className={cn('inline-flex h-7 w-8 items-center justify-center rounded-md', layout === 'table' ? 'bg-bg-subtle text-text' : 'text-text-subtle hover:text-text')} aria-label="Table view"><LayoutList className="h-4 w-4" /></button>
              <button type="button" aria-pressed={layout === 'grid'} onClick={() => setLayoutSaved('grid')} className={cn('inline-flex h-7 w-8 items-center justify-center rounded-md', layout === 'grid' ? 'bg-bg-subtle text-text' : 'text-text-subtle hover:text-text')} aria-label="Grid view"><LayoutGrid className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
        {filtersOn && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2">
            {query && <span className="inline-flex items-center gap-1 rounded-md bg-bg-subtle px-2 py-1 text-[12px]">“{query}”<button type="button" aria-label="Clear search" onClick={() => setParams({}, { replace: true })}><X className="h-3 w-3" /></button></span>}
            {category !== 'All' && <span className="inline-flex items-center gap-1 rounded-md bg-bg-subtle px-2 py-1 text-[12px]">Category: {activeBox.label}<button type="button" aria-label="Clear category" onClick={() => setCategory('All')}><X className="h-3 w-3" /></button></span>}
            {view !== 'All' && <span className="inline-flex items-center gap-1 rounded-md bg-bg-subtle px-2 py-1 text-[12px]">{view}<button type="button" aria-label="Clear availability" onClick={() => setView('All')}><X className="h-3 w-3" /></button></span>}
            {brand !== 'All' && <span className="inline-flex items-center gap-1 rounded-md bg-bg-subtle px-2 py-1 text-[12px]">Brand: {brand}<button type="button" aria-label="Clear brand" onClick={() => setBrand('All')}><X className="h-3 w-3" /></button></span>}
            <button type="button" className="ml-1 text-[12px] font-medium text-primary hover:underline" onClick={() => { setBrand('All'); setView('All'); setParams({}, { replace: true }); setCategory('All') }}>Clear all</button>
            <span className="ml-auto text-[12px] text-text-subtle">{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
          </div>
        )}

        {selected.length > 0 && (
          <div className="flex items-center gap-2 border-b border-border bg-primary-soft/60 px-4 py-2 text-[13px]">
            <span className="font-semibold">{selected.length} selected</span>
            <button type="button" className="text-primary hover:underline" onClick={() => setSelected([])}>Clear</button>
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="outline" icon={<Download className="h-3.5 w-3.5" />} onClick={() => exportRows(products.filter((p) => selected.includes(p.id)))}>Export</Button>
              <Button size="sm" variant="outline" className="!text-error" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setRemoving(products.filter((p) => selected.includes(p.id)))}>Delete</Button>
            </div>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-[15px] font-semibold">No products found</p>
            <p className="mt-1 text-[13px] text-text-muted">Try another search or clear the filters.</p>
          </div>
        ) : layout === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[13px]">
              <thead>
                <tr className="bg-surface-muted text-left text-[12px] text-text-muted">
                  <th className="w-10 py-2.5 pl-4"><input type="checkbox" className="h-4 w-4 cursor-pointer rounded accent-[rgb(var(--color-primary))]" aria-label="Select all on this page" checked={allOnPage} onChange={() => setSelected((s) => (allOnPage ? s.filter((id) => !rows.some((r) => r.id === id)) : [...new Set([...s, ...rows.map((r) => r.id)])]))} /></th>
                  <th className="py-2.5 pl-2 pr-3 font-medium">Product</th>
                  <th className="px-3 py-2.5 font-medium">Inventory</th>
                  <th className="hidden px-3 py-2.5 font-medium xl:table-cell">Category</th>
                  <th className="px-3 py-2.5 font-medium">Sales channels</th>
                  <th className="hidden px-3 py-2.5 text-right font-medium lg:table-cell">Margin</th>
                  <th className="px-3 py-2.5 text-right font-medium">Price</th>
                  <th className="w-20 py-2.5 pr-4" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const status = stockStatus(p)
                  return (
                    <tr key={p.id} onClick={() => setDetail(p)} className={cn('group cursor-pointer border-t border-border transition-colors hover:bg-surface-muted', selected.includes(p.id) && 'bg-primary-soft/40')}>
                      <td className="py-2.5 pl-4" onClick={(e) => e.stopPropagation()}><input type="checkbox" className="h-4 w-4 cursor-pointer rounded accent-[rgb(var(--color-primary))]" aria-label={`Select ${p.name}`} checked={selected.includes(p.id)} onChange={() => toggle(p.id)} /></td>
                      <td className="py-2.5 pl-2 pr-3">
                        <div className="flex items-center gap-3">
                          <Photo product={p} className="h-10 w-8 shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-text group-hover:text-primary">{p.name}</p>
                            <p className="truncate text-[12px] text-text-muted">{p.brand} · <span className="font-mono text-[11.5px]">{p.sku}</span></p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <p className={cn('font-medium tabular-nums', stockTone[status])}>{p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}</p>
                        <p className="text-[12px] text-text-subtle">{p.reserved > 0 ? `${p.reserved} reserved` : status === 'Low Stock' ? `Reorder at ${p.reorderLevel}` : 'Available'}</p>
                      </td>
                      <td className="hidden px-3 py-2.5 text-text-muted xl:table-cell">{p.category}</td>
                      <td className="px-3 py-2.5"><Channels product={p} /></td>
                      <td className="hidden px-3 py-2.5 text-right tabular-nums text-text-muted lg:table-cell">{margin(p)}%</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(p.price)}</td>
                      <td className="py-2.5 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <span className="inline-flex opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <IconButton label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconButton>
                          <IconButton label={`Delete ${p.name}`} tone="danger" onClick={() => setRemoving([p])}><Trash2 className="h-4 w-4" /></IconButton>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] sm:gap-2.5 sm:p-2.5">
            {rows.map((p) => {
              const status = stockStatus(p)
              return (
                <article key={p.id} className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface transition hover:border-border-strong hover:shadow-[0_10px_22px_-16px_rgb(22_17_34/0.4)]">
                  <button type="button" onClick={() => setDetail(p)} className="relative block aspect-[4/3] overflow-hidden bg-[#f4f3f7]" aria-label={`View ${p.name}`}>
                    {p.image ? <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <ProductThumb category={p.category} brand={p.brand} size="lg" className="!h-full !w-full !rounded-none !border-0 !bg-transparent" />}
                    {status !== 'In Stock' && <Badge tone={status === 'Out of Stock' ? 'error' : 'warning'} className="absolute left-1.5 top-1.5 !px-1.5 !py-0 text-[10.5px] shadow-sm">{status}</Badge>}
                  </button>
                  <div className="flex flex-1 flex-col px-2.5 pb-2 pt-1.5">
                    <span className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-text-subtle">{p.brand}</span>
                    <button type="button" onClick={() => setDetail(p)} className="line-clamp-2 text-left text-[12.5px] font-medium leading-[1.05rem] hover:text-primary">{p.name}</button>
                    <span className="mt-auto flex items-center justify-between gap-1 pt-1.5">
                      <span className="text-[13.5px] font-semibold tabular-nums">{formatCurrency(p.price)}</span>
                      <IconButton label={`Edit ${p.name}`} onClick={() => setEditing(p)} className="!h-7 !w-7"><Pencil className="h-3.5 w-3.5" /></IconButton>
                    </span>
                    <span className={cn('text-[11.5px]', status === 'In Stock' ? 'text-text-muted' : stockTone[status])}>{p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`} · {margin(p)}%</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
        <div className="border-t border-border">
          <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="products" />
        </div>
      </Card>
      </div>

      {/* Product detail drawer */}
      {live && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-overlay/30 backdrop-blur-[2px]" onClick={() => setDetail(null)} aria-hidden />
          <aside role="dialog" aria-modal="true" aria-label={live.name} className="relative flex h-full w-full max-w-[460px] flex-col bg-surface shadow-pop">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <p className="text-[13px] font-medium text-text-muted">Product</p>
              <IconButton label="Close" onClick={() => setDetail(null)}><X className="h-5 w-5" /></IconButton>
            </div>
            <div className="scroll-thin flex-1 overflow-y-auto">
              <div className="bg-[#f4f3f7] p-6">
                <div className="mx-auto aspect-[4/5] max-w-[300px] overflow-hidden rounded-xl shadow-[0_12px_32px_-16px_rgb(22_17_34/0.35)]">
                  {live.image ? <img src={live.image} alt={live.name} className="h-full w-full object-cover" /> : <ProductThumb category={live.category} brand={live.brand} size="xl" className="!border-0 !bg-transparent" />}
                </div>
              </div>
              <div className="space-y-5 p-5">
                <div>
                  <p className="eyebrow">{live.brand} · {live.category}</p>
                  <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{live.name}</h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">{live.description}</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[['Price', formatCurrency(live.price)], ['Cost', formatCurrency(live.cost)], ['Margin', `${margin(live)}%`]].map(([k, v]) => (
                    <div key={k} className="rounded-lg border border-border p-3"><p className="text-[11.5px] text-text-muted">{k}</p><p className="mt-0.5 text-[15px] font-semibold tabular-nums">{v}</p></div>
                  ))}
                </div>
                <div className="rounded-xl border border-border">
                  <div className="flex items-center justify-between border-b border-border px-4 py-2.5"><p className="text-[13px] font-semibold">Inventory</p><Badge tone={stockStatus(live) === 'In Stock' ? 'success' : stockStatus(live) === 'Low Stock' ? 'warning' : 'error'}>{stockStatus(live)}</Badge></div>
                  <dl className="grid grid-cols-3 divide-x divide-border text-center">
                    <div className="p-3"><dt className="text-[11.5px] text-text-muted">On hand</dt><dd className="text-[17px] font-semibold tabular-nums">{live.stock}</dd></div>
                    <div className="p-3"><dt className="text-[11.5px] text-text-muted">Reserved</dt><dd className="text-[17px] font-semibold tabular-nums">{live.reserved}</dd></div>
                    <div className="p-3"><dt className="text-[11.5px] text-text-muted">Reorder at</dt><dd className="text-[17px] font-semibold tabular-nums">{live.reorderLevel}</dd></div>
                  </dl>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                  <dt className="text-text-muted">SKU</dt><dd className="font-mono">{live.sku}</dd>
                  <dt className="text-text-muted">Barcode (EAN)</dt><dd className="font-mono">{live.barcode}</dd>
                  <dt className="text-text-muted">HSN (GST 18%)</dt><dd className="font-mono">{hsnCodes[live.category]}</dd>
                  <dt className="text-text-muted">Sales channels</dt><dd><Channels product={live} /></dd>
                </dl>
              </div>
            </div>
            <div className="flex gap-2 border-t border-border bg-surface-muted px-5 py-3">
              <Button variant="outline" className="!text-error" icon={<Trash2 className="h-4 w-4" />} onClick={() => setRemoving([live])}>Delete</Button>
              <Button variant="outline" className="ml-auto" onClick={() => navigate('/inventory')}>Adjust stock</Button>
              <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(live)}>Edit</Button>
            </div>
          </aside>
        </div>
      )}

      {editing && <ProductFormModal product={editing} onClose={() => setEditing(null)} />}

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={removing && removing.length > 1 ? `Delete ${removing.length} products?` : 'Delete product?'}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setRemoving(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                removing?.forEach((p) => deleteProduct(p.id))
                notify(removing && removing.length > 1 ? `${removing.length} products deleted` : `${removing?.[0]?.name} deleted`)
                setSelected((s) => s.filter((id) => !removing?.some((p) => p.id === id)))
                setDetail(null)
                setRemoving(null)
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] text-text-muted">
          <span className="font-semibold text-text">{removing && removing.length > 1 ? `${removing.length} products` : removing?.[0]?.name}</span> will be removed from your catalogue and unlisted from every connected platform. This can’t be undone.
        </p>
      </Modal>
    </>
  )
}
