import { Activity, Boxes, Eye, IndianRupee, ListChecks, Package, PlugZap, Settings, Wand2, FileText } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { NavTabs } from '../../components/ui/Tabs'
import { cn } from '../../lib/utils'
import { ModuleBanner } from '../../marketplace/modules'

/**
 * E-commerce Platforms — OPERATE individual platforms: connect, prepare and publish listings,
 * content, prices, stock rules, sync errors and settings. Grouped in the order a shop owner works.
 */
type Item = { to: string; label: string; icon: ReactNode; end?: boolean; hint: string }
const groups: Array<{ title: string; items: Item[] }> = [
  { title: 'Set up', items: [
    { to: '/ecommerce', label: 'Platforms & Connections', icon: <PlugZap className="h-4 w-4" />, end: true, hint: 'Connect seller accounts and see each platform’s listings' },
    { to: '/ecommerce/settings', label: 'Platform Settings', icon: <Settings className="h-4 w-4" />, hint: 'Per-platform pricing, stock, category and automation rules' },
  ] },
  { title: 'List products', items: [
    { to: '/ecommerce/products', label: 'Products to List', icon: <Package className="h-4 w-4" />, hint: 'Bring products in from MOBI Products' },
    { to: '/ecommerce/prepare', label: 'Prepare & Publish', icon: <Wand2 className="h-4 w-4" />, hint: 'Build listings for each platform and submit them' },
    { to: '/ecommerce/catalogue', label: 'Content & Mapping', icon: <FileText className="h-4 w-4" />, hint: 'Descriptions, images, categories and field mapping per platform' },
    { to: '/ecommerce/preview', label: 'Listing Preview', icon: <Eye className="h-4 w-4" />, hint: 'See how a listing will look on each platform' },
    { to: '/ecommerce/listings', label: 'Listings & Approval', icon: <ListChecks className="h-4 w-4" />, hint: 'Live, in review, rejected and draft listings' },
  ] },
  { title: 'Maintain', items: [
    { to: '/ecommerce/prices', label: 'Prices', icon: <IndianRupee className="h-4 w-4" />, hint: 'Platform-specific prices and margins' },
    { to: '/ecommerce/stock', label: 'Stock Rules', icon: <Boxes className="h-4 w-4" />, hint: 'Adjust stock, reorder levels and push stock to platforms' },
    { to: '/ecommerce/sync-logs', label: 'Sync Logs & Errors', icon: <Activity className="h-4 w-4" />, hint: 'What synced, what failed and why' },
  ] },
]

export default function EcommerceLayout() {
  const flat = groups.flatMap((g) => g.items)
  return (
    <>
      <ModuleBanner module="ops" />
      {/* Phones and tablets: one scrolling row of tabs */}
      <NavTabs items={flat} className="mb-4 lg:hidden" />
      <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-5">
        <nav aria-label="E-commerce Platforms sections" className="hidden lg:block">
          <div className="sticky top-4 space-y-4 rounded-2xl border border-border bg-surface p-3">
            {groups.map((g, gi) => (
              <div key={g.title}>
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-text-subtle">{gi + 1}. {g.title}</p>
                <ul className="space-y-0.5">
                  {g.items.map((it) => (
                    <li key={it.to}>
                      <NavLink to={it.to} end={it.end} title={it.hint} className={({ isActive }) => cn('flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium transition-colors', isActive ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-muted hover:text-text')}>
                        {it.icon}<span className="min-w-0 truncate">{it.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </>
  )
}
