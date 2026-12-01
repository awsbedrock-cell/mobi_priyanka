import { MegaSearch } from './MegaSearch'
import { useDemoSession } from '../../demo/session'
import { DEMO } from '../../demo/config'
import { useLang } from '../../i18n'
import { cn, formatCurrency, initials } from '../../lib/utils'
import { ArrowRight, Bell, Home, Check, CornerDownLeft, LogOut, Menu, PackageX, PanelLeft, Search, Settings, ShieldCheck, ShoppingBag, TriangleAlert, User, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthProvider'
import { useBrand } from '../../branding/BrandProvider'
import { roles } from '../../branding/types'
import { stockStatus, useStore } from '../../context/StoreContext'
import { ProductThumb } from '../products/ProductThumb'
import { Dropdown, DropdownItem } from '../ui/Dropdown'
import { useToast } from '../ui/Toast'
import { BrandSwitcher, StoreSwitcher } from './BrandSwitcher'
import { BrandMark } from './Logo'
import { navItems } from './nav'
import { ThemeSegmented } from './ThemeSwitcher'

const demoUser = { name: 'Nishu Saxena' }
const chromeBtn = 'relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-chrome-fg/90 transition-colors hover:bg-white/15 hover:text-chrome-fg'

type Hit = { key: string; label: string; meta: string; go: () => void; image?: { category: Parameters<typeof ProductThumb>[0]['category']; src?: string }; kind: 'Products' | 'Customers' | 'Pages' }

export function Topbar({ onMenu, onCollapse, collapsed, banner }: { onMenu: () => void; onCollapse: () => void; collapsed: boolean; banner?: React.ReactNode }) {
  const navigate = useNavigate()
  const notify = useToast()
  const { products, syncLogs } = useStore()
  const { brand, role, setRole } = useBrand()
  const { user: account, signOut } = useAuth()
  const { user: demoSession, signOut: demoSignOut } = useDemoSession()
  const user = account ?? demoSession ?? demoUser
  const [read, setRead] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)

  // Ctrl/Cmd+K opens search from anywhere (the search box lives under the bar).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !mobileSearch) { event.preventDefault(); setMobileSearch(true) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileSearch])

  const lowStock = products.filter((product) => stockStatus(product) !== 'In Stock').slice(0, 4)
  const failed = syncLogs.filter((log) => log.status === 'Failed').slice(0, 2)
  const count = lowStock.length + failed.length

  return (
    <header
      className="sticky top-0 z-40 bg-chrome text-chrome-fg"
      // The bar takes the shop's theme colour (set by the colour dots in the side panel).
      style={{ ['--color-chrome' as string]: 'var(--color-primary)', ['--color-chrome-raised' as string]: 'var(--color-primary-hover)', ['--color-chrome-fg' as string]: 'var(--color-primary-fg)', ['--color-chrome-muted' as string]: 'var(--color-primary-muted)' }}
    >
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <button type="button" className={cn(chromeBtn, 'lg:hidden')} onClick={onMenu} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <button type="button" className={cn(chromeBtn, 'hidden lg:inline-flex')} onClick={onCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <PanelLeft className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={() => navigate('/home')} className="flex shrink-0 items-center gap-2" aria-label="Go to the Mobi home page" title="Mobi home page">
          <BrandMark brand={brand} className="h-7 w-7 rounded-full ring-2 ring-white/30" />
          {DEMO && <span className="hidden rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-accent-fg sm:inline">Demo</span>}
        </button>

        {/* Shop name, centred as in the reference layout */}
        <p className="min-w-0 flex-1 truncate text-center text-[13.5px] font-bold uppercase tracking-[0.12em] sm:text-[14.5px]" title={brand.name}>{brand.name}</p>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button type="button" className={chromeBtn} onClick={() => setMobileSearch((v) => !v)} aria-label="Search" aria-expanded={mobileSearch} title="Search products, bills, customers, IMEI (Ctrl+K)">
            <Search className="h-[18px] w-[18px]" />
          </button>
          <StoreSwitcher chrome />
          <div className="hidden lg:block"><BrandSwitcher chrome /></div>
          <LangToggle />

          <Dropdown
            className="w-80"
            trigger={({ toggle, open }) => (
              <button type="button" className={chromeBtn} aria-label="Notifications" onClick={toggle} aria-expanded={open}>
                <Bell className="h-[18px] w-[18px]" />
                {!read && count > 0 && <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e5484d] px-1 text-[10px] font-bold text-white ring-2 ring-chrome">{count}</span>}
              </button>
            )}
          >
            {(close) => (
              <div>
                <div className="flex items-center justify-between px-2.5 py-2">
                  <p className="text-[13px] font-semibold">Notifications</p>
                  <button type="button" className="text-[12px] font-semibold text-primary hover:underline" onClick={() => setRead(true)}>Mark all read</button>
                </div>
                {lowStock.map((product) => (
                  <button key={product.id} type="button" role="menuitem" onClick={() => { navigate('/inventory'); close() }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-surface-muted">
                    <ProductThumb category={product.category} image={product.image} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{product.name}</span>
                      <span className={cn('flex items-center gap-1 text-[12px]', product.stock === 0 ? 'text-error' : 'text-warning')}>
                        {product.stock === 0 ? <PackageX className="h-3.5 w-3.5" /> : <TriangleAlert className="h-3.5 w-3.5" />}
                        {product.stock === 0 ? 'Out of stock' : `Only ${product.stock} left`}
                      </span>
                    </span>
                  </button>
                ))}
                {failed.map((log) => (
                  <DropdownItem key={log.id} icon={<ShoppingBag className="h-4 w-4 text-error" />} onClick={() => { navigate('/ecommerce/sync-logs'); close() }}>
                    Sample sync issue for {log.sku}
                  </DropdownItem>
                ))}
                {count === 0 && <p className="px-3 py-4 text-center text-sm text-text-muted">You're all caught up.</p>}
              </div>
            )}
          </Dropdown>

          <Dropdown
            className="w-72"
            trigger={({ toggle, open }) => (
              <button type="button" onClick={toggle} aria-expanded={open} aria-label="Account menu" className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-1 transition-colors hover:bg-white/10 xl:pr-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-white">{initials(user.name)}</span>
                <span className="hidden text-left leading-tight xl:block">
                  <span className="block text-[12.5px] font-medium">{user.name}</span>
                  <span className="block text-[11px] text-chrome-muted">{role}</span>
                </span>
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="flex items-center gap-3 px-2.5 py-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">{initials(user.name)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold">{user.name}</span>
                    <span className="block truncate text-[12px] text-text-muted">{account?.email ?? demoSession?.email ?? role}</span>
                  </span>
                </div>
                <div className="px-1.5 pb-2"><ThemeSegmented /></div>
                <div className="border-t border-border pt-1">
                  <DropdownItem icon={<User className="h-4 w-4" />} onClick={() => { navigate('/settings'); close() }}>Profile</DropdownItem>
                  <DropdownItem icon={<Settings className="h-4 w-4" />} onClick={() => { navigate('/settings'); close() }}>Settings</DropdownItem>
                </div>
                {account ? (
                  <div className="mt-1 border-t border-border pt-1">
                    <DropdownItem icon={<LogOut className="h-4 w-4" />} onClick={signOut}>Sign out</DropdownItem>
                  </div>
                ) : (
                  <>
                    <div className="mt-1 border-t border-border pt-1">
                      <DropdownItem icon={<Home className="h-4 w-4" />} onClick={() => { navigate('/home'); close() }}>Mobi home page</DropdownItem>
                      <DropdownItem icon={<LogOut className="h-4 w-4" />} onClick={() => { demoSignOut(); navigate('/home'); close() }}>Sign out</DropdownItem>
                    </div>
                    <p className="eyebrow mt-1 border-t border-border px-2.5 pb-1 pt-2.5">Role (demo)</p>
                    {roles.map((item) => (
                      <DropdownItem key={item} active={item === role} icon={item === role ? <Check className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4 text-text-subtle" />} onClick={() => { setRole(item); notify(`Now signed in as ${item}`, 'info'); close() }}>
                        {item}
                      </DropdownItem>
                    ))}
                  </>
                )}
              </>
            )}
          </Dropdown>
        </div>
      </div>

      {banner}
      {mobileSearch && (
        <div className="mx-auto flex max-w-[720px] items-center gap-2 border-t border-white/10 px-3 py-2">
          <MegaSearch autoFocus onClose={() => setMobileSearch(false)} />
          <button type="button" className={chromeBtn} onClick={() => setMobileSearch(false)} aria-label="Close search"><X className="h-5 w-5" /></button>
        </div>
      )}
    </header>
  )
}

/** Switches the shop screens between English and Hindi. */
function LangToggle() {
  const { lang, setLang } = useLang()
  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
      className={cn(chromeBtn, 'w-auto min-w-8 px-1.5 text-[12px] font-semibold')}
      aria-label={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
      title={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
    >
      {lang === 'hi' ? 'EN' : 'हिं'}
    </button>
  )
}
