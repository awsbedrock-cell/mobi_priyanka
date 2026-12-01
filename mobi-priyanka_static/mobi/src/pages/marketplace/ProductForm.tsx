import { ImagePlus, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Checkbox, FormField } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { coreChannels, type ChannelId } from '../../marketplace/channels'
import { defaultCategoryMap, mpCategories, type MpCategory, type MpProduct } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { DemoTag } from '../../marketplace/ui'

type Draft = {
  name: string; brand: string; model: string; sku: string; ean: string; category: MpCategory; description: string; specs: string
  cost: string; price: string; mrp: string; stock: string; reorder: string; imeiTracked: boolean; imeis: string; image?: string; channels: ChannelId[]
}

const toDraft = (p?: MpProduct): Draft => p ? {
  name: p.name, brand: p.brand, model: p.model, sku: p.sku, ean: p.ean, category: p.category, description: p.description, specs: p.specs.map(([k, v]) => `${k}: ${v}`).join('\n'),
  cost: String(p.cost), price: String(p.price), mrp: String(p.mrp), stock: String(p.stock), reorder: String(p.reorder), imeiTracked: p.imeiTracked, imeis: p.imeis.join('\n'), image: p.image, channels: Object.keys(p.listings) as ChannelId[],
} : { name: '', brand: '', model: '', sku: '', ean: '', category: 'Smartphones', description: '', specs: 'RAM: 8 GB\nStorage: 128 GB\nColour: Black\nWarranty: 1 year manufacturer warranty', cost: '', price: '', mrp: '', stock: '0', reorder: '5', imeiTracked: true, imeis: '', channels: ['amazon', 'flipkart'] }

