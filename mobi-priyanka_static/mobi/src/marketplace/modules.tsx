/**
 * Shared pieces that make the two online-selling modules distinct and easy to tell apart:
 *  - Marketplace Hub  (/marketplace) — MONITOR the overall marketplace business.
 *  - E-commerce Platforms (/ecommerce) — OPERATE each platform: connect, list, price, stock, settings.
 * Both read the same marketplace store, so numbers always agree.
 */
import { ArrowRight, Check, Info, Settings2, Activity } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cn } from '../lib/utils'
import type { Product } from '../data/types'
import type { MpCategory, MpProduct } from './seed'

export type ModuleId = 'hub' | 'ops'

/** Small (i) tooltip: hover, focus or tap shows a short explanation. */
export function InfoTip({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <span className={cn('relative inline-flex align-middle', className)}>
      <button
        type="button"
        aria-label="What is this?"
        aria-describedby={open ? id : undefined}
        className="grid grid-cols-1 h-5 w-5 place-items-center rounded-full text-text-subtle hover:bg-surface-muted hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((v) => !v) }}
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span id={id} role="tooltip" className="absolute left-1/2 top-full z-40 mt-1.5 w-60 -translate-x-1/2 rounded-lg bg-[#1d1733] px-3 py-2 text-[12px] font-normal leading-snug text-white shadow-lg">
          {text}
        </span>
      )}
    </span>
  )
}

/** Redirect an old route to its new home (works with the hash router and react-router). */
export function Redirect({ to }: { to: string }) {
  const navigate = useNavigate()
  useEffect(() => { navigate(to, { replace: true }) }, [navigate, to])
  return null
}

const identity: Record<ModuleId, { name: string; verb: string; line: string; use: string[]; notFor: string; other: { to: string; label: string; hint: string }; icon: ReactNode; accent: string; chip: string }> = {
  hub: {
    name: 'Marketplace Hub',
    verb: 'Monitor',
    line: 'See your whole marketplace business in one place — which accounts are connected, how much you sold, which orders need attention and whether stock and sync are healthy.',
    use: ['Check sales and orders across all marketplaces', 'Track orders to delivery', 'Watch combined stock and sync health'],
    notFor: 'Listing products, changing prices or connecting a platform happens in E-commerce Platforms.',
    other: { to: '/ecommerce', label: 'Go to E-commerce Platforms', hint: 'Connect platforms and manage listings' },
    icon: <Activity className="h-5 w-5" />,
    accent: 'border-sky-500/25',
    chip: 'bg-sky-100 text-sky-800',
  },
  ops: {
    name: 'E-commerce Platforms',
    verb: 'Set up & list',
    line: 'Work on one platform at a time — connect your seller account, prepare and publish product listings, and set each platform’s prices, stock rules, content and settings.',
    use: ['Connect Amazon, Flipkart, Meesho, Blinkit', 'Prepare, publish and fix listings', 'Platform prices, stock rules and settings'],
    notFor: 'To see overall sales, orders and marketplace performance, open Marketplace Hub.',
    other: { to: '/marketplace', label: 'Go to Marketplace Hub', hint: 'Monitor sales, orders and sync health' },
    icon: <Settings2 className="h-5 w-5" />,
    accent: 'border-primary/20',
    chip: 'bg-primary-soft text-primary',
  },
}

/** Identity banner at the top of each module: what it is for, what it is not for, and the way to the other one. */
export function ModuleBanner({ module }: { module: ModuleId }) {
  const m = identity[module]
  // Open by default on wide screens; on phones it starts collapsed so the work is visible first. The choice is remembered.
  const [open, setOpen] = useState(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem(`mobi:module-help:${module}`) } catch { /* storage unavailable */ }
    return saved ? saved === 'shown' : typeof window !== 'undefined' && window.innerWidth >= 1024
  })
  const toggle = () => { setOpen((v) => { try { localStorage.setItem(`mobi:module-help:${module}`, v ? 'hidden' : 'shown') } catch { /* ignore */ } return !v }) }
  return (
    <section aria-label={`${m.name} — what this section is for`} className={cn('mb-4 rounded-2xl border bg-surface p-4 sm:p-5', m.accent)}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 xl:grid-cols-[auto_minmax(0,1fr)_auto]">
        <span className={cn('grid grid-cols-1 h-10 w-10 shrink-0 place-items-center rounded-xl', m.chip)}>{m.icon}</span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[19px] font-semibold leading-tight sm:text-[21px]">{m.name}</p>
            <span className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-bold uppercase tracking-wide', m.chip)}>{m.verb}</span>
            <span className="rounded-md bg-warning-soft px-2 py-0.5 text-[11.5px] font-semibold text-warning">Demo data · no real marketplace connected</span>
          </div>
          <p className="mt-1 max-w-3xl text-[13.5px] text-text-muted">{m.line}</p>
        </div>
        <div className="col-span-full flex min-w-0 max-w-full flex-wrap items-center gap-2 xl:col-span-1">
          <Link to={m.other.to} title={m.other.hint} className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-[13px] font-semibold hover:border-primary/50">
            {m.other.label} <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
          <button type="button" onClick={toggle} className="min-h-11 rounded-lg px-2 text-[12.5px] font-medium text-text-muted hover:bg-surface-muted" aria-expanded={open}>{open ? 'Hide guide' : 'How it works'}</button>
        </div>
      </div>
      {open && (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="rounded-xl bg-surface/80 p-3 text-[13px]">
            <p className="mb-1.5 font-semibold">Use {m.name} to</p>
            <ul className="space-y-1">{m.use.map((u) => <li key={u} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{u}</li>)}</ul>
            <p className="mt-2 text-[12.5px] text-text-muted">{m.notFor}</p>
          </div>
          <WorkflowStrip current={module} />
        </div>
      )}
    </section>
  )
}

