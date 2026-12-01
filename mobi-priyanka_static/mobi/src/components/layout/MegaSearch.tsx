import { ArrowLeftRight, ArrowRight, ClipboardList, Clock, CornerDownLeft, Factory, FileText, Globe, History, NotebookPen, Package, PackagePlus, Plus, ReceiptText, Search, ShoppingCart, Sparkles, Truck, UserCog, UserPlus, Users, Wrench, X, type LucideIcon } from 'lucide-react'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { saleTotal, useBusiness } from '../../context/BusinessContext'
import { useShopOps } from '../../context/ShopOpsContext'
import { stockStatus, useStore } from '../../context/StoreContext'
import type { Product } from '../../data/types'
import { useLang } from '../../i18n'
import { cn, formatCurrency, formatDate } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { navItems } from './nav'

type Scope = 'All' | 'Products' | 'Customers' | 'Bills' | 'Orders' | 'Repairs' | 'Used phones' | 'Udhaar' | 'Suppliers' | 'Purchases' | 'Staff' | 'Pages' | 'Actions'
const scopes: Scope[] = ['All', 'Products', 'Customers', 'Bills', 'Orders', 'Repairs', 'Used phones', 'Udhaar', 'Suppliers', 'Purchases', 'Staff', 'Pages', 'Actions']

interface Hit {
  key: string
  scope: Exclude<Scope, 'All'>
  title: string
  meta: string
  score: number
  icon: LucideIcon
  image?: string
  go: () => void
  preview: () => ReactNode
}

const RECENT_KEY = 'mobi:recent-searches'
const readRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] }
}

/** Every word must appear somewhere in the fields; earlier fields and prefix matches score higher. */
function score(terms: string[], fields: Array<string | undefined>): number {
  if (!terms.length) return 0
  const hay = fields.map((f) => (f ?? '').toLowerCase())
  let total = 0
  for (const t of terms) {
    let best = 0
    hay.forEach((h, i) => {
      const at = h.indexOf(t)
      if (at < 0) return
      const weight = Math.max(1, 10 - i * 2) * (at === 0 ? 3 : h[at - 1] === ' ' ? 2 : 1)
      best = Math.max(best, weight)
    })
    if (!best) return 0
    total += best
  }
  return total
}