/** Resizes a chosen photo to about 600px so it stays light in browser storage. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, 600 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = reject
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function ProductForm({ product, onClose, onSaved }: { product?: MpProduct; onClose: () => void; onSaved?: (p: MpProduct) => void }) {
  const { products, upsertProduct } = useMarketplace()
  const [d, setD] = useState<Draft>(() => toDraft(product))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const field = (k: keyof Draft, label: string, props: Record<string, unknown> = {}, required = true) => (
    <FormField label={label} required={required}>
      <input className="field" value={String(d[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <span className="mt-1 block text-[12px] text-error">{errors[k]}</span>}
    </FormField>
  )

  function save() {
    const e: Record<string, string> = {}
    const num = (k: 'cost' | 'price' | 'mrp' | 'stock' | 'reorder') => Number(d[k])
    if (d.name.trim().length < 3) e.name = 'Enter the product name.'
    if (!d.brand.trim()) e.brand = 'Enter the brand.'
    if (!/^[A-Z0-9-]{3,20}$/i.test(d.sku)) e.sku = 'Use 3–20 letters, numbers or dashes.'
    else if (products.some((p) => p.sku.toLowerCase() === d.sku.toLowerCase() && p.id !== product?.id)) e.sku = 'This SKU is already used.'
    if (d.ean && !/^\d{8,14}$/.test(d.ean)) e.ean = 'EAN/barcode must be 8–14 digits.'
    if (!(num('price') > 0)) e.price = 'Enter a selling price.'
    if (!(num('mrp') >= num('price'))) e.mrp = 'MRP must be at least the selling price.'
    if (!(num('cost') > 0)) e.cost = 'Enter the purchase price.'
    if (!(num('stock') >= 0)) e.stock = 'Stock cannot be negative.'
    const imeis = d.imeis.split(/\s+/).filter(Boolean)
    if (d.imeiTracked && imeis.some((x) => !/^\d{15}$/.test(x))) e.imeis = 'Each IMEI must be 15 digits (one per line).'
    setErrors(e)
    if (Object.keys(e).length) return
    const now = new Date().toISOString()
    const listings: MpProduct['listings'] = {}
    for (const ch of d.channels) {
      const cat = defaultCategoryMap[ch][d.category]
      if (!cat) continue
      listings[ch] = product?.listings[ch] ?? { status: 'Draft', price: num('price'), qty: 0, updatedAt: now, category: cat, sellerSku: `${d.sku.toUpperCase()}-${ch.slice(0, 2).toUpperCase()}` }
    }
    const next: MpProduct = {
      id: product?.id ?? `mp-${Date.now().toString(36)}`, name: d.name.trim(), brand: d.brand.trim(), model: d.model.trim() || d.name.trim(), sku: d.sku.toUpperCase(), ean: d.ean, category: d.category,
      description: d.description.trim(), specs: d.specs.split('\n').map((l) => l.split(':')).filter((x) => x.length > 1 && x[0].trim()).map(([k, ...v]) => [k.trim(), v.join(':').trim()] as [string, string]),
      cost: num('cost'), price: num('price'), mrp: num('mrp'), stock: num('stock'), reserved: product?.reserved ?? 0, reorder: num('reorder') || 0, imeiTracked: d.imeiTracked, imeis, image: d.image, listings, createdAt: product?.createdAt ?? now,
    }
    upsertProduct(next, !product)
    onSaved?.(next)
    onClose()
  }

  const unsupported = coreChannels.filter((c) => !defaultCategoryMap[c.id][d.category])

  return (
    <Modal open onClose={onClose} title={product ? `Edit ${product.name}` : 'Add product'} size="xl"
      footer={<><span className="mr-auto"><DemoTag>Saved in this browser only</DemoTag></span><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save}>{product ? 'Save changes' : 'Add product'}</Button></>}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-dashed border-border-strong bg-surface-muted">
            {d.image ? <><img src={d.image} alt="" className="h-full w-full object-cover" /><button type="button" aria-label="Remove photo" onClick={() => set('image', undefined)} className="absolute right-2 top-2 grid grid-cols-1 h-7 w-7 place-items-center rounded-full bg-white/90 shadow"><X className="h-4 w-4" /></button></> : (
              <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 text-center text-[12.5px] text-text-muted">
                <ImagePlus className="h-7 w-7" /> Add product photo
                <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) set('image', await readPhoto(f)) }} />
              </label>
            )}
          </div>
          <p className="mt-2 text-[11.5px] text-text-subtle">Resized to 600px. Marketplaces need a white-background main image.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">{field('name', 'Product name', { placeholder: 'e.g. Samsung Galaxy A56 5G (8GB/256GB)' })}</div>
          {field('brand', 'Brand', { placeholder: 'Samsung' })}
          {field('model', 'Model', { placeholder: 'Galaxy A56 5G' }, false)}
          {field('sku', 'SKU', { placeholder: 'SGA56-256' })}
          {field('ean', 'EAN / barcode', { inputMode: 'numeric', placeholder: '13 digits' }, false)}
          <FormField label="Category" required>
            <select className="field" value={d.category} onChange={(e) => set('category', e.target.value as MpCategory)}>{mpCategories.map((c) => <option key={c}>{c}</option>)}</select>
          </FormField>
          <div className="flex items-end pb-2"><Checkbox checked={d.imeiTracked} onChange={(v) => set('imeiTracked', v)} label="Track IMEI per unit" /></div>
          {d.imeiTracked && (
            <FormField label="IMEI numbers (one per line, optional now)" className="sm:col-span-2">
              <textarea className="field min-h-[64px] font-mono text-[12.5px]" value={d.imeis} onChange={(e) => set('imeis', e.target.value)} placeholder="356789012345678" />
              {errors.imeis && <span className="mt-1 block text-[12px] text-error">{errors.imeis}</span>}
            </FormField>
          )}
          {field('cost', 'Purchase price (₹)', { inputMode: 'numeric' })}
          {field('price', 'Selling price (₹)', { inputMode: 'numeric' })}
          {field('mrp', 'MRP (₹)', { inputMode: 'numeric' })}
          {field('stock', 'Available stock', { inputMode: 'numeric' })}
          {field('reorder', 'Reorder level', { inputMode: 'numeric' }, false)}
          <FormField label="Description" className="sm:col-span-2"><textarea className="field min-h-[64px]" value={d.description} onChange={(e) => set('description', e.target.value)} /></FormField>
          <FormField label="Specifications (Name: value, one per line)" className="sm:col-span-2"><textarea className="field min-h-[96px] font-mono text-[12.5px]" value={d.specs} onChange={(e) => set('specs', e.target.value)} /></FormField>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-[13px] font-medium">Prepare listings for</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {coreChannels.map((c) => <Checkbox key={c.id} checked={d.channels.includes(c.id)} onChange={(v) => set('channels', v ? [...d.channels, c.id] : d.channels.filter((x) => x !== c.id))} label={c.name} />)}
            </div>
            {unsupported.length > 0 && <p className="mt-1.5 text-[12px] text-text-muted">{unsupported.map((c) => c.name).join(', ')}: no category mapping for {d.category} yet — skipped.</p>}
          </div>
        </div>
      </div>
    </Modal>
  )
}
