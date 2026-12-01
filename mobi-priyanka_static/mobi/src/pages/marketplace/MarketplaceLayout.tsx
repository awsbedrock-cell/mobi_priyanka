import { BarChart3, Boxes, LayoutDashboard, Truck } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { NavTabs } from '../../components/ui/Tabs'
import { ModuleBanner } from '../../marketplace/modules'

/**
 * Marketplace Hub — MONITOR the overall marketplace business.
 * Four read-mostly views; anything that changes listings, prices or connections lives in E-commerce Platforms.
 */
const tabs = [
  { to: '/marketplace', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/marketplace/orders', label: 'Order Tracking', icon: <Truck className="h-4 w-4" /> },
  { to: '/marketplace/stock', label: 'Stock Overview', icon: <Boxes className="h-4 w-4" /> },
  { to: '/marketplace/performance', label: 'Performance', icon: <BarChart3 className="h-4 w-4" /> },
]

export default function MarketplaceLayout() {
  return (
    <>
      <ModuleBanner module="hub" />
      <NavTabs items={tabs} className="mb-4" />
      <Outlet />
    </>
  )
}
