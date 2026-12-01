import { ArrowLeftRight, ArrowRight, BarChart3, Boxes, Check, ChevronRight, FlaskConical, Globe, Headphones, Heart, IndianRupee, NotebookPen, PlugZap, ReceiptText, ShieldCheck, ShoppingCart, Smartphone, Star, Store, Watch, Wrench } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BrandMark } from '../components/layout/Logo'
import { useBrand } from '../branding/BrandProvider'
import { initialProducts as sampleProducts } from '../data/mock'
import { productSpecs } from '../data/productSpecs'
import { useDemoSession } from '../demo/session'
import { cn } from '../lib/utils'

const features = [
  { icon: ReceiptText, title: 'GST billing with IMEI', text: 'Scan, add the IMEI for every phone, take Cash, UPI, Card, EMI or Udhaar, and print a GST bill in seconds.' },
  { icon: Boxes, title: 'Stock that stays right', text: 'Live on-hand counts, reorder alerts, purchase orders and goods received, with stock value at cost and MRP.' },
  { icon: ArrowLeftRight, title: 'Exchange & used phones', text: 'Take an old phone in exchange, grade it, record the ID proof and resell it from the same counter.' },
  { icon: Wrench, title: 'Repairs desk', text: 'Job cards from received to ready, with WhatsApp updates so customers know when to come back.' },
  { icon: NotebookPen, title: 'Udhaar book', text: 'Track who owes what, collect part payments and send polite reminders without a paper khata.' },
  { icon: Globe, title: 'Your own online store', text: 'A shareable catalogue with your photos and prices. Customers order for pickup or delivery.' },
]

const steps = [
  { n: '01', title: 'Add your catalogue', text: 'Scan barcodes or import a sheet. Photos, HSN codes and GST are set for you.' },
  { n: '02', title: 'Sell at the counter', text: 'Bill phones and accessories, take any payment mode and keep every IMEI on record.' },
  { n: '03', title: 'Grow beyond the shop', text: 'Share your online store and, after integration, list on Amazon and Flipkart from one place.' },
]

const byId = (id: string) => sampleProducts.find((p) => p.id === id)!

/** Shop by Category tiles: one hero product photo each, with live item counts from the sample catalogue. */
const shopCategories = [
  { category: 'Smartphones', label: 'Smartphones', slug: 'mobiles', icon: Smartphone, photo: 'p1' },
  { category: 'Audio', label: 'Audio', slug: 'earphones', icon: Headphones, photo: 'p6' },
  { category: 'Wearables', label: 'Smartwatches', slug: 'smartwatches', icon: Watch, photo: 'p9' },
  { category: 'Accessories', label: 'Accessories', slug: 'covers', icon: ShieldCheck, photo: 'p10' },
  { category: 'Chargers', label: 'Chargers', slug: 'chargers', icon: PlugZap, photo: 'p14' },
].map((c) => ({ ...c, count: sampleProducts.filter((p) => p.category === c.category).length, image: byId(c.photo)?.image }))

/** Trending: a mix of product types, not only phones. Ratings are sample values. */
const trending = ['p1', 'p2', 'p3', 'p7', 'p9', 'p13'].map((id) => {
  const p = byId(id)
  const sp = productSpecs[id] ?? {}
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0)
  const specs = [sp.storage && sp.ram ? `${sp.ram} RAM` : undefined, sp.storage, sp.screen, sp.battery, sp.connectivity].filter(Boolean).slice(0, 3).join(' · ')
  return { ...p, specs, rating: (4.3 + ((n * 7) % 6) / 10).toFixed(1), reviews: `${(1 + ((n * 13) % 50) / 10).toFixed(1)}k` }
})

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

