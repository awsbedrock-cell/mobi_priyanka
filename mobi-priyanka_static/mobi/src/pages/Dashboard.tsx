/**
 * Dashboard in the reference layout: Statistics, Stock Value, Vendor's & Customer's,
 * Advance Analytics, Performance (numbers only — no graphs), E-commerce and Marketplace.
 * Every figure comes from the app's own data; every row opens the page behind it.
 */
import {
  Activity, ArrowLeftRight, BarChart3, Boxes, ChevronRight, ClipboardList, Factory, Globe, IndianRupee, Inbox, Mail, MapPin, Network,
  NotebookPen, Package, PackageX, ReceiptText, ShoppingCart, Store, TrendingDown, TrendingUp, Users, Wallet, Wrench, type LucideIcon,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../branding/BrandProvider'
import { poTotal, saleTotal, useBusiness } from '../context/BusinessContext'
import { useShopOps } from '../context/ShopOpsContext'
import { stockStatus, useStore } from '../context/StoreContext'
import { useLang } from '../i18n'
import { cn, formatCurrency, formatNumber, localToday } from '../lib/utils'
import { isOpen as mpOpen, isRevenue as mpRevenue } from '../marketplace/analytics'
import { coreChannels } from '../marketplace/channels'
import { useMarketplace } from '../marketplace/store'

type Period = 'today' | 'month' | 'all'
const periodLabel: Record<Period, string> = { today: 'Today', month: 'This Month', all: 'All Time' }

/** Pastel row colours, as in the reference cards. */
const tones = {
  amber: { row: 'bg-[#fff4dc] dark:bg-[#3a2f17]', icon: 'text-[#e08a00]', side: 'text-[#e08a00]' },
  purple: { row: 'bg-[#f1e8fb] dark:bg-[#2f2440]', icon: 'text-[#8a4fd1]', side: 'text-[#8a4fd1]' },
  green: { row: 'bg-[#e3f5e9] dark:bg-[#1c3326]', icon: 'text-[#1f9d55]', side: 'text-[#1f9d55]' },
  red: { row: 'bg-[#fde2e4] dark:bg-[#3d1f24]', icon: 'text-[#d6344d]', side: 'text-[#d6344d]' },
  blue: { row: 'bg-[#e3f0fd] dark:bg-[#1b2c40]', icon: 'text-[#2f7bd8]', side: 'text-[#2f7bd8]' },
  sand: { row: 'bg-[#f3ece4] dark:bg-[#33291f]', icon: 'text-[#8a5a2b]', side: 'text-[#8a5a2b]' },
  cyan: { row: 'bg-[#dff6f8] dark:bg-[#17343a]', icon: 'text-[#0f8fa3]', side: 'text-[#0f8fa3]' },
  pink: { row: 'bg-[#fde7f3] dark:bg-[#3b1f33]', icon: 'text-[#c0267e]', side: 'text-[#c0267e]' },
  lilac: { row: 'bg-[#efeefe] dark:bg-[#26253d]', icon: 'text-[#5b54d6]', side: 'text-[#5b54d6]' },
} as const
type ToneKey = keyof typeof tones

const inPeriod = (iso: string, p: Period) => {
  if (p === 'all') return true
  const today = localToday()
  const day = iso.slice(0, 10)
  return p === 'today' ? day === today : day.slice(0, 7) === today.slice(0, 7)
}
const monthKey = (offset: number) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - offset)
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) }
}