function Hl({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig')
  return <>{text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded-sm bg-accent-soft px-0.5 text-text">{part}</mark> : <Fragment key={i}>{part}</Fragment>))}</>
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <div className="flex justify-between gap-3 py-1.5 text-[12.5px]"><dt className="text-text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
}

function ProductPreview({ p, onAdd }: { p: Product; onAdd: () => void }) {
  const status = stockStatus(p)
  return (
    <div>
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#f4f3f7]">{p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}</div>
      <p className="eyebrow mt-3">{p.brand} · {p.category}</p>
      <p className="mt-0.5 text-[15px] font-semibold leading-snug">{p.name}</p>
      <div className="mt-1 flex items-center gap-2"><span className="text-[18px] font-semibold tabular-nums">{formatCurrency(p.price)}</span><Badge tone={status === 'In Stock' ? 'success' : status === 'Low Stock' ? 'warning' : 'error'}>{p.stock} in stock</Badge></div>
      <dl className="mt-2 divide-y divide-border border-y border-border"><Row k="SKU" v={<span className="font-mono">{p.sku}</span>} /><Row k="Barcode" v={<span className="font-mono">{p.barcode}</span>} /><Row k="Margin" v={`${Math.round(((p.price - p.cost) / p.price) * 100)}%`} /></dl>
      <button type="button" disabled={p.stock === 0} onClick={onAdd} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[13px] font-semibold text-white shadow-brand hover:bg-primary-hover disabled:opacity-50">
        <ShoppingCart className="h-4 w-4" /> Add to bill
      </button>
    </div>
  )
}

/** One search box for everything in the shop: products, people, bills, orders, repairs, stock, pages and actions. */
export function MegaSearch({ onClose, autoFocus }: { onClose?: () => void; autoFocus?: boolean }) {
  const navigate = useNavigate()
  const { t } = useLang()
  const { products, customers, orders, addToCart } = useStore()
  const { sales, purchases, suppliers, staff } = useBusiness()
  const { repairs, usedPhones, ledger, dueFor } = useShopOps()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<Scope>('All')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>(readRecent)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const terms = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query])

  const close = useCallback(() => {
    setOpen(false)
    onClose?.()
  }, [onClose])

  const remember = useCallback((q: string) => {
    const text = q.trim()
    if (!text) return
    setRecent((r) => {
      const next = [text, ...r.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, 6)
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
      return next
    })
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        input.current?.focus()
        setOpen(true)
      }
    }
    const onPointer = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointer)
    if (autoFocus) { input.current?.focus(); setOpen(true) }
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [autoFocus])

  const hits = useMemo<Hit[]>(() => {
    const out: Hit[] = []
    const done = (to: string) => () => { remember(query); setQuery(''); close(); navigate(to) }
    const push = (h: Omit<Hit, 'score'>, fields: Array<string | undefined>) => {
      const s = terms.length ? score(terms, fields) : 0
      if (terms.length && !s) return
      out.push({ ...h, score: s })
    }

    const actions: Array<[string, string, LucideIcon, string]> = [
      ['New bill', 'Open POS and start billing', ReceiptText, '/pos'],
      ['Add product', 'Scan or type a new product', PackagePlus, '/products/add?mode=manual'],
      ['New purchase order', 'Order stock from a supplier', ClipboardList, '/purchases'],
      ['New repair job', 'Create a job card', Wrench, '/repairs'],
      ['Buy or exchange a used phone', 'Grade, record ID and add to stock', ArrowLeftRight, '/exchange'],
      ['Record udhaar', 'Credit sale or payment received', NotebookPen, '/udhaar'],
      ['Add customer', 'Save a customer for offers', UserPlus, '/customers'],
      ['Open online store', 'See your store as customers do', Globe, '/storefront'],
    ]
    actions.forEach(([title, meta, icon, to]) => push({ key: `a-${title}`, scope: 'Actions', title, meta, icon, go: done(to), preview: () => <p className="text-[13px] text-text-muted">{meta}.</p> }, [title, meta]))

    navItems.forEach((n) => push({ key: `pg-${n.to}`, scope: 'Pages', title: t(n.label), meta: t(n.group), icon: n.icon, go: done(n.to), preview: () => <p className="text-[13px] text-text-muted">Go to {t(n.label)}.</p> }, [t(n.label), n.label, n.group]))

    products.forEach((p) => push({
      key: `p-${p.id}`, scope: 'Products', title: p.name, meta: `${p.brand} · ${formatCurrency(p.price)} · ${p.stock} in stock`, icon: Package, image: p.image,
      go: done(`/products?q=${encodeURIComponent(p.name)}`),
      preview: () => <ProductPreview p={p} onAdd={() => { addToCart(p.id); remember(query); setQuery(''); close(); navigate('/pos') }} />,
    }, [p.name, p.brand, p.sku, p.barcode, p.category, p.description]))

    customers.forEach((c) => {
      const due = dueFor(c.id)
      push({
        key: `c-${c.id}`, scope: 'Customers', title: c.name, meta: `${c.phone}${due > 0 ? ` · owes ${formatCurrency(due)}` : ''}`, icon: Users,
        go: done(`/customers/${c.id}`),
        preview: () => (
          <div>
            <div className="flex items-center gap-3"><span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-[14px] font-semibold text-white">{c.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div><p className="font-semibold">{c.name}</p><p className="text-[12.5px] text-text-muted">{c.phone}</p></div></div>
            <dl className="mt-3 divide-y divide-border border-y border-border"><Row k="Total purchases" v={formatCurrency(c.totalPurchase)} /><Row k="Last visit" v={formatDate(c.lastPurchase)} /><Row k="Udhaar due" v={due > 0 ? <span className="text-error">{formatCurrency(due)}</span> : 'Nil'} /><Row k="Email" v={c.email || '—'} /></dl>
          </div>
        ),
      }, [c.name, c.phone, c.email, c.address])
    })

    sales.forEach((s) => {
      const items = s.lines.map((l) => products.find((p) => p.id === l.productId)).filter(Boolean) as Product[]
      push({
        key: `s-${s.id}`, scope: 'Bills', title: `${s.id} · ${s.customer}`, meta: `${formatCurrency(saleTotal(s))} · ${s.payment} · ${formatDate(s.date)}`, icon: ReceiptText, image: items[0]?.image,
        go: done('/sales'),
        preview: () => (
          <div>
            <p className="font-semibold">{s.id}</p><p className="text-[12.5px] text-text-muted">{s.customer} · {formatDate(s.date, true)}</p>
            <ul className="mt-3 space-y-2">{s.lines.map((l) => { const p = products.find((x) => x.id === l.productId); return <li key={l.productId} className="flex items-center gap-2.5 text-[12.5px]">{p?.image && <img src={p.image} alt="" className="h-9 w-9 rounded-lg object-cover" />}<span className="flex-1 truncate">{p?.name} × {l.qty}</span><span className="tabular-nums">{formatCurrency(l.price * l.qty)}</span></li> })}</ul>
            <p className="mt-3 flex justify-between border-t border-border pt-2 text-[13px] font-semibold"><span>Total · {s.payment}</span><span>{formatCurrency(saleTotal(s))}</span></p>
          </div>
        ),
      }, [s.id, s.customer, s.phone, ...items.map((p) => p.name)])
    })

    orders.forEach((o) => push({
      key: `o-${o.id}`, scope: 'Orders', title: `${o.id} · ${o.customer}`, meta: `${o.platform} · ${formatCurrency(o.amount)} · ${o.status}`, icon: Truck,
      go: done(o.platform === 'store' ? '/online-store/orders' : '/marketplace/orders'),
      preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Channel" v={<span className="capitalize">{o.platform} (demo)</span>} /><Row k="Status" v={o.status} /><Row k="Amount" v={formatCurrency(o.amount)} /><Row k="Courier" v={o.courier || '—'} /><Row k="Tracking" v={<span className="font-mono">{o.trackingId || '—'}</span>} /></dl>,
    }, [o.id, o.customer, o.trackingId, o.platform, o.address]))

    repairs.forEach((r) => push({
      key: `r-${r.id}`, scope: 'Repairs', title: `${r.id} · ${r.device}`, meta: `${r.customer} · ${r.status}`, icon: Wrench,
      go: done('/repairs'),
      preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Customer" v={r.customer} /><Row k="Phone" v={r.phone} /><Row k="Issue" v={r.issue} /><Row k="Status" v={r.status} /><Row k="Promised" v={formatDate(r.promised)} /><Row k="IMEI" v={<span className="font-mono">{r.imei || '—'}</span>} /></dl>,
    }, [r.id, r.device, r.customer, r.phone, r.imei, r.issue]))

    usedPhones.forEach((u) => push({
      key: `u-${u.id}`, scope: 'Used phones', title: `${u.model} ${u.storage}`, meta: `${u.grade} · ${u.status} · ${formatCurrency(u.sellPrice)}`, icon: ArrowLeftRight,
      go: done('/exchange'),
      preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Grade" v={u.grade} /><Row k="Bought from" v={u.seller} /><Row k="Bought for" v={formatCurrency(u.buyPrice)} /><Row k="Selling at" v={formatCurrency(u.sellPrice)} /><Row k="IMEI" v={<span className="font-mono">{u.imei}</span>} /></dl>,
    }, [u.model, u.imei, u.seller, u.storage]))

    const owing = new Map<string, { name: string; phone: string; id: string }>()
    ledger.forEach((e) => owing.set(e.customerId, { name: e.customerName, phone: e.phone, id: e.customerId }))
    owing.forEach((a) => {
      const due = dueFor(a.id)
      push({ key: `l-${a.id}`, scope: 'Udhaar', title: a.name, meta: due > 0 ? `Owes ${formatCurrency(due)}` : 'Settled', icon: NotebookPen, go: done('/udhaar'), preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Phone" v={a.phone} /><Row k="Due now" v={due > 0 ? <span className="text-error">{formatCurrency(due)}</span> : 'Nil'} /></dl> }, [a.name, a.phone])
    })

    suppliers.forEach((s) => push({
      key: `sp-${s.id}`, scope: 'Suppliers', title: s.name, meta: `${s.city} · ${s.balance > 0 ? `you owe ${formatCurrency(s.balance)}` : 'settled'}`, icon: Factory,
      go: done('/suppliers'),
      preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Contact" v={s.contact} /><Row k="Phone" v={s.phone} /><Row k="GSTIN" v={<span className="font-mono">{s.gstin}</span>} /><Row k="Credit" v={`${s.terms} days`} /><Row k="You owe" v={formatCurrency(s.balance)} /></dl>,
    }, [s.name, s.contact, s.city, s.gstin, s.phone, ...s.categories]))

    purchases.forEach((po) => {
      const sup = suppliers.find((s) => s.id === po.supplierId)
      push({ key: `po-${po.id}`, scope: 'Purchases', title: `${po.id} · ${sup?.name ?? ''}`, meta: `${po.status} · expected ${formatDate(po.expected)}`, icon: ClipboardList, go: done('/purchases'), preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Supplier" v={sup?.name} /><Row k="Status" v={po.status} /><Row k="Products" v={po.lines.length} /><Row k="Value" v={formatCurrency(po.lines.reduce((a, l) => a + l.qty * l.cost, 0))} /></dl> }, [po.id, sup?.name, po.status])
    })

    staff.forEach((m) => push({ key: `st-${m.id}`, scope: 'Staff', title: m.name, meta: `${m.role}${m.active ? '' : ' · inactive'}`, icon: UserCog, go: done('/staff'), preview: () => <dl className="divide-y divide-border border-y border-border"><Row k="Role" v={m.role} /><Row k="Phone" v={m.phone} /><Row k="Sales this month" v={formatCurrency(m.monthSales)} /></dl> }, [m.name, m.role, m.phone, m.email]))

    return out
  }, [terms, query, products, customers, sales, orders, repairs, usedPhones, ledger, suppliers, purchases, staff, dueFor, addToCart, navigate, close, remember, t])

  const counts = useMemo(() => {
    const c: Partial<Record<Scope, number>> = {}
    hits.forEach((h) => { c[h.scope] = (c[h.scope] ?? 0) + 1 })
    c.All = hits.length
    return c
  }, [hits])

  // A section with no matches for the new words falls back to All, so typing never leads to a blank list.
  const view: Scope = scope !== 'All' && terms.length > 0 && !counts[scope] ? 'All' : scope
  // What the list shows: grouped, best first; "All" keeps the top few per group.
  const shown = useMemo(() => {
    if (!terms.length && view === 'All') return [] as Hit[]
    const pool = view === 'All' ? hits : hits.filter((h) => h.scope === view)
    const order = scopes.slice(1)
    const grouped: Hit[] = []
    order.forEach((s) => {
      const g = pool.filter((h) => h.scope === s).sort((a, b) => b.score - a.score)
      grouped.push(...(view === 'All' ? g.slice(0, s === 'Actions' || s === 'Pages' ? 3 : 4) : g.slice(0, 30)))
    })
    return grouped
  }, [hits, view, terms.length])

  const pick = Math.min(active, Math.max(0, shown.length - 1))
  const current = shown[pick]

  useEffect(() => {
    list.current?.querySelector(`[data-index="${pick}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [pick])

  const featured = useMemo(() => [...products].filter((p) => p.image && p.stock > 0).sort((a, b) => b.price - a.price).slice(0, 4), [products])
  const visibleScopes = scopes.filter((s) => s === 'All' || !terms.length || counts[s])
  const scopeIndex = Math.max(0, visibleScopes.indexOf(view))

  let lastScope = ''
  return (
    <div ref={box} className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-chrome-muted" />
      <input
        ref={input}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(i + 1, shown.length - 1)) }
          if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
          if (event.key === 'Tab' && open) {
            event.preventDefault()
            const i = scopeIndex
            setScope(visibleScopes[(i + (event.shiftKey ? -1 : 1) + visibleScopes.length) % visibleScopes.length])
            setActive(0)
          }
          if (event.key === 'Enter') { event.preventDefault(); current?.go() }
          if (event.key === 'Escape') { setOpen(false); input.current?.blur(); onClose?.() }
        }}
        className={cn('h-9 w-full rounded-lg bg-chrome-raised pl-9 pr-16 text-[13px] text-chrome-fg ring-1 ring-white/10 transition placeholder:text-chrome-muted focus:outline-none', open && 'bg-white text-text ring-2 ring-primary/60 placeholder:text-text-subtle')}
        placeholder={t('Search products, bills, customers, IMEI, orders…')}
        aria-label="Global search"
        role="combobox"
        aria-expanded={open}
        aria-controls="mega-search-panel"
      />
      {query ? (
        <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); input.current?.focus() }} className={cn('absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md', open ? 'text-text-subtle hover:bg-bg-subtle' : 'text-chrome-muted')}><X className="h-3.5 w-3.5" /></button>
      ) : (
        <span className={cn('pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 sm:flex', open ? 'text-text-subtle' : 'text-chrome-muted')}><kbd className="kbd">⌘</kbd><kbd className="kbd">K</kbd></span>
      )}

      {open && (
        <div id="mega-search-panel" role="dialog" aria-label="Search results" className="fixed inset-x-2 top-[calc(var(--header-h,56px)+44px)] z-50 mt-2 overflow-hidden rounded-2xl bg-surface-raised text-text shadow-pop sm:absolute sm:inset-x-auto sm:left-1/2 sm:top-full sm:w-[min(920px,calc(100vw-24px))] sm:-translate-x-1/2">
          {/* Scopes */}
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border px-3 py-2">
            {visibleScopes.map((s) => (
              <button key={s} type="button" onClick={() => { setScope(s); setActive(0); input.current?.focus() }} className={cn('inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition', view === s ? 'bg-chrome text-white' : 'text-text-muted hover:bg-bg-subtle hover:text-text')}>
                {t(s)}
                {terms.length > 0 && <span className={cn('rounded-full px-1.5 text-[10.5px] tabular-nums', view === s ? 'bg-white/15' : 'bg-bg-subtle text-text-subtle')}>{counts[s] ?? 0}</span>}
              </button>
            ))}
          </div>

          {!terms.length && view === 'All' ? (
            /* Start screen */
            <div className="scroll-thin grid grid-cols-1 max-h-[min(70vh,560px)] gap-5 overflow-y-auto p-4 md:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="eyebrow mb-2 flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" />Quick actions</p>
                <div className="grid grid-cols-2 gap-2">
                  {hits.filter((h) => h.scope === 'Actions').slice(0, 6).map((h) => (
                    <button key={h.key} type="button" onClick={h.go} className="flex items-center gap-2.5 rounded-xl border border-border p-2.5 text-left transition hover:border-primary/40 hover:bg-primary-soft/50">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><h.icon className="h-4 w-4" /></span>
                      <span className="min-w-0"><span className="block truncate text-[12.5px] font-semibold">{h.title}</span><span className="block truncate text-[11px] text-text-muted">{h.meta}</span></span>
                    </button>
                  ))}
                </div>
                {recent.length > 0 && (
                  <>
                    <p className="eyebrow mb-2 mt-4 flex items-center gap-1.5"><History className="h-3.5 w-3.5" />Recent searches</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recent.map((r) => <button key={r} type="button" onClick={() => { setQuery(r); input.current?.focus() }} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[12px] hover:border-primary/40"><Clock className="h-3 w-3 text-text-subtle" />{r}</button>)}
                    </div>
                  </>
                )}
                <p className="eyebrow mb-2 mt-4">Try searching</p>
                <div className="flex flex-wrap gap-1.5">
                  {['iPhone', 'INV-1098', 'Ankit', 'PO-2041', 'screen', 'Redington', '8901234560073'].map((s) => <button key={s} type="button" onClick={() => { setQuery(s); input.current?.focus() }} className="h-7 rounded-full bg-bg-subtle px-2.5 text-[12px] text-text-muted hover:text-text">{s}</button>)}
                </div>
              </div>
              <div>
                <p className="eyebrow mb-2">Top products</p>
                <div className="grid grid-cols-2 gap-2">
                  {featured.map((p) => (
                    <button key={p.id} type="button" onClick={() => { setQuery(''); close(); navigate(`/products?q=${encodeURIComponent(p.name)}`) }} className="group overflow-hidden rounded-xl border border-border text-left transition hover:border-border-strong hover:shadow-card">
                      <img src={p.image} alt={p.name} className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
                      <span className="block px-2.5 py-2"><span className="block truncate text-[12px] font-semibold">{p.name}</span><span className="block text-[11.5px] text-text-muted">{formatCurrency(p.price)}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : shown.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Search className="mx-auto h-7 w-7 text-text-subtle" />
              <p className="mt-3 text-[14px] font-semibold">No results for “{query}”</p>
              <p className="mt-1 text-[12.5px] text-text-muted">Try a product name, bill number, phone number or IMEI.</p>
              <button type="button" onClick={() => { remember(query); close(); navigate('/products/add?mode=manual') }} className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong px-3 text-[12.5px] font-medium hover:bg-surface-muted"><Plus className="h-3.5 w-3.5" />Add “{query}” as a product</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_300px]">
              <div ref={list} role="listbox" className="scroll-thin max-h-[min(66vh,520px)] overflow-y-auto p-1.5">
                {shown.map((h, index) => {
                  const header = h.scope !== lastScope
                  lastScope = h.scope
                  const more = view === 'All' && header ? (counts[h.scope] ?? 0) - shown.filter((x) => x.scope === h.scope).length : 0
                  return (
                    <div key={h.key}>
                      {header && (
                        <div className="flex items-center justify-between px-2.5 pb-1 pt-2.5">
                          <p className="eyebrow">{t(h.scope)}</p>
                          {more > 0 && <button type="button" onClick={() => { setScope(h.scope); setActive(0) }} className="text-[11.5px] font-medium text-primary hover:underline">+{more} more</button>}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        data-index={index}
                        aria-selected={index === pick}
                        onMouseEnter={() => setActive(index)}
                        onClick={h.go}
                        className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left', index === pick ? 'bg-primary-soft' : 'hover:bg-surface-muted')}
                      >
                        {h.image ? <img src={h.image} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover" /> : <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bg-subtle text-text-muted"><h.icon className="h-4 w-4" /></span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium"><Hl text={h.title} terms={terms} /></span>
                          <span className="block truncate text-[12px] text-text-muted"><Hl text={h.meta} terms={terms} /></span>
                        </span>
                        {index === pick && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-text-subtle" />}
                      </button>
                    </div>
                  )
                })}
              </div>
              <aside className="hidden border-l border-border bg-surface-muted/60 p-4 md:block">
                {current && (
                  <div>
                    <p className="eyebrow mb-2 flex items-center gap-1.5"><current.icon className="h-3.5 w-3.5" />{t(current.scope)}</p>
                    {current.preview()}
                    {current.scope !== 'Products' && (
                      <button type="button" onClick={current.go} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface text-[13px] font-semibold hover:bg-surface-muted">
                        Open <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </aside>
            </div>
          )}

          <div className="flex items-center gap-3 border-t border-border bg-surface-muted px-3 py-2 text-[11.5px] text-text-subtle">
            <span className="hidden sm:inline"><kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> move</span>
            <span className="hidden sm:inline"><kbd className="kbd">↵</kbd> open</span>
            <span className="hidden sm:inline"><kbd className="kbd">tab</kbd> switch section</span>
            <span className="ml-auto flex items-center gap-1"><FileText className="h-3 w-3" />{terms.length ? `${counts.All ?? 0} results` : 'Searches every part of the shop'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