export default function Features() {
  const navigate = useNavigate()
  const { brand } = useBrand()
  const { user } = useDemoSession()
  const enter = () => navigate(user ? '/' : '/login')
  const { section } = useParams()
  useEffect(() => {
    if (!section) return
    const id = window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => window.clearTimeout(id)
  }, [section])

  return (
    <div className="min-h-dvh bg-surface text-text">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-chrome/95 text-chrome-fg backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/home" className="flex items-center gap-2.5">
            <BrandMark brand={brand} className="h-8 w-8 rounded-lg" />
            <span className="text-[15px] font-semibold tracking-[0.14em]">MOBI</span>
            <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-chrome">Demo</span>
          </Link>
          <nav className="ml-6 hidden items-center gap-6 text-[13.5px] text-chrome-muted lg:flex">
            <Link to="/features/categories" className="hover:text-chrome-fg">Categories</Link>
            <Link to="/features/trending" className="hover:text-chrome-fg">Trending</Link>
            <Link to="/features/features" className="hover:text-chrome-fg">Features</Link>
            <Link to="/features/how" className="hover:text-chrome-fg">How it works</Link>
            <Link to="/features/channels" className="hover:text-chrome-fg">Online & marketplaces</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => navigate('/login')} className="hidden h-9 rounded-lg px-3 text-[13.5px] font-medium text-chrome-fg hover:bg-white/10 sm:inline-flex sm:items-center">
              {user ? 'Switch account' : 'Sign in'}
            </button>
            <button type="button" onClick={enter} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3.5 text-[13.5px] font-semibold text-chrome hover:bg-white/90">
              {user ? 'Open dashboard' : 'Try the demo'} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-chrome text-chrome-fg">
        <div className="pointer-events-none absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-primary/50 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-[380px] w-[380px] rounded-full bg-accent/20 blur-[120px]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[12px] text-chrome-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Made for mobile shops in India
            </span>
            <h1 className="mt-5 text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[54px]">
              Run your mobile shop
              <br />
              <span className="bg-gradient-to-r from-[#c9b6ff] via-white to-[#e7cf97] bg-clip-text text-transparent">from one beautiful console.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-chrome-muted">
              Billing with IMEI and GST, stock, exchange, repairs, udhaar and your own online store. Mobi brings the whole counter together, on a laptop, tablet or phone.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={enter} className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 text-[15px] font-semibold text-chrome shadow-[0_8px_30px_-8px_rgba(255,255,255,0.35)] hover:bg-white/90">
                {user ? 'Open dashboard' : 'Try the live demo'} <ArrowRight className="h-4 w-4" />
              </button>
              {!user && (
                <button type="button" onClick={() => navigate('/login')} className="inline-flex h-12 items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-5 text-[15px] font-medium text-chrome-fg hover:bg-white/10">
                  <GoogleMark className="h-4 w-4" /> Continue with Google
                </button>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-chrome-muted">
              {['GST-ready invoices', 'Hindi & English', 'Works on any device'].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" />{t}</li>
              ))}
            </ul>
          </div>

        </div>
      </section>

      {/* Shop by Category */}
      <section id="categories" className="scroll-mt-20 bg-chrome px-4 py-16 text-chrome-fg sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[12px] text-chrome-muted"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Explore the range</span>
          <h2 className="mt-4 text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">Shop by <span className="text-[#e7cf97]">Category</span></h2>
          <p className="mt-2 max-w-xl text-[15px] text-chrome-muted">Phones, audio, watches and accessories — every category your counter sells, in one place.</p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {shopCategories.map(({ label, slug, icon: Icon, count, image }) => (
              <Link key={slug} to={`/products/category/${slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-chrome-raised last:col-span-2 last:aspect-[2/1] lg:last:col-span-1 lg:last:aspect-[4/5]">
                {image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                <span className="absolute inset-0 bg-gradient-to-t from-[#140d26] via-[#140d26]/40 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3">
                  <span className="grid grid-cols-1 h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 backdrop-blur"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold leading-tight text-white sm:text-[15px]">{label}</span>
                    <span className="block text-[12px] text-white/70">{count} {count === 1 ? 'item' : 'items'}</span>
                  </span>
                  <span className="hidden h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 transition group-hover:bg-accent group-hover:text-chrome sm:grid"><ChevronRight className="h-4 w-4" /></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Products */}
      <section id="trending" className="scroll-mt-20 bg-bg px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] text-text-muted"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Bestsellers this week</span>
          <h2 className="mt-4 text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">Trending <span className="text-primary">Products</span></h2>
          <p className="mt-2 max-w-xl text-[15px] text-text-muted">Popular picks across phones, audio, watches and chargers. Sample ratings and prices.</p>
          <div className="mt-8 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {trending.map((p, i) => (
              <article key={p.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgb(22_17_34/0.4)]">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#f4f3f7]">
                  {p.image && <img src={p.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  <button type="button" aria-label={`Save ${p.name}`} className="absolute right-3 top-3 grid grid-cols-1 h-9 w-9 place-items-center rounded-full bg-white/90 text-text shadow-sm hover:text-error"><Heart className="h-4 w-4" /></button>
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-text">{p.brand}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-[15.5px] font-semibold tracking-[-0.01em]">{p.name}</h3>
                  <p className="mt-0.5 line-clamp-1 text-[12.5px] text-text-muted">{p.specs || p.category}</p>
                  <p className="mt-2 flex items-center gap-1 text-[12.5px]"><Star className="h-3.5 w-3.5 fill-accent text-accent" /><span className="font-semibold">{p.rating}</span><span className="text-text-muted">({p.reviews})</span></p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <span className="whitespace-nowrap text-[19px] font-semibold tabular-nums tracking-tight">{inr(p.price)}</span>
                    {i % 3 === 2 ? (
                      <button type="button" onClick={() => navigate('/storefront')} className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-primary/40 px-3.5 text-[13px] font-semibold text-primary hover:bg-primary-soft">View details <ArrowRight className="h-3.5 w-3.5" /></button>
                    ) : (
                      <button type="button" onClick={() => navigate('/storefront')} className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#e7cf97] px-3.5 text-[13px] font-semibold text-[#1b1526] hover:bg-[#dcc184]"><ShoppingCart className="h-4 w-4" /> Add to cart</button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
        <p className="eyebrow">Everything at the counter</p>
        <h2 className="mt-2 max-w-2xl text-[28px] font-semibold leading-tight tracking-[-0.03em] sm:text-[36px]">One app for selling, stock and service, built around how Indian mobile shops actually work.</h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="group rounded-2xl border border-border bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_18px_40px_-24px_rgb(22_17_34/0.4)]">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Numbers band */}
      <section className="bg-bg">
        <div className="mx-auto grid grid-cols-1 max-w-6xl gap-px overflow-hidden px-4 py-12 sm:grid-cols-3 sm:px-6">
          {[
            { icon: IndianRupee, k: 'Every payment mode', v: 'Cash, UPI, Card, EMI and Udhaar on one bill screen' },
            { icon: ShieldCheck, k: 'GST done right', v: 'CGST + SGST or IGST split, HSN codes and GSTIN on B2B bills' },
            { icon: BarChart3, k: 'Know your numbers', v: 'Sales, margins, best sellers and stock value at a glance' },
          ].map(({ icon: Icon, k, v }) => (
            <div key={k} className="flex gap-3 p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div><p className="text-[15px] font-semibold">{k}</p><p className="mt-1 text-[13.5px] text-text-muted">{v}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] sm:text-[36px]">Set up in an afternoon.</h2>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl border border-border p-6">
              <span className="font-mono text-[13px] text-accent">{s.n}</span>
              <h3 className="mt-3 text-[18px] font-semibold tracking-[-0.01em]">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Channels */}
      <section id="channels" className="scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-[#24104f] p-6 text-white sm:p-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px]"><Store className="h-3.5 w-3.5" /> Online store & marketplaces</span>
            <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[34px]">Sell in the shop, on your own site and on marketplaces.</h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-white/75">Your online store works today. Amazon, Flipkart and other channels are shown in this demo with sample data and will connect once integration is complete.</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[['a', '#232f3e', 'Amazon'], ['f', '#2874f0', 'Flipkart'], ['m', '#d81b60', 'Myntra'], ['n', '#e91e63', 'Nykaa'], ['m', '#9c27b0', 'Meesho'], ['b', '#f6c000', 'Blinkit']].map(([l, c, name]) => (
              <div key={name} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[16px] font-bold" style={{ background: c, color: c === '#f6c000' ? '#1b1526' : '#fff' }}>{l}</span>
                <span className="text-[12px] font-medium">{name}</span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">Demo</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-bg px-4 py-16 text-center sm:px-6">
        <Smartphone className="mx-auto h-8 w-8 text-primary" />
        <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">See Mobi with a real shop’s worth of data.</h2>
        <p className="mx-auto mt-2 max-w-lg text-[15px] text-text-muted">16 products, customers, suppliers, sales and purchases are loaded so you can try every screen.</p>
        <button type="button" onClick={enter} className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-semibold text-white shadow-brand hover:bg-primary-hover">
          {user ? 'Open dashboard' : 'Try the demo'} <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      <footer className="border-t border-border bg-surface px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 text-[12.5px] text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2"><FlaskConical className="h-4 w-4 text-accent" /> Demo preview with sample data. No real payments, marketplace connections or Google accounts are used.</span>
          <span>Product photos: Wikimedia Commons (free licences), credited in Settings.</span>
        </div>
      </footer>
    </div>
  )
}

/** The multicolour "G" used on Google sign-in buttons. */
export function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
