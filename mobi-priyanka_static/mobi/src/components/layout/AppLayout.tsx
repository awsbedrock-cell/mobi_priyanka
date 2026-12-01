import { DemoBanner } from './DemoBanner'
import { DEMO } from '../../demo/config'
import { OfflineBanner } from './OfflineBanner'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { MobileDrawer, Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { cn } from '../../lib/utils'

function initialCollapsed() {
  try {
    const saved = localStorage.getItem('mobi-sidebar')
    if (saved) return saved === 'collapsed'
  } catch {
    /* storage blocked */
  }
  // Laptops get the icon rail by default; wide screens get labels.
  return typeof window !== 'undefined' && window.innerWidth < 1280
}

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const { pathname } = useLocation()
  const fullBleed = pathname === '/pos'

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  const toggle = () =>
    setCollapsed((value) => {
      try {
        localStorage.setItem('mobi-sidebar', value ? 'expanded' : 'collapsed')
      } catch {
        /* storage blocked */
      }
      return !value
    })

  return (
    <div className="min-h-dvh bg-bg" style={{ ['--header-h' as string]: DEMO ? '84px' : '56px' }}>
      <Topbar onMenu={() => setDrawerOpen(true)} onCollapse={toggle} collapsed={collapsed} banner={<DemoBanner />} />
      <div className="flex">
        <Sidebar collapsed={collapsed} onCollapse={toggle} />
        <div className="flex min-w-0 flex-1 flex-col">
          <OfflineBanner />
          <main className={cn('w-full flex-1 pb-24 md:pb-8', fullBleed ? 'px-0 pt-0 lg:pr-3 lg:pt-3' : 'mx-auto max-w-[1400px] px-3 pt-5 sm:px-5 lg:pl-3 lg:pr-6 lg:pt-6')}>
            <Outlet />
          </main>
        </div>
      </div>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <BottomNav onMore={() => setDrawerOpen(true)} />
    </div>
  )
}
