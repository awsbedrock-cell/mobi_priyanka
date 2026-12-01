/**
 * Inventory in two steps, like a shop catalogue:
 *  1. /inventory — photo tiles for each item type (Mobiles, Earphones, …), a big search and stock totals.
 *  2. /inventory/category/:slug — that category's page: breadcrumb, a "Shop by" filter panel
 *     (sub-category, stock, price, RAM, storage, battery, brands) and product rows with stock controls.
 * Stock changes (± buttons, typed counts, Adjust with reason) work on both pages.
 */
import { ArrowDown, ArrowUp, Boxes, ChevronDown, ChevronRight, Download, IndianRupee, LayoutGrid, Minus, PackageX, Plus, Search, SlidersHorizontal, Truck, TriangleAlert, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AddCategoryDialog } from '../components/inventory/AddCategoryDialog'
import { ProductThumb } from '../components/products/ProductThumb'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { FormField, Select } from '../components/ui/Field'
import { StatCard } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { stockStatus, useStore } from '../context/StoreContext'
import { productSpecs } from '../data/productSpecs'
import type { Product, StockStatus } from '../data/types'
import { categoryArt } from '../components/inventory/CategoryArt'
import { CategoryTileGrid } from '../components/inventory/CategoryTileGrid'
import { itemTypeOf, useItemTypes } from '../lib/itemTypes'
import { cn, downloadCsv, formatCurrency, formatNumber } from '../lib/utils'

const reasons = ['New stock received', 'Customer return', 'Damaged / defective', 'Stock count correction']
const tone: Record<StockStatus, 'success' | 'warning' | 'error'> = { 'In Stock': 'success', 'Low Stock': 'warning', 'Out of Stock': 'error' }
const PAGE = 10

/** Shop-style sub-category inside each item type (iPhones / Android phones, Earbuds / Headphones, …). */
function subType(p: Product): string {
  const n = p.name.toLowerCase()
  switch (p.category) {
    case 'Smartphones': return p.brand.toLowerCase() === 'apple' ? 'iPhones' : 'Android Phones'
    case 'Audio': return /headphone|wh-|over-ear/.test(n) ? 'Headphones' : /speaker|go 2|boombox/.test(n) ? 'Speakers' : 'Earbuds'
    case 'Wearables': return /band|fit/.test(n) ? 'Fitness Watches' : 'Smartwatches'
    case 'Chargers': return /cable/.test(n) ? 'Cables' : /power ?core|power ?bank|fusion/.test(n) ? 'Power Banks' : 'Wall Chargers'
    case 'Accessories': return /glass|guard|protector/.test(n) ? 'Screen Guards' : 'Covers & Cases'
    default: return p.category
  }
}
const priceBands = [
  { id: 'u1', label: 'Under ₹1,000', test: (v: number) => v < 1000 },
  { id: 'u10', label: '₹1,000 – ₹10,000', test: (v: number) => v >= 1000 && v < 10000 },
  { id: 'u30', label: '₹10,000 – ₹30,000', test: (v: number) => v >= 10000 && v < 30000 },
  { id: 'u60', label: '₹30,000 – ₹60,000', test: (v: number) => v >= 30000 && v < 60000 },
  { id: 'o60', label: 'Above ₹60,000', test: (v: number) => v >= 60000 },
]
const specOf = (p: Product, key: 'ram' | 'storage' | 'battery') => productSpecs[p.id]?.[key]
const specLine = (p: Product) => {
  const s = productSpecs[p.id]
  if (!s) return p.description
  return [s.screen && `${s.screen} display`, s.ram && `${s.ram} RAM`, s.storage && `${s.storage} storage`, s.battery && `${s.battery} battery`, s.connectivity, s.color].filter(Boolean).join(' | ')
}
const searchHay = (p: Product) => [p.name, p.brand, p.sku, p.barcode, p.category, subType(p), p.description, specLine(p)].filter(Boolean).join(' ').toLowerCase()

