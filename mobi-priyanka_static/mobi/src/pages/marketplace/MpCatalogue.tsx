import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Plus, Sparkles, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Checkbox } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { useToast } from '../../components/ui/Toast'
import { cn, formatCurrency } from '../../lib/utils'
import { channelById, coreChannels, type ChannelId } from '../../marketplace/channels'
import { defaultCategoryMap, type MpProduct } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { ChannelMark, DemoTag, listingTone, MpThumb, Steps } from '../../marketplace/ui'
import { ProductForm } from './ProductForm'

const STEPS = ['Add Product', 'Validate Information', 'Map Categories', 'Prepare Listings', 'Review', 'Demo Listed']

const spec = (p: MpProduct, ...keys: string[]) => p.specs.find(([k]) => keys.some((x) => k.toLowerCase().includes(x)))?.[1]
const titleLimit: Record<ChannelId, number> = { amazon: 200, flipkart: 150, meesho: 100, blinkit: 80, myntra: 100, nykaa: 120 }

/** Marketplace-specific title, built from the central product data. */
export function channelTitle(p: MpProduct, ch: ChannelId) {
  const colour = spec(p, 'colour', 'color')
  const storage = spec(p, 'storage')
  const parts = ch === 'amazon' ? [p.brand, p.model, storage && `(${[colour, storage].filter(Boolean).join(', ')})`, p.description.split(',')[0]]
    : ch === 'flipkart' ? [p.brand, p.model, colour && `(${colour}${storage ? `, ${storage}` : ''})`]
      : ch === 'meesho' ? [p.name, colour && `- ${colour}`]
        : [p.brand, p.model, storage ?? colour]
  const t = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return t.length > titleLimit[ch] ? `${t.slice(0, titleLimit[ch] - 1)}…` : t
}

/** Each marketplace's own field names, and which MOBI value fills them. */
export function attributeMap(p: MpProduct, ch: ChannelId, price: number, qty: number): Array<{ field: string; from: string; value?: string }> {
  const s = (...k: string[]) => spec(p, ...k)
  const m: Record<ChannelId, Array<[string, string, string | undefined]>> = {
    amazon: [['item_name', 'Title', channelTitle(p, 'amazon')], ['brand', 'Brand', p.brand], ['model_name', 'Model', p.model], ['external_product_id (EAN)', 'EAN', p.ean || undefined], ['item_sku', 'SKU', `${p.sku}-AM`], ['color', 'Spec · Colour', s('colour', 'color')], ['memory_storage_capacity', 'Spec · Storage', s('storage')], ['bullet_point1–5', 'Description + specs', `${Math.min(5, p.specs.length + 1)} points`], ['standard_price', 'Price', formatCurrency(price)], ['maximum_retail_price', 'MRP', formatCurrency(p.mrp)], ['quantity', 'Allocated stock', String(qty)], ['main_image_url', 'Photo', p.image ? '1 photo' : undefined]],
    flipkart: [['Seller SKU ID', 'SKU', `${p.sku}-FL`], ['Brand', 'Brand', p.brand], ['Model Name', 'Model', p.model], ['Color', 'Spec · Colour', s('colour', 'color')], ['Internal Storage', 'Spec · Storage', s('storage')], ['Key Features', 'Description', p.description || undefined], ['Your selling price (INR)', 'Price', String(price)], ['MRP (INR)', 'MRP', String(p.mrp)], ['Stock', 'Allocated stock', String(qty)], ['EAN/UPC', 'EAN', p.ean || undefined], ['Procurement SLA (day)', 'Settings · handling', '1']],
    meesho: [['Product Name', 'Title', channelTitle(p, 'meesho')], ['Catalog Name', 'Brand + category', `${p.brand} ${p.category}`], ['Meesho Price', 'Price', String(price)], ['MRP', 'MRP', String(p.mrp)], ['GST %', 'GST', '18'], ['HSN Code', 'HSN', p.category === 'Smartphones' ? '8517' : '8518'], ['Net Weight (gms)', 'Spec · Weight', s('weight')?.replace(/[^\d.]/g, '')], ['Inventory', 'Allocated stock', String(qty)], ['Product Description', 'Description', p.description || undefined]],
    blinkit: [['Item Name', 'Title', channelTitle(p, 'blinkit')], ['Brand', 'Brand', p.brand], ['EAN', 'EAN', p.ean || undefined], ['Unit', 'Default', '1 pc'], ['MRP', 'MRP', String(p.mrp)], ['Selling Price', 'Price', String(price)], ['Category L2', 'Category map', defaultCategoryMap.blinkit[p.category]], ['HSN / GST', 'HSN + GST', '8504 / 18%']],
    myntra: [], nykaa: [],
  }
  return m[ch].map(([field, from, value]) => ({ field, from, value }))
}

