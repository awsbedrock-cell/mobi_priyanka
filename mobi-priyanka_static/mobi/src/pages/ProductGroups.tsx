import { Check, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AddCategoryDialog } from '../components/inventory/AddCategoryDialog'
import { CategoryTileGrid } from '../components/inventory/CategoryTileGrid'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { FormField, Select } from '../components/ui/Field'
import { Avatar, PageHeader } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { useStore } from '../context/StoreContext'
import { itemTypeOf, useItemTypes, type ItemType } from '../lib/itemTypes'
import { addProductBrand, removeProductBrand, setBrandCategories, useProductBrands } from '../lib/productBrands'
import { cn, downloadCsv } from '../lib/utils'

export function Categories() {
  const notify = useToast()
  const navigate = useNavigate()
  const itemTypes = useItemTypes()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader title="Categories" subtitle={`All ${itemTypes.length} categories in your shop. Tap one to see its stock, or add your own.`} />
      <section aria-label="Categories" className="rounded-xl bg-surface p-3 shadow-card sm:p-4">
        <CategoryTileGrid onAdd={() => setAdding(true)} />
      </section>
      <AddCategoryDialog open={adding} onClose={() => setAdding(false)} onAdded={(t) => { setAdding(false); notify(`${t.label} category added`); navigate(`/inventory/category/${t.slug}`) }} />
    </>
  )
}

/** Brand Management: add brands, assign each to categories; they feed the product form and inventory. */
export function Brands() {
  const { products } = useStore()
  const notify = useToast()
  const itemTypes = useItemTypes()
  const managed = useProductBrands()
  const [filter, setFilter] = useState('all')
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editCats, setEditCats] = useState<string[]>([])

  // Every brand: managed ones plus any found on products, with the categories its products sit in.
  const rows = useMemo(() => {
    const byName = new Map(managed.map((b) => [b.name, { ...b, fromProducts: [] as string[] }]))
    for (const p of products) {
      const row = byName.get(p.brand) ?? { name: p.brand, categories: [], fromProducts: [] as string[] }
      const slug = itemTypeOf(p, itemTypes)
      if (slug && !row.fromProducts.includes(slug)) row.fromProducts.push(slug)
      byName.set(p.brand, row)
    }
    return [...byName.values()]
      .map((b) => ({ ...b, all: [...new Set([...b.categories, ...b.fromProducts])], items: products.filter((p) => p.brand === b.name) }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [managed, products, itemTypes])
  const label = (slug: string) => itemTypes.find((t) => t.slug === slug)?.label ?? slug
  const shown = filter === 'all' ? rows : rows.filter((b) => b.all.includes(filter))
  const toggle = (list: string[], slug: string) => (list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug])

  const add = () => {
    if (!picked.length) { setError('Pick at least one category for this brand.'); return }
    const result = addProductBrand(name, picked)
    if (typeof result === 'string') { setError(result); return }
    notify(`${result.name} added to ${picked.map(label).join(', ')}`)
    setName(''); setPicked([]); setError('')
  }
  const editRow = editing ? rows.find((b) => b.name === editing) : undefined

  return (
    <>
      <PageHeader title="Brand Management" subtitle="Add the brands you sell and assign each one to its categories. They show up in the product form, Products and Inventory." />

      <Card className="mb-4 p-4 sm:p-5">
        <p className="mb-3 text-[14px] font-semibold">Add a brand</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,16rem)_1fr]">
          <FormField label="Brand name" required>
            <input className="field" value={name} maxLength={40} placeholder="e.g. Realme, boAt, LG" onChange={(e) => { setName(e.target.value); setError('') }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
          </FormField>
          <div>
            <span className="label">Categories</span>
            <CategoryChips itemTypes={itemTypes} value={picked} onToggle={(slug) => { setPicked(toggle(picked, slug)); setError('') }} />
          </div>
        </div>
        {error && <p role="alert" className="mt-2 text-[12.5px] font-medium text-error">{error}</p>}
        <div className="mt-3 flex justify-end">
          <Button icon={<Plus className="h-4 w-4" />} onClick={add}>Add brand</Button>
        </div>
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-text-muted"><b className="text-text">{shown.length}</b> brand{shown.length === 1 ? '' : 's'}{filter !== 'all' ? ` in ${label(filter)}` : ''}</p>
        <Select aria-label="Filter brands by category" className="w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} options={[{ value: 'all', label: 'All categories' }, ...itemTypes.map((t) => ({ value: t.slug, label: t.label }))]} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((b) => (
          <Card key={b.name} className="flex min-w-0 items-start gap-3 p-4">
            <Avatar name={b.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{b.name}</p>
              <p className="text-xs text-text-muted">{b.items.length ? `${b.items.length} product${b.items.length > 1 ? 's' : ''} · ${b.items.reduce((sum, p) => sum + p.stock, 0)} units` : 'No products yet'}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {b.all.length ? b.all.map((slug) => (
                  <Link key={slug} to={`/inventory/category/${slug}`} className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:underline">{label(slug)}</Link>
                )) : <span className="text-[11.5px] text-text-subtle">No category yet</span>}
              </div>
            </div>
            <IconButton label={`Edit categories for ${b.name}`} onClick={() => { setEditing(b.name); setEditCats(b.categories) }}>
              <Pencil className="h-4 w-4" />
            </IconButton>
          </Card>
        ))}
      </div>

      <Modal open={Boolean(editRow)} onClose={() => setEditing(null)} title={editRow ? `${editRow.name}: categories` : ''} size="md"
        footer={
          <>
            {editRow && 'custom' in editRow && editRow.custom && editRow.items.length === 0 && (
              <Button variant="ghost" className="mr-auto" icon={<Trash2 className="h-4 w-4" />} onClick={() => { removeProductBrand(editRow.name); notify(`${editRow.name} removed`); setEditing(null) }}>Remove brand</Button>
            )}
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => { if (editRow) { setBrandCategories(editRow.name, editCats); notify(`${editRow.name} categories saved`) } setEditing(null) }}>Save</Button>
          </>
        }
      >
        {editRow && (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">Pick the categories {editRow.name} belongs to. Its brand shows first in the product form for these categories.</p>
            <CategoryChips itemTypes={itemTypes} value={editCats} onToggle={(slug) => setEditCats(toggle(editCats, slug))} />
            {editRow.fromProducts.length > 0 && <p className="text-[12px] text-text-subtle">Also listed under {editRow.fromProducts.map(label).join(', ')} because of products already in stock.</p>}
          </div>
        )}
      </Modal>
    </>
  )
}