/** On-hand count you can type into, like a stock-take sheet. Saves on Enter or when you leave the field. */
function OnHand({ product, onSave }: { product: Product; onSave: (next: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? String(product.stock)
  const commit = () => {
    if (draft === null) return
    const next = Math.max(0, Math.round(Number(draft)))
    if (!Number.isNaN(next) && next !== product.stock) onSave(next)
    setDraft(null)
  }
  return (
    <div className="inline-flex h-10 items-center rounded-full border border-border-strong bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <button type="button" aria-label={`One less ${product.name}`} className="inline-flex h-full w-9 items-center justify-center text-text-subtle hover:text-primary disabled:opacity-40" disabled={product.stock === 0} onClick={() => onSave(product.stock - 1)}><Minus className="h-4 w-4" /></button>
      <input
        className="h-full w-12 bg-transparent text-center text-[15px] font-bold tabular-nums focus:outline-none"
        inputMode="numeric"
        aria-label={`On hand for ${product.name}`}
        value={value}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setDraft(null) }}
      />
      <button type="button" aria-label={`One more ${product.name}`} className="inline-flex h-full w-9 items-center justify-center text-text-subtle hover:text-primary" onClick={() => onSave(product.stock + 1)}><Plus className="h-4 w-4" /></button>
    </div>
  )
}