const steps: Array<{ n: number; title: string; text: string; to: string; module: ModuleId | 'products' }> = [
  { n: 1, title: 'Add products', text: 'In MOBI Products (your shop catalogue)', to: '/products', module: 'products' },
  { n: 2, title: 'Connect platforms', text: 'Amazon, Flipkart, Meesho, Blinkit', to: '/ecommerce', module: 'ops' },
  { n: 3, title: 'Prepare & publish listings', text: 'Through E-commerce Platforms', to: '/ecommerce/prepare', module: 'ops' },
  { n: 4, title: 'Monitor the business', text: 'Orders, sales, stock in Marketplace Hub', to: '/marketplace', module: 'hub' },
  { n: 5, title: 'Track sync & performance', text: 'Sync health and marketplace results', to: '/marketplace/performance', module: 'hub' },
]

/** The 5-step product-to-marketplace workflow; the current module's steps are highlighted. */
export function WorkflowStrip({ current }: { current?: ModuleId }) {
  return (
    <ol aria-label="Online selling workflow" className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
      {steps.map((s) => {
        const here = s.module === current
        return (
          <li key={s.n} className="min-w-0">
            <Link to={s.to} className={cn('flex h-full min-w-0 gap-2 rounded-xl border p-2.5 text-left transition-colors sm:flex-col sm:gap-1', here ? 'border-primary/40 bg-surface shadow-sm' : 'border-border/70 bg-surface/60 hover:border-primary/30')}>
              <span className={cn('grid grid-cols-1 h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold', here ? 'bg-primary text-white' : 'bg-surface-muted text-text-muted')}>{s.n}</span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-semibold leading-tight">{s.title}</span>
                <span className="block text-[11.5px] leading-snug text-text-muted">{s.text}</span>
                {here && <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-wide text-primary">You are here</span>}
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

/** Map a MOBI shop product (Products page) into the marketplace catalogue model. */
export function fromShopProduct(p: Product, existingIds: string[]): MpProduct {
  const n = p.name.toLowerCase()
  const category: MpCategory =
    p.category === 'Smartphones' ? (/(tab|ipad|pad)\b/.test(n) ? 'Tablets' : 'Smartphones')
      : p.category === 'Wearables' ? 'Smartwatches'
        : p.category === 'Chargers' ? 'Chargers'
          : p.category === 'Audio' ? (/headphone|wh-|over-ear/.test(n) ? 'Headphones' : 'Earphones')
            : /case|cover|glass|guard|protector/.test(n) ? 'Covers & Glass' : 'Accessories'
  let id = `shop-${p.id}`
  while (existingIds.includes(id)) id = `${id}x`
  const model = p.name.replace(new RegExp(`^${p.brand}\\s*`, 'i'), '').trim() || p.name
  return {
    id,
    name: p.name,
    brand: p.brand,
    model,
    sku: p.sku,
    ean: /^\d{8,14}$/.test(p.barcode) ? p.barcode : '',
    category,
    description: p.description,
    specs: [],
    cost: p.cost,
    price: p.price,
    mrp: Math.max(p.price, Math.round(p.price * 1.08 / 100) * 100),
    stock: p.stock,
    reserved: 0,
    reorder: p.reorderLevel,
    imeiTracked: category === 'Smartphones' || category === 'Tablets',
    imeis: [],
    image: p.image,
    listings: {},
    createdAt: new Date().toISOString(),
  }
}

/** Redirect that keeps the last path segment, e.g. /marketplace/settings/amazon → /ecommerce/settings/amazon. */
export function ParamRedirect({ to }: { to: string }) {
  const params = useParams<Record<string, string>>()
  const last = Object.values(params).filter(Boolean).pop()
  return <Redirect to={last ? `${to}/${last}` : to} />
}