export default function Dashboard() {
  const { t } = useLang()
  const { brand, store } = useBrand()
  const { products, customers, expenses, orders: webOrders } = useStore()
  const { sales, purchases, suppliers, staff } = useBusiness()
  const { ledger, repairs, usedPhones } = useShopOps()
  const mp = useMarketplace()
  const [period, setPeriod] = useState<Period>('month')

  const costOf = useMemo(() => new Map(products.map((p) => [p.id, p.cost])), [products])
  const stats = useMemo(() => {
    const s = sales.filter((x) => x.status !== 'Returned' && inPeriod(x.date, period))
    const salesValue = s.reduce((sum, x) => sum + saleTotal(x), 0)
    const cost = s.reduce((sum, x) => sum + x.lines.reduce((c, l) => c + l.qty * (costOf.get(l.productId) ?? l.price * 0.85), 0), 0)
    const po = purchases.filter((x) => x.status !== 'Cancelled' && inPeriod(x.date, period))
    const ex = expenses.filter((x) => inPeriod(x.date, period))
    const exTotal = ex.reduce((sum, x) => sum + x.amount, 0)
    return { salesValue, bills: s.length, purchaseValue: po.reduce((sum, x) => sum + poTotal(x), 0), pos: po.length, profit: salesValue - cost - exTotal, grossProfit: salesValue - cost, expense: exTotal, expenses: ex.length }
  }, [sales, purchases, expenses, period, costOf])

  const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0)
  const retailValue = products.reduce((s, p) => s + p.stock * p.price, 0)
  const units = products.reduce((s, p) => s + p.stock, 0)
  const low = products.filter((p) => stockStatus(p) === 'Low Stock').length
  const out = products.filter((p) => stockStatus(p) === 'Out of Stock').length

  const udhaar = ledger.reduce((s, e) => s + (e.kind === 'Credit sale' ? e.amount : -e.amount), 0)
  const openRepairs = repairs.filter((r) => r.status !== 'Delivered').length
  const readyRepairs = repairs.filter((r) => r.status === 'Ready').length
  const usedInStock = usedPhones.filter((u) => u.status === 'In stock').length
  const web = webOrders.filter((o) => o.platform === 'store')
  const webOpen = web.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled' && o.status !== 'Returned').length

  const months = useMemo(() => [5, 4, 3, 2, 1, 0].map((i) => {
    const m = monthKey(i)
    const s = sales.filter((x) => x.status !== 'Returned' && x.date.startsWith(m.key))
    const value = s.reduce((sum, x) => sum + saleTotal(x), 0)
    const cost = s.reduce((sum, x) => sum + x.lines.reduce((c, l) => c + l.qty * (costOf.get(l.productId) ?? l.price * 0.85), 0), 0)
    const mpSales = mp.orders.filter((o) => mpRevenue(o) && o.date.startsWith(m.key)).reduce((sum, o) => sum + o.amount, 0)
    return { ...m, bills: s.length, value, profit: value - cost, mpSales }
  }), [sales, costOf, mp.orders])
  const best = months.reduce((a, b) => (b.value > a.value ? b : a), months[0])

  // E-commerce (operations) and Marketplace (business) summaries from the shared marketplace store.
  const listing = (status: string) => mp.products.reduce((n, p) => n + coreChannels.filter((c) => p.listings[c.id]?.status === status).length, 0)
  const connected = coreChannels.filter((c) => mp.accounts.find((a) => a.channel === c.id)?.status === 'Demo Connected').length
  const syncErrors = mp.logs.filter((l) => l.status === 'Failed').length
  const mpSales = mp.orders.filter(mpRevenue).reduce((s, o) => s + o.amount, 0)
  const mpOpenOrders = mp.orders.filter(mpOpen).length

  return (
    <div className="space-y-3">
      <h1 className="sr-only">{brand.name} dashboard</h1>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Statistics */}
        <Panel icon={Activity} title={t('Statistics')} aside={<PeriodPicker value={period} onChange={setPeriod} />}>
          <Row to="/sales" tone="amber" icon={IndianRupee} value={formatCurrency(stats.salesValue)} label="Sales Value" side={`${stats.bills} bills`} />
          <Row to="/purchases" tone="purple" icon={ClipboardList} value={formatCurrency(stats.purchaseValue)} label="Purchase Value" side={`${stats.pos} orders`} />
          <Row to="/reports" tone="green" icon={stats.profit >= 0 ? TrendingUp : TrendingDown} value={formatCurrency(stats.profit)} label="Profit" side={`Gross ${formatCurrency(stats.grossProfit)}`} hint="Sales minus product cost minus expenses for the period" />
          <Row to="/expenses" tone="red" icon={Wallet} value={formatCurrency(stats.expense)} label="Total Expense" side={`${stats.expenses} entries`} />
        </Panel>

        {/* Stock value */}
        <Panel icon={Boxes} title={t('Stock Value')} aside={<span className="text-right leading-tight"><Link to="/inventory" className="block font-semibold text-primary hover:underline">All Items</Link><span className="text-text-subtle">At cost price</span></span>}>
          <Row to="/inventory" tone="blue" icon={IndianRupee} value={formatCurrency(stockValue)} label="InStock Value" side={`MRP value ${formatCurrency(retailValue)}`} />
          <Row to="/inventory" tone="sand" icon={ShoppingCart} value={formatNumber(units)} label="InStock Count" side={`${products.length} products`} />
          <Row to="/inventory" tone="red" icon={PackageX} value={`${low} low · ${out} out`} label="Needs Reorder" side="Open stock" />
          <Row to="/exchange" tone="green" icon={ArrowLeftRight} value={formatNumber(usedInStock)} label="Used Phones In Stock" side="Exchange" />
        </Panel>

        {/* Vendors and customers */}
        <Panel icon={Users} title={t("Vendor's And Customer's")} aside={<Link to="/customers" className="font-semibold text-primary hover:underline">Party</Link>}>
          <Row to="/suppliers" tone="cyan" icon={Factory} value={formatNumber(suppliers.length)} label="Vendor" side={`${suppliers.filter((s) => s.balance > 0).length} with dues`} />
          <Row to="/customers" tone="pink" icon={Users} value={formatNumber(customers.length)} label="Customer" side={`${customers.filter((c) => c.status === 'Active').length} active`} />
          <MiniStats items={[
            { label: 'Cust. Address', value: customers.filter((c) => c.address?.trim()).length, to: '/customers', color: 'text-[#1f9d55]' },
            { label: 'Cust. Email', value: customers.filter((c) => c.email?.trim()).length, to: '/customers', color: 'text-[#8a4fd1]' },
            { label: 'Vendor City', value: suppliers.filter((s) => s.city && s.city !== '—').length, to: '/suppliers', color: 'text-[#2f7bd8]' },
            { label: 'Vendor GST', value: suppliers.filter((s) => s.gstin?.trim()).length, to: '/suppliers', color: 'text-[#e08a00]' },
          ]} />
        </Panel>

        {/* Advance analytics */}
        <Panel icon={BarChart3} title={t('Advance Analytics')} aside={<span className="text-right leading-tight"><span className="block font-semibold text-text-muted">{store.name}</span><span className="text-text-subtle">Live counts</span></span>}>
          <Row to="/online-store/orders" tone="lilac" icon={Globe} value={formatNumber(web.length)} label="Website Orders" side={`${webOpen} to pack`} />
          <Row to="/repairs" tone="blue" icon={Wrench} value={formatNumber(openRepairs)} label="Open Repairs" side={`${readyRepairs} ready`} />
          <MiniStats items={[
            { label: 'Udhaar Due', value: formatCurrency(Math.max(0, udhaar)), to: '/udhaar', color: 'text-[#d6344d]' },
            { label: 'Staff', value: staff.length, to: '/staff', color: 'text-[#e08a00]' },
            { label: 'Products', value: products.length, to: '/products', color: 'text-[#2f7bd8]' },
            { label: 'Open POs', value: purchases.filter((p) => p.status === 'Ordered' || p.status === 'Partially Received').length, to: '/purchases', color: 'text-[#1f9d55]' },
          ]} />
        </Panel>

        {/* E-commerce platforms (operations) */}
        <Panel icon={Store} title={t('E-commerce')} aside={<span className="text-right leading-tight"><Link to="/ecommerce" className="block font-semibold text-primary hover:underline">Platforms</Link><span className="text-text-subtle">Demo data</span></span>}>
          <Row to="/ecommerce" tone="blue" icon={Network} value={`${connected} of ${coreChannels.length}`} label="Platforms Connected" side="Demo connections" />
          <Row to="/ecommerce/listings" tone="green" icon={Package} value={formatNumber(listing('Demo Listed'))} label="Live Listings" side={`${listing('Ready for Review')} in review`} />
          <MiniStats items={[
            { label: 'Draft', value: listing('Draft'), to: '/ecommerce/listings', color: 'text-text-muted' },
            { label: 'Rejected', value: listing('Rejected (Sample)'), to: '/ecommerce/listings', color: 'text-[#d6344d]' },
            { label: 'Sync Errors', value: syncErrors, to: '/ecommerce/sync-logs', color: 'text-[#e08a00]' },
            { label: 'To List', value: mp.products.length, to: '/ecommerce/products', color: 'text-[#2f7bd8]' },
          ]} />
        </Panel>

        {/* Marketplace business (monitoring) */}
        <Panel icon={Network} title={t('Marketplace')} aside={<span className="text-right leading-tight"><Link to="/marketplace" className="block font-semibold text-primary hover:underline">Hub</Link><span className="text-text-subtle">Demo data</span></span>}>
          <Row to="/marketplace" tone="amber" icon={IndianRupee} value={formatCurrency(mpSales)} label="Marketplace Sales" side="All marketplaces" />
          <Row to="/marketplace/orders" tone="purple" icon={Inbox} value={formatNumber(mp.orders.length)} label="Marketplace Orders" side={`${mpOpenOrders} need action`} />
          <MiniStats items={coreChannels.map((c, i) => ({ label: c.name, value: mp.orders.filter((o) => o.channel === c.id).length, to: `/marketplace/orders/${c.id}`, color: ['text-[#e08a00]', 'text-[#2f7bd8]', 'text-[#8a4fd1]', 'text-[#c9a400]'][i] }))} />
        </Panel>
      </div>

      {/* Performance — last 6 months, numbers only */}
      <Panel icon={TrendingUp} title={t('Performance')} aside={<span className="text-right leading-tight"><Link to="/reports" className="block font-semibold text-primary hover:underline">All Items</Link><span className="text-text-subtle">Last 6 Months</span></span>}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {months.map((m) => (
            <Link key={m.key} to="/reports" className={cn('rounded-lg border p-2.5 transition-colors hover:border-primary/40', m.key === best.key && m.value > 0 ? 'border-primary/30 bg-primary-soft/60' : 'border-border bg-surface')}>
              <span className="flex items-center justify-between text-[11.5px] font-semibold text-text-muted">{m.label}{m.key === best.key && m.value > 0 && <span className="rounded bg-primary px-1 text-[9.5px] font-bold uppercase text-primary-fg">Best</span>}</span>
              <span className="mt-1 block truncate text-[16px] font-bold tabular-nums">{formatCurrency(m.value)}</span>
              <span className="block text-[11px] text-text-muted">{m.bills} bills · profit {formatCurrency(m.profit)}</span>
              <span className="block text-[11px] text-text-subtle">Marketplace {formatCurrency(m.mpSales)}</span>
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { to: '/pos', label: 'New Sale', icon: ReceiptText },
          { to: '/purchases', label: 'New Purchase', icon: ClipboardList },
          { to: '/udhaar', label: 'Udhaar Book', icon: NotebookPen },
          { to: '/customers', label: 'Add Party', icon: MapPin },
        ].map(({ to, label, icon: Icon }) => (
          <Link key={label} to={to} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-surface text-[13px] font-semibold text-primary shadow-card hover:bg-primary-soft"><Icon className="h-4 w-4" />{t(label)}</Link>
        ))}
      </div>
      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-text-subtle"><Mail className="h-3.5 w-3.5" />Shop figures are this browser's demo data. E-commerce and Marketplace figures are sample data.</p>
    </div>
  )
}