export default function Inventory() {
  const { products, adjustStock } = useStore()
  const notify = useToast()
  const navigate = useNavigate()
  const [addingCategory, setAddingCategory] = useState(false)
  const { slug } = useParams()
  const itemTypes = useItemTypes()
  const tiles = itemTypes.map((t) => ({ ...t, test: (p: Product) => itemTypeOf(p, itemTypes) === t.slug }))
  const box = slug === 'all' ? null : tiles.find((b) => b.slug === slug) ?? null
  const onCategoryPage = Boolean(slug)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const [target, setTarget] = useState<Product | null>(null)
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [qty, setQty] = useState(1)
  const [reason, setReason] = useState(reasons[0])

  // "/" focuses the inventory search (unless you are already typing somewhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); searchRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (p: Product) => !words.length || words.every((w) => searchHay(p).includes(w))

  const units = products.reduce((s, p) => s + p.stock, 0)
  const value = products.reduce((s, p) => s + p.stock * p.cost, 0)
  const retail = products.reduce((s, p) => s + p.stock * p.price, 0)
  const low = products.filter((p) => stockStatus(p) === 'Low Stock').length
  const out = products.filter((p) => stockStatus(p) === 'Out of Stock').length

  const setStock = (p: Product, next: number) => {
    const delta = next - p.stock
    if (!delta) return
    adjustStock(p.id, delta)
    notify(`${p.name}: on hand ${p.stock} → ${next}`)
  }
  const openAdjust = (p: Product) => { setTarget(p); setDirection('add'); setQty(1); setReason(reasons[0]) }
  const apply = () => {
    if (!target || qty <= 0) return
    const delta = direction === 'add' ? qty : -Math.min(qty, target.stock)
    adjustStock(target.id, delta)
    notify(`${target.name}: stock ${delta >= 0 ? 'increased' : 'reduced'} by ${Math.abs(delta)} · ${reason.toLowerCase()}`)
    setTarget(null)
  }

  const title = onCategoryPage ? (box?.label ?? 'All items') : 'Inventory'

  return (
    <>
      <div className="mb-3 flex flex-col gap-2.5 rounded-xl bg-surface px-3.5 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {onCategoryPage && (
            <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1 text-[12.5px] text-text-muted">
              <Link to="/" className="hover:text-primary hover:underline">Home</Link><ChevronRight className="h-3.5 w-3.5" />
              <Link to="/inventory" className="hover:text-primary hover:underline">Inventory</Link><ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-text">{title}</span>
            </nav>
          )}
          <h1 className="flex items-center gap-2 text-[17px] font-bold leading-tight sm:text-[18px]"><span aria-hidden className="h-4 w-1 rounded-full bg-primary" />{title}</h1>
          <p className="mt-0.5 text-[12.5px] text-text-muted">{onCategoryPage ? 'Filter, sort and update stock for this item type.' : 'Pick an item type to see its stock, or search everything below.'}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => { downloadCsv('mobi-inventory.csv', products.map((p) => ({ Product: p.name, SKU: p.sku, Category: p.category, Type: subType(p), OnHand: p.stock, Reserved: p.reserved, Available: Math.max(0, p.stock - p.reserved), ReorderAt: p.reorderLevel, Value: p.stock * p.cost }))); notify('Stock sheet exported') }}>Export</Button>
          <Link to="/purchases"><Button icon={<Truck className="h-4 w-4" />}>Receive stock</Button></Link>
        </div>
      </div>

      {/* Search: name, brand, SKU, barcode, type, specs. Press "/" to jump here. */}
      <div className="mb-3 rounded-xl bg-surface p-3 shadow-card">
        <label className="relative block">
          <span className="sr-only">Search inventory</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-text-subtle" />
          <input
            ref={searchRef} type="text" role="searchbox" enterKeyHint="search" autoComplete="off"
            value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQuery('') }}
            placeholder={onCategoryPage ? `Search in ${title} — name, brand, SKU, barcode, RAM, storage…` : 'Search all stock by name, brand, SKU, barcode or category…'}
            aria-label="Search inventory"
            className="field h-12 w-full rounded-xl pl-11 pr-24 text-[15px]"
          />
          {query ? (
            <button type="button" onClick={() => { setQuery(''); searchRef.current?.focus() }} className="absolute right-2.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-lg px-2 text-[12.5px] font-semibold text-text-muted hover:bg-surface-muted" aria-label="Clear search"><X className="h-4 w-4" />Clear</button>
          ) : (
            <kbd className="kbd absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex" aria-hidden>/</kbd>
          )}
        </label>
      </div>

      {onCategoryPage
        ? (box && !products.some(box.test)) ? (
          <div className="rounded-xl bg-surface px-5 py-14 text-center shadow-card">
            <span className="mx-auto block h-28 w-28">{categoryArt[box.slug]?.() ?? <Boxes className="h-full w-full text-text-subtle" />}</span>
            <p className="mt-3 text-[15px] font-semibold">No {box.label} in stock yet</p>
            <p className="mt-1 text-[13px] text-text-muted">Add a product and it shows up here with its stock.</p>
            <div className="mt-4 flex justify-center gap-2"><Link to="/products/add"><Button icon={<Plus className="h-4 w-4" />}>Add product</Button></Link><Link to="/inventory"><Button variant="outline">All categories</Button></Link></div>
          </div>
        ) : <CategoryPage key={slug} pool={box ? products.filter(box.test) : products} matches={matches} hasQuery={words.length > 0} clearQuery={() => setQuery('')} onSave={setStock} onAdjust={openAdjust} />
        : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard label="Units on hand" value={formatNumber(units)} icon={<Boxes />} hint={`${products.length} products`} />
              <StatCard label="Stock value at cost" value={formatCurrency(value)} icon={<IndianRupee />} tone="success" hint={`${formatCurrency(retail)} at selling price`} />
              <StatCard label="Low stock" value={low} icon={<TriangleAlert />} tone="warning" hint="At or below reorder level" />
              <StatCard label="Out of stock" value={out} icon={<PackageX />} tone="error" hint="Listings paused online" />
            </div>

            {words.length > 0 ? (
              <section className="rounded-xl bg-surface p-3 shadow-card sm:p-4">
                <p className="mb-3 text-[13px] text-text-muted"><b className="text-text">{products.filter(matches).length}</b> of {products.length} products match "{query.trim()}"</p>
                <ProductRows list={products.filter(matches)} onSave={setStock} onAdjust={openAdjust} empty={<>Nothing in stock matches "{query.trim()}". <button type="button" onClick={() => setQuery('')} className="font-semibold text-primary hover:underline">Clear search</button></>} />
              </section>
            ) : (
              <>
                {/* Category tiles (reference layout) — tap to open that item type's page */}
                <section aria-label="Item types" className="rounded-xl bg-surface p-3 shadow-card sm:p-4">
                  <div className="mb-3 flex items-center justify-end gap-2">
                    <Link to="/inventory/category/all" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline"><LayoutGrid className="h-3.5 w-3.5" />All items ({products.length})</Link>
                  </div>
                  <CategoryTileGrid onAdd={() => setAddingCategory(true)} />
                  <AddCategoryDialog open={addingCategory} onClose={() => setAddingCategory(false)} onAdded={(t) => { setAddingCategory(false); notify(`${t.label} category added`); navigate(`/inventory/category/${t.slug}`) }} />
                </section>
              </>
            )}
          </>
        )}


      <Modal open={target !== null} onClose={() => setTarget(null)} title="Adjust stock" size="md" footer={<><Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={apply}>Update stock</Button></>}>
        {target && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted p-3">
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white">{target.image ? <img src={target.image} alt="" className="h-full w-full object-cover" /> : <ProductThumb category={target.category} size="xl" className="!border-0 [&>span]:hidden" />}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold">{target.name}</p><p className="font-mono text-[11.5px] text-text-subtle">{target.sku}</p></div>
              <div className="text-right"><p className="text-[11.5px] text-text-muted">On hand</p><p className="text-[17px] font-semibold tabular-nums">{target.stock}</p></div>
            </div>
            <Tabs items={[{ value: 'add', label: 'Add stock' }, { value: 'remove', label: 'Remove stock' }]} value={direction} onChange={setDirection} className="[&>button]:flex-1 [&>button]:justify-center" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Quantity" required><input className="field" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))} /></FormField>
              <FormField label="Reason"><Select options={reasons} value={reason} onChange={(e) => setReason(e.target.value)} /></FormField>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2.5 text-[13px]">
              <span className="text-text-muted">New on-hand count</span>
              <span className="font-semibold tabular-nums text-primary">{target.stock} → {direction === 'add' ? target.stock + qty : Math.max(0, target.stock - qty)}</span>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

type Sort = 'position' | 'price' | 'stock' | 'name'

/** Category page: "Shop by" filters on the left, product rows on the right (reference layout). */
function CategoryPage({ pool, matches, hasQuery, clearQuery, onSave, onAdjust }: { pool: Product[]; matches: (p: Product) => boolean; hasQuery: boolean; clearQuery: () => void; onSave: (p: Product, n: number) => void; onAdjust: (p: Product) => void }) {
  const [types, setTypes] = useState<string[]>([])
  const [status, setStatus] = useState<StockStatus[]>([])
  const [bands, setBands] = useState<string[]>([])
  const [ram, setRam] = useState<string[]>([])
  const [storage, setStorage] = useState<string[]>([])
  const [battery, setBattery] = useState<string[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [brandQuery, setBrandQuery] = useState('')
  const [sort, setSort] = useState<Sort>('position')
  const [asc, setAsc] = useState(true)
  const [page, setPage] = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const toggle = <T,>(list: T[], set: (v: T[]) => void, v: T) => { set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]); setPage(1) }
  const countBy = (key: (p: Product) => string | undefined) => {
    const m = new Map<string, number>()
    pool.forEach((p) => { const k = key(p); if (k) m.set(k, (m.get(k) ?? 0) + 1) })
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
  }
  const typeCounts = countBy(subType)
  const ramCounts = countBy((p) => specOf(p, 'ram'))
  const storageCounts = countBy((p) => specOf(p, 'storage'))
  const batteryCounts = countBy((p) => specOf(p, 'battery'))
  const brandCounts = countBy((p) => p.brand)
  const bandCounts = priceBands.map((b) => [b.id, pool.filter((p) => b.test(p.price)).length] as const).filter(([, n]) => n > 0)

  const list = useMemo(() => {
    const filtered = pool.filter((p) =>
      matches(p)
      && (!types.length || types.includes(subType(p)))
      && (!status.length || status.includes(stockStatus(p)))
      && (!bands.length || bands.some((id) => priceBands.find((b) => b.id === id)!.test(p.price)))
      && (!ram.length || ram.includes(specOf(p, 'ram') ?? ''))
      && (!storage.length || storage.includes(specOf(p, 'storage') ?? ''))
      && (!battery.length || battery.includes(specOf(p, 'battery') ?? ''))
      && (!brands.length || brands.includes(p.brand)))
    if (sort === 'position') return asc ? filtered : [...filtered].reverse()
    const key = (p: Product) => (sort === 'price' ? p.price : sort === 'stock' ? p.stock : 0)
    return [...filtered].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : key(a) - key(b)) * (asc ? 1 : -1))
  }, [pool, matches, types, status, bands, ram, storage, battery, brands, sort, asc])

  useEffect(() => { setPage(1) }, [hasQuery])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const current = Math.min(page, pages)
  const shown = list.slice((current - 1) * PAGE, current * PAGE)
  const active = types.length + status.length + bands.length + ram.length + storage.length + battery.length + brands.length
  const clearAll = () => { setTypes([]); setStatus([]); setBands([]); setRam([]); setStorage([]); setBattery([]); setBrands([]); setPage(1) }

  const filterPanel = (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-surface shadow-card">
        <p className="bg-primary px-4 py-3 text-[14px] font-bold uppercase tracking-wide text-primary-fg">Shop by</p>
        <div className="px-4 pb-2">
          <p className="flex items-center justify-between border-b border-border py-3 text-[13.5px] font-bold uppercase">Shopping options{active > 0 && <button type="button" onClick={clearAll} className="text-[12px] font-semibold normal-case text-primary hover:underline">Clear all ({active})</button>}</p>
          <FilterGroup title="Category" open>
            {typeCounts.map(([t, n]) => <Check key={t} label={t} count={n} on={types.includes(t)} onChange={() => toggle(types, setTypes, t)} chevron />)}
          </FilterGroup>
          <FilterGroup title="Stock status" open={status.length > 0}>
            {(['In Stock', 'Low Stock', 'Out of Stock'] as StockStatus[]).map((s) => { const n = pool.filter((p) => stockStatus(p) === s).length; return n ? <Check key={s} label={s} count={n} on={status.includes(s)} onChange={() => toggle(status, setStatus, s)} /> : null })}
          </FilterGroup>
          <FilterGroup title="Price" open={bands.length > 0}>
            {bandCounts.map(([id, n]) => <Check key={id} label={priceBands.find((b) => b.id === id)!.label} count={n} on={bands.includes(id)} onChange={() => toggle(bands, setBands, id)} />)}
          </FilterGroup>
          {ramCounts.length > 0 && <FilterGroup title="RAM" open={ram.length > 0}>{ramCounts.map(([v, n]) => <Check key={v} label={v} count={n} on={ram.includes(v)} onChange={() => toggle(ram, setRam, v)} />)}</FilterGroup>}
          {storageCounts.length > 0 && <FilterGroup title="Internal storage" open={storage.length > 0}>{storageCounts.map(([v, n]) => <Check key={v} label={v} count={n} on={storage.includes(v)} onChange={() => toggle(storage, setStorage, v)} />)}</FilterGroup>}
          {batteryCounts.length > 0 && <FilterGroup title="Battery capacity" open={battery.length > 0} last>{batteryCounts.map(([v, n]) => <Check key={v} label={v} count={n} on={battery.includes(v)} onChange={() => toggle(battery, setBattery, v)} />)}</FilterGroup>}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl bg-surface shadow-card">
        <p className="bg-primary px-4 py-3 text-[14px] font-bold uppercase tracking-wide text-primary-fg">Search brands</p>
        <div className="p-3">
          <label className="relative block">
            <span className="sr-only">Type brand here</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input value={brandQuery} onChange={(e) => setBrandQuery(e.target.value)} placeholder="Type brand here" className="field h-10 w-full pl-9 italic placeholder:italic" />
          </label>
          <div className="mt-2 max-h-56 overflow-y-auto">
            {brandCounts.filter(([b]) => b.toLowerCase().includes(brandQuery.trim().toLowerCase())).map(([b, n]) => <Check key={b} label={b} count={n} on={brands.includes(b)} onChange={() => toggle(brands, setBrands, b)} />)}
            {brandCounts.every(([b]) => !b.toLowerCase().includes(brandQuery.trim().toLowerCase())) && <p className="py-2 text-[12.5px] text-text-muted">No brand matches.</p>}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      <aside aria-label="Filters" className="min-w-0">
        <button type="button" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen} className="mb-3 flex h-11 w-full items-center justify-between rounded-xl bg-primary px-4 text-[14px] font-bold uppercase text-primary-fg shadow-card lg:hidden">
          <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" />Shop by{active > 0 && ` · ${active}`}</span><ChevronDown className={cn('h-4 w-4 transition', filtersOpen && 'rotate-180')} />
        </button>
        <div className={cn(filtersOpen ? 'block' : 'hidden', 'lg:block')}>{filterPanel}</div>
      </aside>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface px-4 py-3 shadow-card">
          <p className="text-[14px] text-text-muted">Items {list.length ? `${(current - 1) * PAGE + 1}-${Math.min(current * PAGE, list.length)}` : '0'} of {list.length}</p>
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="inv-sort" className="text-[13.5px] text-text-muted">Sort By</label>
            <select id="inv-sort" value={sort} onChange={(e) => { setSort(e.target.value as Sort); setAsc(true) }} className="field h-10 w-auto pr-8">
              <option value="position">Position</option><option value="price">Price</option><option value="stock">Stock</option><option value="name">Name</option>
            </select>
            <button type="button" onClick={() => setAsc((v) => !v)} aria-label={asc ? 'Sort descending' : 'Sort ascending'} title={asc ? 'Low to high' : 'High to low'} className="grid grid-cols-1 h-10 w-10 place-items-center rounded-lg border border-border text-text-muted hover:text-primary">{asc ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}</button>
          </div>
        </div>

        <ProductRows list={shown} onSave={onSave} onAdjust={onAdjust} big empty={<>No products match these filters. {active > 0 && <button type="button" onClick={clearAll} className="font-semibold text-primary hover:underline">Clear filters</button>} {hasQuery && <button type="button" onClick={clearQuery} className="font-semibold text-primary hover:underline">Clear search</button>}</>} />

        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => { setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-current={n === current ? 'page' : undefined} className={cn('h-9 min-w-9 rounded-lg px-2 text-[13px] font-semibold', n === current ? 'bg-primary text-primary-fg' : 'bg-surface text-text-muted shadow-card hover:text-primary')}>{n}</button>
            ))}
          </nav>
        )}
      </div>
    </div>
  )
}

