import { BadgeCheck, CheckCircle2, ImagePlus, MapPin, RotateCcw, ShieldCheck, Star, TriangleAlert, Truck, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PlatformLogo } from '../../components/ecommerce/PlatformLogo'
import { ProductThumb } from '../../components/products/ProductThumb'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { useToast } from '../../components/ui/Toast'
import { useStore } from '../../context/StoreContext'
import { sellerAccounts } from '../../data/sellerAccounts'
import type { Platform, PlatformId, Product } from '../../data/types'
import { hsnCodes } from '../../lib/gst'
import { mapFields } from '../../data/marketplaceSchemas'
import { appliedFor } from '../../lib/smartCatalogue'
import { cn, formatCurrency } from '../../lib/utils'

type Check = { ok: boolean; warn?: boolean; text: string }

/** What a marketplace needs before a listing goes live, checked from the shop's own product data. */
function checksFor(product: Product, channel: PlatformId): Check[] {
  const free = product.stock - product.reserved
  const price = product.links?.[channel]?.price ?? product.price
  return [
    { ok: Boolean(product.image), warn: true, text: product.image ? 'Main photo added' : 'No product photo. Listings without photos get very few clicks.' },
    { ok: false, warn: true, text: 'Only 1 photo. Marketplaces recommend 5–7 (back, sides, box contents).' },
    { ok: product.description.trim().length >= 40, warn: true, text: product.description.trim().length >= 40 ? 'Description is filled in' : 'Description is too short. Add key features.' },
    { ok: /^\d{8,14}$/.test(product.barcode), text: /^\d{8,14}$/.test(product.barcode) ? 'Barcode (EAN) present' : 'Barcode (EAN) missing or invalid' },
    { ok: Boolean(hsnCodes[product.category]), text: `HSN ${hsnCodes[product.category]} set for GST` },
    { ok: price > product.cost, text: price > product.cost ? `Price is above cost (${formatCurrency(price - product.cost)} margin before fees)` : 'Price is at or below cost' },
    { ok: free > 0, text: free > 0 ? `${free} in stock to sell` : 'No stock to sell. The listing will show out of stock.' },
  ]
}