function checks(p: MpProduct) {
  return [
    { label: 'Product name is descriptive (15+ characters)', ok: p.name.length >= 15, warn: true },
    { label: 'Brand and model filled', ok: !!p.brand && !!p.model },
    { label: 'SKU is unique', ok: !!p.sku },
    { label: 'EAN / barcode present (required by Amazon, Flipkart, Blinkit)', ok: /^\d{8,14}$/.test(p.ean) },
    { label: 'Main product photo added', ok: !!p.image, warn: true },
    { label: 'At least 3 specifications', ok: p.specs.length >= 3, warn: true },
    { label: 'Selling price is not above MRP', ok: p.price <= p.mrp },
    { label: 'Price covers purchase cost', ok: p.price > p.cost },
    { label: 'Stock available to sell', ok: p.stock - p.reserved > 0, warn: true },
    { label: 'IMEI tracking set for phones and cellular tablets', ok: p.category !== 'Smartphones' || p.imeiTracked, warn: true },
  ]
}

export default function MpCatalogue() {
  const { id } = useParams()
  const navigate = useNavigate()
  const notify = useToast()
  const { products, setListing, setListingStatus, upsertProduct, settings } = useMarketplace()
  const [step, setStep] = useState(id ? 1 : 0)
  const [adding, setAdding] = useState(false)
  const [pick, setPick] = useState('')
  const product = products.find((p) => p.id === id)
  const available = product ? Math.max(0, product.stock - product.reserved) : 0
  const supported = useMemo(() => (product ? coreChannels.filter((c) => settings[c.id].categoryMap[product.category]) : []), [product, settings])
  const [chosen, setChosen] = useState<ChannelId[]>(() => (product ? coreChannels.filter((c) => settings[c.id].categoryMap[product.category]).map((c) => c.id) : []))
  const [preview, setPreview] = useState<ChannelId>('amazon')
  // Opening a product link (e.g. from Products → Prepare listings) jumps straight to validation.
  useEffect(() => {
    if (!id) { setStep(0); return }
    const p = products.find((x) => x.id === id)
    if (p) { setStep((s) => (s === 0 ? 1 : s)); setChosen(coreChannels.filter((c) => settings[c.id].categoryMap[p.category]).map((c) => c.id)) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  const price = (ch: ChannelId) => {
    const s = settings[ch]
    let v = product ? Math.round(product.price * (1 + s.markupPct / 100)) : 0
    if (s.roundTo9) v = Math.ceil(v / 10) * 10 - 1
    return product ? Math.min(v, product.mrp) : 0
  }
  const qty = (ch: ChannelId) => Math.max(0, Math.floor(available / Math.max(1, chosen.length)) - settings[ch].bufferStock)

  if (!product || step === 0) {
    return (
      <div className="space-y-4">
        <PageHeader title="Prepare & Publish Listings" subtitle="Step 3: pick a product, choose the platforms, check each platform's title, category and attributes, then submit for approval. Publishing is simulated in this demo." actions={<DemoTag />} />
        <Steps steps={STEPS} current={0} />
        <Card className="p-5">
          <p className="text-[15px] font-semibold">Step 1 — Add or choose a product</p>
          <p className="mt-1 text-[13px] text-text-muted">Start with a new product, or pick one already in the central catalogue.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>Add new product</Button>
            <select aria-label="Choose product" className="field sm:max-w-md" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose an existing product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
            </select>
            <Button variant="outline" disabled={!pick} iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => { navigate(`/ecommerce/prepare/${pick}`); setStep(1); const p = products.find((x) => x.id === pick)!; setChosen(coreChannels.filter((c) => settings[c.id].categoryMap[p.category]).map((c) => c.id)) }}>Continue</Button>
          </div>
        </Card>
        <Card className="p-5">
          <p className="mb-3 text-[13px] font-semibold">Recently added</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((p) => (
              <button key={p.id} type="button" onClick={() => { navigate(`/ecommerce/prepare/${p.id}`); setStep(1); setChosen(coreChannels.filter((c) => settings[c.id].categoryMap[p.category]).map((c) => c.id)) }} className="flex min-w-0 items-center gap-3 rounded-xl border border-border p-2.5 text-left hover:border-primary/40 hover:bg-surface-muted">
                <MpThumb product={p} /><span className="min-w-0"><span className="block truncate text-[13px] font-medium">{p.name}</span><span className="block text-[11.5px] text-text-muted">{p.category} · {Object.keys(p.listings).length} listings prepared</span></span>
              </button>
            ))}
          </div>
        </Card>
        {adding && <ProductForm onClose={() => setAdding(false)} onSaved={(p) => { notify(`${p.name} added — now validate it`); navigate(`/ecommerce/prepare/${p.id}`); setStep(1); setChosen(coreChannels.filter((c) => settings[c.id].categoryMap[p.category]).map((c) => c.id)) }} />}
      </div>
    )
  }

  const list = checks(product)
  const blocking = list.filter((c) => !c.ok && !c.warn)
  const next = () => setStep((s) => Math.min(5, s + 1))
  const back = () => setStep((s) => Math.max(1, s - 1))

  function publishDemo() {
    const now = new Date().toISOString()
    const listings = { ...product!.listings }
    for (const ch of chosen) {
      const cat = settings[ch].categoryMap[product!.category]!
      listings[ch] = { ...(listings[ch] ?? { sellerSku: `${product!.sku}-${ch.slice(0, 2).toUpperCase()}`, category: cat, qty: 0, price: 0, status: 'Draft', updatedAt: now }), category: cat, price: price(ch), status: listings[ch]?.status ?? 'Draft', updatedAt: now }
    }
    upsertProduct({ ...product!, listings }, false)
    chosen.forEach((ch) => setListing(product!.id, ch, { status: 'Ready for Review' }, 'Listing Prepared'))
    window.setTimeout(() => chosen.forEach((ch) => setListingStatus(product!.id, ch, 'Demo Listed')), 50)
    notify(`${product!.name}: demo listed on ${chosen.length} marketplace${chosen.length > 1 ? 's' : ''}`)
    setStep(5)
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Prepare & Publish Listings" crumbs={[{ label: 'E-commerce Platforms', to: '/ecommerce' }, { label: 'Prepare & Publish', to: '/ecommerce/prepare' }, { label: product.name }]} actions={<DemoTag />} />
      <Steps steps={STEPS} current={step} />

      <Card className="flex min-w-0 flex-wrap items-center gap-4 p-4">
        <MpThumb product={product} size="lg" />
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{product.name}</p><p className="text-[12.5px] text-text-muted">{product.brand} · {product.category} · <span className="font-mono">{product.sku}</span> · {formatCurrency(product.price)} · {available} available</p></div>
        <Link to="/ecommerce/prepare" onClick={() => setStep(0)} className="text-[12.5px] font-semibold text-primary">Change product</Link>
      </Card>

      {step === 1 && (
        <Card className="p-5">
          <p className="text-[15px] font-semibold">Step 2 — Validate information</p>
          <p className="mt-1 text-[13px] text-text-muted">MOBI checks the central data against what marketplaces usually require.</p>
          <ul className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
            {list.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-[13px]">
                {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : c.warn ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />}
                <span className={cn(!c.ok && !c.warn && 'text-error')}>{c.label}{!c.ok && c.warn && <span className="text-text-muted"> — recommended</span>}</span>
              </li>
            ))}
          </ul>
          {blocking.length > 0 && <p className="mt-3 rounded-lg bg-error-soft p-3 text-[12.5px] text-error">Fix {blocking.length} required item{blocking.length > 1 ? 's' : ''} in the product before continuing (Products → Edit).</p>}
        </Card>
      )}

      {step === 2 && (
        <Card className="min-w-0 p-5">
          <p className="text-[15px] font-semibold">Step 3 — Map categories</p>
          <p className="mt-1 text-[13px] text-text-muted">MOBI category <b>{product.category}</b> maps to each marketplace's own category tree. Change the defaults in Settings → Category Mapping.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-[13px]">
              <thead className="text-left text-[11.5px] uppercase tracking-wide text-text-muted"><tr><th className="py-2">Prepare</th><th className="py-2">Marketplace</th><th className="py-2">Marketplace category</th><th className="py-2">SKU on marketplace</th></tr></thead>
              <tbody className="divide-y divide-border">
                {coreChannels.map((c) => {
                  const cat = settings[c.id].categoryMap[product.category]
                  return (
                    <tr key={c.id}>
                      <td className="py-2.5"><Checkbox checked={chosen.includes(c.id)} onChange={(v) => setChosen(v ? [...chosen, c.id] : chosen.filter((x) => x !== c.id))} label={`Prepare ${c.name}`} /></td>
                      <td className="py-2.5"><span className="inline-flex items-center gap-2"><ChannelMark id={c.id} size="xs" />{c.name}</span></td>
                      <td className="py-2.5">{cat ? <span className="font-medium">{cat}</span> : <span className="text-text-muted">Not sold on {c.name} — no mapping</span>}</td>
                      <td className="py-2.5 font-mono text-[12px]">{cat ? `${product.sku}-${c.id.slice(0, 2).toUpperCase()}` : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {step === 3 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {chosen.map((ch) => (
            <Card key={ch} className="min-w-0 p-0">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3"><ChannelMark id={ch} /><span className="font-semibold">{channelById(ch).name} listing</span><span className="ml-auto text-[12.5px] tabular-nums">{formatCurrency(price(ch))} · {qty(ch)} units</span></div>
              <div className="px-4 pt-3 text-[12.5px]"><span className="text-text-muted">Title ({channelTitle(product, ch).length}/{titleLimit[ch]}):</span> <span className="font-medium">{channelTitle(product, ch)}</span></div>
              <div className="overflow-x-auto p-4 pt-2">
                <table className="w-full min-w-[420px] text-[12.5px]">
                  <thead className="text-left text-[11px] uppercase tracking-wide text-text-subtle"><tr><th className="py-1.5">{channelById(ch).name} field</th><th className="py-1.5">From MOBI</th><th className="py-1.5">Value</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {attributeMap(product, ch, price(ch), qty(ch)).map((a) => <tr key={a.field}><td className="py-1.5 font-mono text-[11.5px]">{a.field}</td><td className="py-1.5 text-text-muted">{a.from}</td><td className="max-w-[180px] truncate py-1.5" title={a.value}>{a.value ?? <Badge tone="warning">Missing</Badge>}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
          {!chosen.length && <Card className="p-6 text-center text-text-muted">No marketplace selected — go back and choose at least one.</Card>}
        </div>
      )}

      {step === 4 && (
        <Card className="min-w-0 p-0">
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border p-2">
            {chosen.map((ch) => <button key={ch} type="button" onClick={() => setPreview(ch)} className={cn('inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium', (chosen.includes(preview) ? preview : chosen[0]) === ch ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-muted')}><ChannelMark id={ch} size="xs" />{channelById(ch).name}</button>)}
          </div>
          {chosen.length > 0 && <ListingPreviewCard product={product} ch={chosen.includes(preview) ? preview : chosen[0]} price={price(chosen.includes(preview) ? preview : chosen[0])} />}
        </Card>
      )}

      {step === 5 && (
        <Card className="p-6 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-success" />
          <p className="mt-2 text-[17px] font-semibold">Demo Listed on {chosen.length} marketplace{chosen.length > 1 ? 's' : ''}</p>
          <p className="mx-auto mt-1 max-w-lg text-[13px] text-text-muted">This is a simulation. Nothing was published to Amazon, Flipkart, Meesho or Blinkit. After approval, this step sends the listing through each marketplace's official API.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">{chosen.map((ch) => <span key={ch} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-[12.5px]"><ChannelMark id={ch} size="xs" />{channelById(ch).name}<Badge tone={listingTone[product.listings[ch]?.status ?? 'Draft']}>{product.listings[ch]?.status ?? 'Draft'}</Badge></span>)}</div>
          <div className="mt-5 flex flex-wrap justify-center gap-2"><Link to="/ecommerce/listings" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-[13px] font-semibold text-white">View listings</Link><Button variant="outline" onClick={() => { setStep(0); navigate('/ecommerce/prepare') }}>List another product</Button></div>
        </Card>
      )}

      {step < 5 && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />} onClick={back} disabled={step <= 1}>Back</Button>
          {step < 4 ? <Button iconRight={<ArrowRight className="h-4 w-4" />} onClick={next} disabled={(step === 1 && blocking.length > 0) || (step >= 2 && !chosen.length)}>Next: {STEPS[step + 1]}</Button>
            : <Button icon={<CheckCircle2 className="h-4 w-4" />} onClick={publishDemo} disabled={!chosen.length}>Mark as Demo Listed</Button>}
        </div>
      )}
      {!supported.length && <p className="text-[12.5px] text-text-muted">No marketplace has a category mapping for {product.category}.</p>}
    </div>
  )
}

/** Simplified marketplace-style product page for review (illustrative only, not the marketplace's real page). */
export function ListingPreviewCard({ product: p, ch, price }: { product: MpProduct; ch: ChannelId; price: number }) {
  const c = channelById(ch)
  const off = Math.round(((p.mrp - price) / p.mrp) * 100)
  const sections: Record<ChannelId, [string, string]> = { amazon: ['About this item', 'Technical details'], flipkart: ['Highlights', 'Specifications'], meesho: ['Product Details', 'Additional details'], blinkit: ['Product Details', 'Item information'], myntra: ['Product Details', 'Specifications'], nykaa: ['Key Features', 'Specifications'] }
  const [a, b] = sections[ch]
  return (
    <div className="p-4">
      <div className="mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-semibold" style={{ background: c.color, color: c.fg }}>{c.name} — listing preview <span className="ml-auto rounded bg-white/20 px-1.5 text-[10.5px]">DEMO</span></div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
        <div className="aspect-square"><MpThumb product={p} size="xl" /></div>
        <div className="min-w-0">
          <p className="text-[17px] font-medium leading-snug">{channelTitle(p, ch)}</p>
          <p className="mt-1 text-[12.5px] text-text-muted">Brand: {p.brand} · Seller: Mobi Mobiles (Demo)</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-2"><span className="text-[24px] font-semibold tabular-nums">{formatCurrency(price)}</span>{off > 0 && <><span className="text-text-subtle line-through">{formatCurrency(p.mrp)}</span><span className="font-semibold text-success">{off}% off</span></>}</p>
          <p className="mt-0.5 text-[11.5px] text-text-muted">Inclusive of all taxes · {ch === 'blinkit' ? 'Delivery in minutes (sample)' : 'Free delivery (sample)'}</p>
          <p className="mt-4 text-[13.5px] font-semibold">{a}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px]">
            {p.description && <li>{p.description}</li>}
            {p.specs.slice(0, 4).map(([k, v]) => <li key={k}>{k}: {v}</li>)}
          </ul>
          <p className="mt-4 text-[13.5px] font-semibold">{b}</p>
          <table className="mt-1 w-full text-[12.5px]"><tbody>
            {attributeMap(p, ch, price, 0).filter((x) => x.value && !/price|quantity|stock|inventory|mrp/i.test(x.field)).slice(0, 7).map((x) => <tr key={x.field} className="border-b border-border"><td className="w-44 py-1 pr-2 font-mono text-[11.5px] text-text-muted">{x.field}</td><td className="py-1">{x.value}</td></tr>)}
          </tbody></table>
        </div>
      </div>
    </div>
  )
}