function FilterGroup({ title, open: initial = false, last, children }: { title: string; open?: boolean; last?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className={cn(!last && 'border-b border-border')}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between py-3.5 text-left text-[13.5px] font-semibold uppercase text-text">
        {title}<ChevronDown className={cn('h-4 w-4 text-text-subtle transition', open ? 'rotate-180' : '-rotate-90')} />
      </button>
      {open && <div className="-mt-1 pb-3">{children}</div>}
    </div>
  )
}

function Check({ label, count, on, onChange, chevron }: { label: string; count: number; on: boolean; onChange: () => void; chevron?: boolean }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-[14px] hover:bg-surface-muted', on && 'font-semibold text-primary')}>
      <input type="checkbox" checked={on} onChange={onChange} className="h-4 w-4 accent-[rgb(var(--color-primary))]" />
      {chevron && <ChevronRight className="-ml-1 h-3.5 w-3.5 text-text-subtle" />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="rounded border border-border px-1 text-[11px] font-normal text-text-muted">{count}</span>
    </label>
  )
}

/** One card per product: big photo, name, prices, stock status, stock stepper and Adjust (reference row layout). */
function ProductRows({ list, onSave, onAdjust, empty, big }: { list: Product[]; onSave: (p: Product, n: number) => void; onAdjust: (p: Product) => void; empty: ReactNode; big?: boolean }) {
  if (!list.length) return <div className="rounded-xl bg-surface px-5 py-12 text-center text-[13.5px] text-text-muted shadow-card">{empty}</div>
  return (
    <ul className="space-y-3">
      {list.map((p) => {
        const status = stockStatus(p)
        const margin = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0
        return (
          <li key={p.id} className={cn('flex flex-col gap-4 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:p-4', big && 'shadow-card')}>
            <span className={cn('mx-auto shrink-0 overflow-hidden rounded-lg bg-white sm:mx-0', big ? 'h-44 w-44 sm:h-48 sm:w-48' : 'h-24 w-24')}>
              {p.image ? <img src={p.image} alt={p.name} className="h-full w-full object-cover" /> : <ProductThumb category={p.category} size="xl" className="!h-full !w-full !border-0 [&>span]:hidden" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn('font-medium text-text', big ? 'text-[16.5px]' : 'text-[15px]')}>{p.name}</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-[19px] font-bold tabular-nums text-primary">{formatCurrency(p.price)}</span>
                <span className="text-[13px] tabular-nums text-text-subtle">Cost {formatCurrency(p.cost)}</span>
                <span className="text-[13px] font-semibold text-success">{margin}% margin</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <OnHand product={p} onSave={(n) => onSave(p, n)} />
                <button type="button" onClick={() => onAdjust(p)} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13.5px] font-bold uppercase tracking-wide text-primary-fg hover:bg-primary-hover">
                  <SlidersHorizontal className="h-4 w-4" />Adjust stock
                </button>
                <Badge tone={tone[status]}>{status === 'In Stock' ? 'Healthy' : status}</Badge>
                <span className="text-[12.5px] text-text-muted">{Math.max(0, p.stock - p.reserved)} free · {p.reserved} reserved · reorder at {p.reorderLevel}</span>
              </div>
              <p className="mt-3 line-clamp-2 text-[13.5px] text-text-muted">{specLine(p)}</p>
              <p className="mt-1 font-mono text-[11.5px] text-text-subtle">{p.brand} · SKU {p.sku}{p.barcode ? ` · ${p.barcode}` : ''}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