/** Stable sample numbers per product so the preview looks the same every time. */
function seeded(product: Product) {
  const n = [...product.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  const rating = 4 + ((n * 7) % 7) / 10
  const ratings = 120 + ((n * 131) % 4800)
  const mrp = Math.ceil((product.price * (1.08 + ((n % 5) * 0.03))) / 100) * 100 - 1
  return { rating, ratings, mrp, off: Math.round(((mrp - product.price) / mrp) * 100), bought: 50 + ((n * 37) % 950) }
}

/** Each marketplace's own section headings on a product page: [features, specifications]. */
const sectionLabels: Partial<Record<PlatformId, [string, string]>> = {
  amazon: ['About this item', 'Technical details'],
  flipkart: ['Highlights', 'Specifications'],
  myntra: ['Product Details', 'Specifications'],
  meesho: ['Product Details', 'Additional details'],
  nykaa: ['Key Features', 'Specifications'],
  blinkit: ['Product Details', 'Item information'],
}

const specBullets: Record<Product['category'], string[]> = {
  Smartphones: ['Dual SIM, 5G ready with the latest Android / iOS updates', 'Brand warranty: 1 year on the phone, 6 months on in-box accessories', 'Box contents: phone, USB-C cable, SIM ejector, documentation'],
  Audio: ['Bluetooth 5.x with fast pairing', 'Up to a full day of playback with the case', '1 year brand warranty'],
  Wearables: ['Heart rate, SpO2 and sleep tracking', 'Water resistant for swimming and workouts', '1 year brand warranty'],
  Accessories: ['Precise cut-outs for buttons, ports and cameras', 'Raised edges protect the screen and camera', 'Easy to fit and remove'],
  Chargers: ['BIS certified for safe charging in India', 'Protection against over-voltage and short circuit', '6 months to 1 year warranty'],
}

function deliveryDate(days: number) {
  const d = new Date(Date.parse('2026-11-18T10:00:00') + days * 864e5)
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** A product page in the general style shoppers see on Indian marketplaces, filled from Mobi's own data. */
function MarketplacePage({ product, channel }: { product: Product; channel: Platform }) {
  const s = seeded(product)
  const free = product.stock - product.reserved
  const price = product.links?.[channel.id]?.price ?? product.price
  const seller = sellerAccounts[channel.id]
  const emi = Math.round(price / 6)
  const ai = appliedFor(product.id, channel.id)
  const bullets = ai?.bullets ?? [product.description, ...specBullets[product.category]]
  const title = ai?.title ?? `${product.brand} ${product.name}${product.category === 'Smartphones' ? ' | 5G | Brand warranty' : ''}`
  const labels = sectionLabels[channel.id] ?? sectionLabels.amazon!
  const specRows = mapFields(product, channel.id, ai)
    .filter((f) => /^(Brand|Model|Barcode|HSN|SKU|Category)$|^Specs/.test(f.from) && f.current)
    .map((f) => [f.field, f.current as string])
  const accent = channel.id === 'flipkart' ? '#fb641b' : channel.brandFg

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white text-[#0f1111]">
      {/* Channel bar */}
      <div className="flex items-center gap-3 px-4 py-2.5 text-white" style={{ background: channel.brandColor }}>
        <PlatformLogo id={channel.id} size="sm" />
        <span className="text-[13px] font-semibold">{channel.marketplace}</span>
        <span className="ml-auto flex items-center gap-1 text-[11.5px] opacity-80"><MapPin className="h-3.5 w-3.5" />Deliver to New Delhi 110005</span>
      </div>
      <p className="border-b border-[#e7e7e7] px-4 py-1.5 text-[11.5px] text-[#565959]">Electronics › {product.category} › {product.brand}</p>

      <div className="grid grid-cols-1 gap-5 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_220px]">
        {/* Gallery */}
        <div className="flex items-start gap-2 md:sticky md:top-[calc(var(--header-h)+16px)] md:self-start">
          <div className="flex flex-col gap-2">
            <span className="h-12 w-12 overflow-hidden rounded-md border-2 border-[#007185]">{product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <ProductThumb category={product.category} />}</span>
            {[1, 2, 3].map((i) => <span key={i} className="flex h-12 w-12 items-center justify-center rounded-md border border-dashed border-[#c7c7c7] text-[#9a9a9a]" title="Add more photos"><ImagePlus className="h-4 w-4" /></span>)}
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden rounded-lg bg-[#f7f7f7]">
            {product.image ? <img src={product.image} alt={product.name} className="aspect-[4/5] w-full object-cover" /> : <div className="flex aspect-[4/5] items-center justify-center"><ProductThumb category={product.category} size="xl" /></div>}
            {s.off >= 10 && <span className="absolute left-2 top-2 rounded bg-[#cc0c39] px-1.5 py-0.5 text-[11px] font-bold text-white">{s.off}% off</span>}
          </div>
        </div>

        {/* Details */}
        <div className="min-w-0">
          <p className="text-[12.5px] text-[#007185]">Brand: {product.brand}</p>
          <h3 className="mt-0.5 text-[18px] font-medium leading-snug">{title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="font-medium">{s.rating.toFixed(1)}</span>
            <span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn('h-3.5 w-3.5', i <= Math.round(s.rating) ? 'fill-[#de7921] text-[#de7921]' : 'text-[#de7921]')} />)}</span>
            <span className="text-[#007185]">{s.ratings.toLocaleString('en-IN')} ratings</span>
          </div>
          <p className="mt-1 text-[12px] text-[#565959]">{s.bought}+ bought in past month</p>
          <div className="my-3 h-px bg-[#e7e7e7]" />
          <div className="flex items-baseline gap-2">
            <span className="text-[22px] font-light text-[#cc0c39]">-{s.off}%</span>
            <span className="text-[28px] font-medium tabular-nums"><span className="align-top text-[14px]">₹</span>{price.toLocaleString('en-IN')}</span>
          </div>
          <p className="text-[12.5px] text-[#565959]">M.R.P.: <span className="line-through">{formatCurrency(s.mrp)}</span></p>
          <p className="text-[12.5px]">Inclusive of all taxes</p>
          <p className="mt-1 text-[12.5px]"><span className="font-semibold">EMI</span> from {formatCurrency(emi)}/month, no cost EMI available</p>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[['Bank offer', 'Up to ₹1,500 off on select cards'], ['No cost EMI', 'Up to 6 months on cards'], ['Exchange offer', 'Up to ₹8,000 off on old phone']].map(([t, d]) => (
              <div key={t} className="rounded-lg border border-[#e7e7e7] p-2 text-[11.5px] shadow-sm"><p className="font-bold">{t}</p><p className="mt-0.5 text-[#565959]">{d}</p></div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-4 border-y border-[#e7e7e7] py-2.5 text-[11px] text-[#007185]">
            <span className="flex items-center gap-1"><RotateCcw className="h-4 w-4" />7 days replacement</span>
            <span className="flex items-center gap-1"><Truck className="h-4 w-4" />Free delivery</span>
            <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4" />1 year warranty</span>
            <span className="flex items-center gap-1"><BadgeCheck className="h-4 w-4" />GST invoice</span>
          </div>

          {ai && <p className="mt-3 inline-flex items-center gap-1 rounded bg-[#f3e8ff] px-2 py-0.5 text-[11px] font-semibold text-[#6b21a8]">✦ AI content applied from Smart Catalogue (demo)</p>}
          <p className="mt-3 text-[15px] font-bold">{labels[0]}</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-snug">{bullets.map((b) => <li key={b}>{b}</li>)}</ul>

          <p className="mt-4 text-[15px] font-bold">{labels[1]}</p>
          <p className="text-[11px] text-[#565959]">Rows use {channel.name}'s own field names from its listing template</p>
          <div className="overflow-x-auto"><table className="mt-1.5 w-full text-[12.5px]"><tbody>
            {(specRows.length ? specRows : [['Brand', product.brand], ['EAN', product.barcode], ['HSN', hsnCodes[product.category]]]).map(([k, v]) => <tr key={k} className="border-b border-[#f0f0f0]"><td className="w-44 py-1 pr-2 align-top font-mono text-[11.5px] text-[#565959]">{k}</td><td className="py-1">{v}</td></tr>)}
          </tbody></table></div>
        </div>

        {/* Buy box */}
        <div className="h-fit rounded-xl border border-[#d5d9d9] p-3.5 text-[12.5px] md:col-span-2 xl:col-span-1">
          <p className="text-[22px] font-medium tabular-nums">{formatCurrency(price)}</p>
          <p className="mt-1">FREE delivery <span className="font-bold">{deliveryDate(free > 0 ? 3 : 9)}</span></p>
          <p className={cn('mt-2 text-[16px] font-medium', free > 3 ? 'text-[#007600]' : free > 0 ? 'text-[#b12704]' : 'text-[#b12704]')}>{free > 3 ? 'In stock' : free > 0 ? `Only ${free} left in stock` : 'Currently unavailable'}</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px]">
            <dt className="text-[#565959]">Ships from</dt><dd>{channel.name}</dd>
            <dt className="text-[#565959]">Sold by</dt><dd className="text-[#007185]">{seller?.storeName ?? 'Your store'}</dd>
            <dt className="text-[#565959]">Payment</dt><dd>Secure transaction</dd>
          </dl>
          <button type="button" disabled className="mt-3 h-9 w-full cursor-default rounded-full text-[13px] font-medium" style={{ background: channel.id === 'amazon' ? '#ffd814' : accent, color: channel.id === 'amazon' ? '#0f1111' : '#fff' }}>Add to cart</button>
          <button type="button" disabled className="mt-2 h-9 w-full cursor-default rounded-full text-[13px] font-medium" style={{ background: channel.id === 'amazon' ? '#ffa41c' : channel.brandColor, color: channel.id === 'amazon' ? '#0f1111' : '#fff' }}>Buy now</button>
          <p className="mt-2 text-center text-[10.5px] text-[#565959]">Preview only, buttons are not active</p>
        </div>
      </div>
    </div>
  )
}

export default function ListingPreview() {
  const { products, platforms, pushListings, live } = useStore()
  const notify = useToast()
  const channels = platforms.filter((p) => p.connected)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(products[0]?.id ?? '')
  const [channelId, setChannelId] = useState<PlatformId>(channels.find((c) => c.id === 'amazon')?.id ?? channels[0]?.id ?? 'amazon')
  const list = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((p) => !term || `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(term))
  }, [products, query])
  const product = products.find((p) => p.id === selectedId) ?? list[0]
  const channel = channels.find((c) => c.id === channelId) ?? channels[0]

  const publish = () => {
    if (!product || !channel) return
    pushListings(channel.id)
    if (!live) notify(`Demo: ${product.name} marked as listed on ${channel.name} (simulated)`)
  }

  if (!channel) return <Card className="p-8 text-center text-sm text-text-muted">Turn on a marketplace channel in E-commerce Platforms to preview listings.</Card>

  const checks = product ? checksFor(product, channel.id) : []
  const blocking = checks.filter((c) => !c.ok && !c.warn).length
  const warnings = checks.filter((c) => !c.ok && c.warn).length
  const listed = product?.platforms.includes(channel.id)

  return (
    <>
      <PageHeader title="Listing Preview" subtitle="See how each product will look to shoppers on a marketplace, and fix the catalogue before it goes live." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="min-w-0 self-start">
          <div className="border-b border-border p-3">
            <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a product…" aria-label="Find a product" />
          </div>
          <ul className="scroll-thin flex max-h-[60vh] gap-1 overflow-auto p-2 lg:block">
            {list.map((p) => (
              <li key={p.id} className="shrink-0 lg:shrink">
                <button type="button" onClick={() => setSelectedId(p.id)} className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left', product?.id === p.id ? 'bg-primary-soft' : 'hover:bg-surface-muted')}>
                  <ProductThumb category={p.category} image={p.image} size="sm" />
                  <span className="min-w-0 max-w-[160px] lg:max-w-none">
                    <span className="block truncate text-[13px] font-medium">{p.name}</span>
                    <span className="block text-[12px] text-text-muted">{formatCurrency(p.price)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {product && (
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {channels.map((c) => (
                <button key={c.id} type="button" onClick={() => setChannelId(c.id)} className={cn('inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-[13px] font-medium', channel.id === c.id ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-text-muted hover:text-text')}>
                  <PlatformLogo id={c.id} size="xs" />{c.name}
                </button>
              ))}
              <Badge tone="warning" dot={false} className="ml-auto">Preview · sample ratings & offers</Badge>
            </div>

            <MarketplacePage product={product} channel={channel} />

            <Card className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold">Catalogue check for {channel.name}</p>
                  <p className="text-[12.5px] text-text-muted">{blocking ? `${blocking} problem${blocking > 1 ? 's' : ''} to fix before listing` : warnings ? `Ready to list · ${warnings} thing${warnings > 1 ? 's' : ''} to improve` : 'Ready to go live'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={listed ? 'success' : 'neutral'}>{listed ? 'Listed (demo)' : 'Not listed'}</Badge>
                  <Button disabled={blocking > 0} onClick={publish}>{listed ? `Update on ${channel.name}` : `List on ${channel.name}`}</Button>
                </div>
              </div>
              <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {checks.map((c) => (
                  <li key={c.text} className="flex items-start gap-2 text-[13px]">
                    {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : c.warn ? <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />}
                    <span className={cn(!c.ok && 'font-medium')}>{c.text}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
