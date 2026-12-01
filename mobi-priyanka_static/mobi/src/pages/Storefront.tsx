import { ArrowLeft, CheckCircle2, Clock, MapPin, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BrandMark } from '../components/layout/Logo'
import { useShopPhotos } from '../lib/shopPhotos'
import { Link } from 'react-router-dom'
import { useBrand } from '../branding/BrandProvider'
import { ProductThumb } from '../components/products/ProductThumb'
import { whatsappHref } from '../components/share/WhatsAppButton'
import { useStore } from '../context/StoreContext'
import { categories } from '../data/mock'
import type { PlatformOrder, Product } from '../data/types'
import { cn, formatCurrency } from '../lib/utils'
import { useStorefrontSettings } from '../storefront/settings'

type Fulfilment = 'Store pickup' | 'Home delivery'

/** The shop's own customer-facing store: browse, add to cart, order for pickup or delivery. */
export default function Storefront() {
  const { products, placeStoreOrder } = useStore()
  const { brand, store } = useBrand()
  const shopPhotos = useShopPhotos(store.id)
  const [settings] = useStorefrontSettings()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [cart, setCart] = useState<Record<string, number>>({})
  const [checkout, setCheckout] = useState(false)
  const [placed, setPlaced] = useState<PlatformOrder | null>(null)
  const [fulfilment, setFulfilment] = useState<Fulfilment>(settings.pickup ? 'Store pickup' : 'Home delivery')
  const payments = [settings.payAtStore && fulfilment === 'Store pickup' && 'Pay at store', settings.cod && fulfilment === 'Home delivery' && 'Cash on delivery', settings.upi && 'UPI'].filter(Boolean) as string[]
  const [payment, setPayment] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', address: '' })
  const [error, setError] = useState('')

  const available = (product: Product) => Math.max(0, product.stock - product.reserved)
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((p) => (category === 'All' || p.category === category) && (!term || `${p.name} ${p.brand}`.toLowerCase().includes(term)))
  }, [products, query, category])

  const lines = Object.entries(cart).flatMap(([id, qty]) => {
    const product = products.find((p) => p.id === id)
    return product && qty > 0 ? [{ product, qty }] : []
  })
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
  const fee = fulfilment === 'Home delivery' && subtotal < settings.freeDeliveryAbove ? settings.deliveryFee : 0
  const total = subtotal + fee
  const chosenPayment = payments.includes(payment) ? payment : payments[0] ?? ''

  const change = (product: Product, delta: number) =>
    setCart((current) => {
      const next = Math.min(available(product), Math.max(0, (current[product.id] ?? 0) + delta))
      return { ...current, [product.id]: next }
    })

  const orderText = () =>
    [
      `New order for ${brand.name} (${store.name})`,
      ...lines.map((l) => `• ${l.product.name} × ${l.qty} = ${formatCurrency(l.product.price * l.qty)}`),
      fee ? `Delivery: ${formatCurrency(fee)}` : '',
      `Total: ${formatCurrency(total)}`,
      `${fulfilment}${fulfilment === 'Home delivery' && form.address ? `: ${form.address}` : ''}`,
      `Payment: ${chosenPayment}`,
      form.name ? `Name: ${form.name} ${form.phone}` : '',
    ]
      .filter(Boolean)
      .join('\n')

  const place = () => {
    if (!form.name.trim()) return setError('Enter your name')
    if (form.phone.replace(/\D/g, '').length < 10) return setError('Enter a 10-digit mobile number')
    if (fulfilment === 'Home delivery' && !form.address.trim()) return setError('Enter the delivery address')
    setError('')
    const order = placeStoreOrder({
      customer: `${form.name.trim()} · ${form.phone.trim()}`,
      amount: total,
      address: fulfilment === 'Home delivery' ? form.address.trim() : `Pickup at ${store.name}`,
      delivery: fulfilment,
      lines: lines.map((l) => ({ productId: l.product.id, name: l.product.name, sku: l.product.sku, qty: l.qty, price: l.product.price })),
    })
    setPlaced(order)
    setCart({})
    setCheckout(false)
  }

  return (
    <div className="min-h-full bg-bg">
      <div className="bg-text px-4 py-2 text-xs text-bg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <span>Customer view of your online store</span>
          <Link to="/online-store" className="inline-flex items-center gap-1 font-semibold underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Mobi
          </Link>
        </div>
      </div>

      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl space-y-3 px-4 py-5">
          {shopPhotos.length > 0 && (
            <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4" aria-label="Shop photos">
              {shopPhotos.map((src, i) => <img key={i} src={src} alt={`${brand.name} shop photo ${i + 1}`} className="h-36 w-auto max-w-[80vw] shrink-0 snap-start rounded-xl border border-border object-cover sm:h-44" />)}
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark brand={brand} className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight">{brand.name} · {store.name}</h1>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-muted">
                <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{store.address || 'Address not set'}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" />{settings.hours}</span>
              </p>
              </div>
            </div>
            <span className={cn('rounded-full px-3 py-1 text-xs font-bold', settings.open ? 'bg-success-soft text-success' : 'bg-error-soft text-error')}>{settings.open ? 'Taking orders' : 'Closed for orders'}</span>
          </div>
          {settings.note && <p className="rounded-control bg-primary-soft px-3 py-2 text-sm font-medium text-primary">{settings.note}</p>}
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input id="sf-search" className="field pl-9" placeholder="Search phones, earbuds, chargers…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search the store" />
          </label>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {['All', ...categories].map((c) => (
              <button key={c} type="button" onClick={() => setCategory(c)} className={cn('shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold', category === c ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface text-text-muted hover:border-primary')}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-5">
        {placed && (
          <div className="mb-5 flex flex-col gap-3 rounded-card border border-success/40 bg-success-soft p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" />
              <div>
                <p className="font-bold">Order #{placed.id} placed</p>
                <p className="text-sm text-text-muted">{placed.delivery === 'Store pickup' ? 'The shop will message you when it is ready to collect.' : 'The shop will call to confirm delivery time.'} Total {formatCurrency(placed.amount)}.</p>
              </div>
            </div>
            <button type="button" className="text-sm font-semibold text-primary hover:underline" onClick={() => setPlaced(null)}>Dismiss</button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((product) => {
            const left = available(product)
            const qty = cart[product.id] ?? 0
            return (
              <article key={product.id} className="flex flex-col rounded-card border border-border bg-surface p-3">
                <div className="aspect-square w-full"><ProductThumb category={product.category} image={product.image} brand={product.brand} size="xl" /></div>
                {product.image && <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-text-subtle">{product.brand}</p>}
                <p className={cn('line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug', !product.image && 'mt-3')}>{product.name}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-base font-bold tabular-nums tracking-tight">{formatCurrency(product.price)}</span>
                  {left === 0 ? <span className="text-xs font-semibold text-error">Out of stock</span> : left <= 3 ? <span className="text-xs font-semibold text-warning">Only {left} left</span> : null}
                </div>
                <div className="mt-3">
                  {qty === 0 ? (
                    <button type="button" disabled={left === 0 || !settings.open} onClick={() => change(product, 1)} className="h-9 w-full rounded-control bg-primary text-sm font-bold text-primary-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                      Add
                    </button>
                  ) : (
                    <div className="flex h-9 items-center justify-between rounded-control border border-primary">
                      <button type="button" aria-label="Remove one" className="flex h-full w-9 items-center justify-center text-primary" onClick={() => change(product, -1)}><Minus className="h-4 w-4" /></button>
                      <span className="text-sm font-bold">{qty}</span>
                      <button type="button" aria-label="Add one" className="flex h-full w-9 items-center justify-center text-primary disabled:opacity-40" disabled={qty >= left} onClick={() => change(product, 1)}><Plus className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
        {shown.length === 0 && <p className="py-16 text-center text-sm text-text-muted">Nothing matches your search.</p>}
      </main>

      {count > 0 && !checkout && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <button type="button" onClick={() => setCheckout(true)} className="mx-auto flex h-12 w-full max-w-5xl items-center justify-between rounded-control bg-primary px-4 font-bold text-primary-fg">
            <span className="inline-flex items-center gap-2"><ShoppingBag className="h-5 w-5" />{count} item{count > 1 ? 's' : ''}</span>
            <span>{formatCurrency(subtotal)} · View cart</span>
          </button>
        </div>
      )}

      {checkout && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label="Your cart">
          <div className="scroll-thin max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-5 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Your order</h2>
              <button type="button" aria-label="Close cart" onClick={() => setCheckout(false)} className="text-text-muted hover:text-text"><X className="h-5 w-5" /></button>
            </div>
            <ul className="divide-y divide-border">
              {lines.map(({ product, qty }) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate">{product.name} × {qty}</span>
                  <span className="shrink-0 font-semibold">{formatCurrency(product.price * qty)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {(['Store pickup', 'Home delivery'] as Fulfilment[]).filter((f) => (f === 'Store pickup' ? settings.pickup : settings.delivery)).map((f) => (
                <button key={f} type="button" onClick={() => setFulfilment(f)} className={cn('rounded-control border px-3 py-2 text-sm font-semibold', fulfilment === f ? 'border-primary bg-primary-soft text-primary' : 'border-border')}>{f}</button>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              <input id="sf-name" className="field" placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Your name" />
              <input id="sf-phone" className="field" inputMode="tel" placeholder="Mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label="Mobile number" />
              {fulfilment === 'Home delivery' && <textarea id="sf-address" className="field min-h-[72px] py-2" placeholder="House no., street, area, pincode" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} aria-label="Delivery address" />}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {payments.map((p) => (
                <button key={p} type="button" onClick={() => setPayment(p)} className={cn('rounded-full border px-3 py-1.5 text-sm font-semibold', chosenPayment === p ? 'border-primary bg-primary-soft text-primary' : 'border-border text-text-muted')}>{p}</button>
              ))}
            </div>

            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-text-muted">Items</dt><dd>{formatCurrency(subtotal)}</dd></div>
              {fulfilment === 'Home delivery' && <div className="flex justify-between"><dt className="text-text-muted">Delivery{fee === 0 ? ' (free)' : ''}</dt><dd>{formatCurrency(fee)}</dd></div>}
              <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold"><dt>Total</dt><dd className="text-primary">{formatCurrency(total)}</dd></div>
            </dl>
            {fulfilment === 'Home delivery' && fee > 0 && <p className="mt-1 text-xs text-text-muted">Free delivery above {formatCurrency(settings.freeDeliveryAbove)}.</p>}

            {error && <p className="mt-3 text-sm font-semibold text-error">{error}</p>}
            <div className="mt-4 grid grid-cols-1 gap-2">
              <button type="button" onClick={place} className="h-12 rounded-control bg-primary font-bold text-primary-fg hover:opacity-90">Place order · {formatCurrency(total)}</button>
              <p className="text-center text-xs text-text-muted">Demo store: orders are sample data and no payment is taken.</p>
              <a href={whatsappHref(settings.whatsapp, orderText())} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center rounded-control border border-[#25D366] text-sm font-bold text-text hover:bg-[#25D366]/10">
                Or order on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