function Panel({ icon: Icon, title, aside, children }: { icon: LucideIcon; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl bg-surface p-3 shadow-card sm:p-3.5">
      <header className="mb-2.5 flex items-start justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold"><Icon className="h-4 w-4 text-primary" />{title}</h2>
        <div className="shrink-0 text-[11.5px]">{aside}</div>
      </header>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function Row({ to, tone, icon: Icon, value, label, side, hint }: { to: string; tone: ToneKey; icon: LucideIcon; value: string; label: string; side?: string; hint?: string }) {
  const { t } = useLang()
  const c = tones[tone]
  return (
    <Link to={to} title={hint} className={cn('group flex min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 transition hover:brightness-[0.97]', c.row)}>
      <Icon className={cn('h-5 w-5 shrink-0', c.icon)} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold tabular-nums text-text">{value}</span>
        <span className="block truncate text-[11.5px] text-text-muted">{t(label)}</span>
      </span>
      {side && <span className={cn('max-w-[45%] truncate text-right text-[11.5px] font-medium', c.side)}>{side}</span>}
      <ChevronRight className="h-4 w-4 shrink-0 text-text-subtle opacity-0 transition group-hover:opacity-100" />
    </Link>
  )
}

function MiniStats({ items }: { items: Array<{ label: string; value: number | string; to: string; color: string }> }) {
  return (
    <div className="grid grid-cols-4 gap-1 pt-1">
      {items.map((it) => (
        <Link key={it.label} to={it.to} className="min-w-0 rounded-lg px-1 py-1.5 text-center hover:bg-surface-muted">
          <span className={cn('block truncate text-[14px] font-bold tabular-nums', it.color)}>{typeof it.value === 'number' ? formatNumber(it.value) : it.value}</span>
          <span className="block truncate text-[10.5px] text-text-muted">{it.label}</span>
        </Link>
      ))}
    </div>
  )
}

function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <label className="flex flex-col items-end leading-tight">
      <span className="font-semibold text-primary">All Items</span>
      <select aria-label="Statistics period" value={value} onChange={(e) => onChange(e.target.value as Period)} className="-mr-1 cursor-pointer rounded bg-transparent text-right text-[11.5px] text-text-subtle hover:text-text">
        {(Object.keys(periodLabel) as Period[]).map((p) => <option key={p} value={p}>{periodLabel[p]}</option>)}
      </select>
    </label>
  )
}