function CategoryChips({ itemTypes, value, onToggle }: { itemTypes: ItemType[]; value: string[]; onToggle: (slug: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categories">
      {itemTypes.map((t) => {
        const on = value.includes(t.slug)
        return (
          <button key={t.slug} type="button" aria-pressed={on} onClick={() => onToggle(t.slug)}
            className={cn('inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12.5px] font-medium transition-colors', on ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface text-text-muted hover:border-primary hover:text-primary')}>
            {on && <Check className="h-3.5 w-3.5" />}{t.label}
          </button>
        )
      })}
    </div>
  )
}

export function ImportExport() {
  const { products } = useStore()
  const notify = useToast()
  const exportAll = () => {
    downloadCsv(
      'mobi-products.csv',
      products.map(({ name, sku, barcode, category, brand, price, cost, stock }) => ({ name, sku, barcode, category, brand, price, cost, stock })),
    )
    notify(`${products.length} products exported`)
  }
  return (
    <>
      <PageHeader title="Import / Export" subtitle="Move your catalogue in and out as CSV." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Upload className="h-5 w-5" />
          </span>
          <p className="mt-3 text-base font-bold">Import products</p>
          <p className="mt-1 text-sm text-text-muted">Upload a CSV to add many products at once. Existing SKUs are skipped.</p>
          <Link to="/products/add?mode=bulk" className="mt-4 inline-block">
            <Button variant="secondary">Go to Bulk Upload</Button>
          </Link>
        </Card>
        <Card className="p-5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-success-soft text-success">
            <Download className="h-5 w-5" />
          </span>
          <p className="mt-3 text-base font-bold">Export products</p>
          <p className="mt-1 text-sm text-text-muted">Download all {products.length} products with pricing and stock as a CSV file.</p>
          <Button className="mt-4" onClick={exportAll}>
            Export CSV
          </Button>
        </Card>
      </div>
    </>
  )
}
