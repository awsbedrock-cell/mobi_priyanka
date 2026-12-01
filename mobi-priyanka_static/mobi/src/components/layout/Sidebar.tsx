import { useLang } from '../../i18n'
import { ChevronDown, ChevronsLeft, ExternalLink, Globe, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useBrand } from '../../branding/BrandProvider'
import { useBusiness } from '../../context/BusinessContext'
import { useShopOps } from '../../context/ShopOpsContext'
import { stockStatus, useStore } from '../../context/StoreContext'
import { cn } from '../../lib/utils'
import { IconButton } from '../ui/Button'
import { Logo } from './Logo'
import { BrandSwitcher } from './BrandSwitcher'
import { navItems } from './nav'
import { ThemeSegmented } from './ThemeSwitcher'
import { ShopPanel } from './ShopPanel'

const groups = [...new Set(navItems.map((item) => item.group))]

function readFolded(): string[] {
  try {
    return JSON.parse(localStorage.getItem('mobi-nav-folded') ?? '[]')
  } catch {
    return []
  }
}

/** Live counts beside nav items, so the sidebar doubles as a to-do list. */
function useCounts(): Record<string, { n: number; tone: 'alert' | 'quiet' }> {
  const { products } = useStore()
  const { purchases } = useBusiness()
  const { repairs } = useShopOps()
  const low = products.filter((p) => stockStatus(p) !== 'In Stock').length
  const openPo = purchases.filter((po) => po.status === 'Ordered' || po.status === 'Partially Received').length
  const ready = repairs.filter((r) => r.status === 'Ready').length
  return {
    '/inventory': { n: low, tone: 'alert' },
    '/purchases': { n: openPo, tone: 'quiet' },
    '/repairs': { n: ready, tone: 'quiet' },
  }
}

function NavList({ onNavigate, collapsed }: { onNavigate?: () => void; collapsed?: boolean }) {
  const { t } = useLang()
  const counts = useCounts()
  const [folded, setFolded] = useState<string[]>(readFolded)
  const toggle = (group: string) =>
    setFolded((current) => {
      const next = current.includes(group) ? current.filter((g) => g !== group) : [...current, group]
      try {
        localStorage.setItem('mobi-nav-folded', JSON.stringify(next))
      } catch {
        /* storage blocked */
      }
      return next
    })

  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {groups.map((group, index) => {
        const items = navItems.filter((item) => item.group === group)
        const isFolded = !collapsed && folded.includes(group)
        return (
          <div key={group} className={cn(index > 0 && (collapsed ? 'mt-2 border-t border-border pt-2' : 'mt-3'))}>
            {index > 0 && !collapsed && (
              <button type="button" onClick={() => toggle(group)} aria-expanded={!isFolded} className="group flex w-full items-center justify-between rounded-md px-2.5 pb-1 pt-0.5 text-left">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-subtle group-hover:text-text-muted">{t(group)}</span>
                <ChevronDown className={cn('h-3.5 w-3.5 text-text-subtle opacity-0 transition group-hover:opacity-100', isFolded && '-rotate-90 opacity-100')} />
              </button>
            )}
            {!isFolded &&
              items.map(({ to, label, icon: Icon, end }) => {
                const count = counts[to]
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    title={collapsed ? t(label) : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-0',
                        isActive ? 'bg-surface font-semibold text-text shadow-[0_1px_2px_rgb(22_17_34/0.08),0_0_0_1px_rgb(22_17_34/0.04)]' : 'text-text-muted hover:bg-bg-subtle hover:text-text',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-text-subtle group-hover:text-text-muted')} strokeWidth={isActive ? 2.25 : 2} />
                        {!collapsed && <span className="min-w-0 flex-1 truncate">{t(label)}</span>}
                        {count && count.n > 0 && (collapsed ? (
                          <span className={cn('absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full', count.tone === 'alert' ? 'bg-warning' : 'bg-primary')} />
                        ) : (
                          <span className={cn('inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums', count.tone === 'alert' ? 'bg-warning-soft text-warning' : 'bg-bg-subtle text-text-muted')}>{count.n}</span>
                        ))}
                      </>
                    )}
                  </NavLink>
                )
              })}
          </div>
        )
      })}
    </nav>
  )
}

function StoreCard({ collapsed }: { collapsed?: boolean }) {
  const { store } = useBrand()
  if (collapsed) {
    return (
      <Link to="/online-store" title="Online store" className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-subtle hover:bg-bg-subtle hover:text-primary">
        <Globe className="h-4 w-4" />
      </Link>
    )
  }
  return (
    <Link to="/online-store" className="group block rounded-xl border [@media(max-height:820px)]:hidden border-border bg-surface p-3 shadow-card transition hover:border-primary/40">
      <span className="flex items-center gap-2">
        <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        <span className="text-[12px] font-semibold text-text">Online store preview</span>
        <ExternalLink className="ml-auto h-3.5 w-3.5 text-text-subtle group-hover:text-primary" />
      </span>
      <span className="mt-1 block truncate font-mono text-[11px] text-text-muted">mobi.shop/{store.name.toLowerCase().replace(/\s+/g, '-')}</span>
    </Link>
  )
}

/** Persistent sidebar on laptops and desktops: the shop panel, or an icon rail when collapsed. */
export function Sidebar({ collapsed, onCollapse }: { collapsed: boolean; onCollapse: () => void }) {
  return (
    <aside className={cn('sticky top-[var(--header-h)] hidden h-[calc(100dvh-var(--header-h))] shrink-0 flex-col pb-3 pt-3 transition-[width] duration-200 lg:flex', collapsed ? 'w-[60px] px-2.5' : 'w-[284px] pl-3 pr-1.5')}>
      <div className="scroll-thin -mx-1 flex-1 overflow-y-auto px-1 pb-1">
        {collapsed ? <NavList collapsed /> : <ShopPanel />}
      </div>
      {collapsed && (
        <div className="mt-2">
          <StoreCard collapsed />
        </div>
      )}
      {/* Edge toggle: a small round handle on the panel's border opens or closes the sidebar. */}
      <button
        type="button"
        onClick={onCollapse}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        className="absolute -right-3 top-5 z-10 grid h-6 w-6 place-items-center rounded-full border border-border bg-surface text-text-subtle shadow-card transition hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <ChevronsLeft className={cn('h-3.5 w-3.5 transition-transform', collapsed && 'rotate-180')} />
      </button>
    </aside>
  )
}

/** Slide-in drawer for phones and tablets: the same shop panel. */
export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div className={cn('fixed inset-0 z-50 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
      <div className={cn('absolute inset-0 bg-overlay/40 backdrop-blur-[2px] transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside className={cn('absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-bg p-3 shadow-pop transition-transform duration-200', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="mb-2 flex items-center justify-between px-1">
          <Logo />
          <IconButton label="Close menu" onClick={onClose} tabIndex={open ? 0 : -1}>
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="scroll-thin -mx-1 flex-1 overflow-y-auto px-1 pb-2">{open && <ShopPanel onNavigate={onClose} />}</div>
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-end gap-2">
            <div className="flex h-10 items-center rounded-xl border border-border bg-surface px-2"><BrandSwitcher /></div>
          </div>
          <ThemeSegmented />
        </div>
      </aside>
    </div>
  )
}
