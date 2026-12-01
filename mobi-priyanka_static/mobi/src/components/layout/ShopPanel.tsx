/**
 * Left-hand shop panel (reference layout): business profile, Inventory / Repair shortcuts,
 * a grid of icon shortcuts to every module, colour-theme dots, SALE / PURCHASE actions and
 * a Staff Sales link. Used as the desktop sidebar and the phone drawer.
 */
import {
  ArrowLeftRight, BarChart3, Boxes, Check, ChevronRight, Factory, Home, Inbox, MinusCircle, Network,
  NotebookPen, Package, PackagePlus, PlusCircle, ReceiptText, Settings, Store, UserCog, Users, Wallet, Wand2, Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useBrand } from '../../branding/BrandProvider'
import { DEMO } from '../../demo/config'
import { useLang } from '../../i18n'
import { useBusiness } from '../../context/BusinessContext'
import { useShopOps } from '../../context/ShopOpsContext'
import { stockStatus, useStore } from '../../context/StoreContext'
import { cn } from '../../lib/utils'
import { useToast } from '../ui/Toast'
import { BrandMark } from './Logo'

type Tile = { to: string; label: string; icon: LucideIcon; color: string; end?: boolean; badge?: number }

/** Colour themes offered by the dots. They change the active brand's primary colour (saved with the brand). */
export const colorThemes = [
  { name: 'Mobi Blue', hex: '#1d4ed8' },
  { name: 'Purple', hex: '#4c278c' },
  { name: 'Teal', hex: '#2e7d73' },
  { name: 'Crimson', hex: '#b4234a' },
  { name: 'Charcoal', hex: '#1f2329' },
]

export function ShopPanel({ onNavigate }: { onNavigate?: () => void }) {
  const { brand, store, stores, switchStore, saveBrand } = useBrandPanel()
  const { t } = useLang()
  const notify = useToast()
  const { pathname } = useLocation()
  const { products } = useStore()
  const { purchases } = useBusiness()
  const { repairs } = useShopOps()
  const low = products.filter((p) => stockStatus(p) !== 'In Stock').length
  const openPo = purchases.filter((po) => po.status === 'Ordered' || po.status === 'Partially Received').length
  const ready = repairs.filter((r) => r.status === 'Ready').length

  const groups: Tile[][] = [
    [
      { to: '/', label: 'Home', icon: Home, color: '#e0a100', end: true },
      { to: '/customers', label: 'Party', icon: Users, color: '#7c4dce' },
      { to: '/inventory', label: 'Stock', icon: Boxes, color: '#2f6fd6', badge: low },
      { to: '/settings', label: 'Settings', icon: Settings, color: '#2f6fd6' },
      { to: '/products', label: 'Products', icon: Package, color: '#0f9d8a' },
      { to: '/sales', label: 'Invoice', icon: ReceiptText, color: '#6d4ad1' },
    ],
    [
      { to: '/products/add', label: 'Add Item', icon: PackagePlus, color: '#d93468' },
      { to: '/reports', label: 'Report', icon: BarChart3, color: '#e8710a' },
      { to: '/udhaar', label: 'Udhaar', icon: NotebookPen, color: '#dc2626' },
      { to: '/expenses', label: 'Expense', icon: Wallet, color: '#e11d48' },
      { to: '/suppliers', label: 'Vendors', icon: Factory, color: '#a16207' },
      { to: '/exchange', label: 'Exchange', icon: ArrowLeftRight, color: '#059669' },
    ],
    [
      { to: '/ecommerce', label: 'E-com', icon: Store, color: '#2563eb' },
      { to: '/marketplace', label: 'Market', icon: Network, color: '#7c3aed' },
      { to: '/online-store/orders', label: 'Orders', icon: Inbox, color: '#0891b2' },
      { to: '/setup', label: 'GST Setup', icon: Wand2, color: '#ca8a04' },
    ],
  ]
  const isOn = (to: string, end?: boolean) => (end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`))

  const setTheme = (hex: string, name: string) => {
    saveBrand({ ...brand, style: { ...brand.style, primary: hex } })
    notify(`${name} theme applied`, 'info')
  }

  return (
    <div className="flex flex-col gap-2.5 text-text">
      {/* Business profile */}
      <section className="rounded-xl bg-surface p-3 shadow-card">
        <div className="flex items-center gap-3">
          <BrandMark brand={brand} className="h-11 w-11 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[13.5px] font-bold uppercase tracking-wide text-primary" title={brand.name}>{brand.name}</p>
            <p className="truncate text-[12px] font-semibold text-success">{store.phone}</p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <label className="sr-only" htmlFor="panel-store">Store</label>
          <select id="panel-store" value={store.id} onChange={(e) => { switchStore(e.target.value); notify(`Switched to ${stores.find((s) => s.id === e.target.value)?.name}`, 'info') }} className="h-7 min-w-0 flex-1 truncate rounded-md border border-border bg-surface-muted px-1.5 text-[11.5px] font-medium">
            {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <span className="shrink-0 text-right text-[10px] leading-tight text-text-subtle">{DEMO ? 'Demo version' : 'Pro'}<br />v3.0</span>
        </div>
      </section>

      {/* Inventory / Repair shortcuts */}
      <div className="grid grid-cols-2 gap-2">
        <NavLink to="/inventory" onClick={onNavigate} className={({ isActive }) => cn('flex h-9 items-center justify-center gap-2 rounded-lg text-[12.5px] font-semibold shadow-card', isActive ? 'bg-primary text-primary-fg' : 'bg-primary text-primary-fg/95 hover:bg-primary-hover')}>
          <Boxes className="h-4 w-4" />{t('Inventory')}
        </NavLink>
        <NavLink to="/repairs" onClick={onNavigate} className={({ isActive }) => cn('relative flex h-9 items-center justify-center gap-2 rounded-lg border text-[12.5px] font-semibold shadow-card', isActive ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-text-muted hover:text-text')}>
          <Wrench className="h-4 w-4" />{t('Repair')}
          {ready > 0 && <span className="absolute -right-1 -top-1 grid grid-cols-1 h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-fg">{ready}</span>}
        </NavLink>
      </div>

      {/* Shortcut tiles */}
      {groups.map((tiles, gi) => (
        <div key={gi}>
          <section className={cn('grid grid-cols-1 gap-1 rounded-xl bg-surface p-1.5 shadow-card', tiles.length % 4 === 0 ? 'grid-cols-4' : 'grid-cols-3')} aria-label={gi === 2 ? 'Online selling' : 'Shortcuts'}>
            {tiles.map(({ to, label, icon: Icon, color, end, badge }) => {
              const on = isOn(to, end)
              return (
                <Link key={to} to={to} onClick={onNavigate} title={({ '/ecommerce': 'E-commerce Platforms', '/marketplace': 'Marketplace Hub', '/online-store/orders': 'Website Orders' } as Record<string, string>)[to] ?? label} aria-current={on ? 'page' : undefined} className={cn('relative flex min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-2 transition-colors', on ? 'bg-primary-soft' : 'hover:bg-surface-muted')}>
                  <Icon className="h-[18px] w-[18px]" style={{ color }} />
                  <span className={cn('w-full truncate text-center text-[10.5px] leading-tight', on ? 'font-semibold text-primary' : 'text-text-muted')}>{t(label)}</span>
                  {badge ? <span className="absolute right-1 top-1 grid grid-cols-1 h-4 min-w-4 place-items-center rounded-full bg-warning-soft px-1 text-[9.5px] font-bold text-warning">{badge}</span> : null}
                </Link>
              )
            })}
          </section>
        </div>
      ))}

      {/* SALE / PURCHASE */}
      <div className="grid grid-cols-2 gap-2">
        <Link to="/pos" onClick={onNavigate} className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-surface text-[12px] font-bold uppercase tracking-wide text-primary shadow-card hover:bg-primary-soft">
          <MinusCircle className="h-4 w-4" />{t('Sale')}
        </Link>
        <Link to="/purchases" onClick={onNavigate} className="relative flex h-9 items-center justify-center gap-1.5 rounded-lg bg-surface text-[12px] font-bold uppercase tracking-wide text-primary shadow-card hover:bg-primary-soft">
          <PlusCircle className="h-4 w-4" />{t('Purchase')}
          {openPo > 0 && <span className="absolute -right-1 -top-1 grid grid-cols-1 h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-fg">{openPo}</span>}
        </Link>
      </div>

      {/* People & market list */}
      <nav aria-label="More" className="rounded-xl bg-surface py-1 shadow-card">
        {[
          { to: '/staff', label: 'Staff Sales', icon: UserCog },
        ].map(({ to, label, icon: Icon }) => (
          <Link key={label} to={to} onClick={onNavigate} className={cn('flex items-center gap-3 px-3.5 py-2 text-[12.5px] font-semibold hover:bg-surface-muted', isOn(to) && 'text-primary')}>
            <Icon className="h-4 w-4 text-primary" /><span className="flex-1">{t(label)}</span><ChevronRight className="h-3.5 w-3.5 text-text-subtle" />
          </Link>
        ))}
      </nav>

      {/* Colour theme (last, after Staff Sales) */}
      <section className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 shadow-card" aria-label="Colour theme">
        <span className="text-[11px] text-text-muted">Select your theme</span>
        <span className="flex items-center gap-1.5">
          {colorThemes.map((c) => {
            const active = brand.style.primary.toLowerCase() === c.hex
            return (
              <button key={c.hex} type="button" onClick={() => setTheme(c.hex, c.name)} title={c.name} aria-label={`${c.name} theme`} aria-pressed={active} className={cn('grid grid-cols-1 h-[18px] w-[18px] place-items-center rounded-full ring-offset-2 ring-offset-surface transition', active && 'ring-2 ring-text-subtle')} style={{ background: c.hex }}>
                {active && <Check className="h-3 w-3 text-white" />}
              </button>
            )
          })}
        </span>
      </section>
    </div>
  )
}

function useBrandPanel() {
  const { brand, store, switchStore, saveBrand } = useBrand()
  return { brand, store, stores: brand.stores, switchStore, saveBrand }
}
