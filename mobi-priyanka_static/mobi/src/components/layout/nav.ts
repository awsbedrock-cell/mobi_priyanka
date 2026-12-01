import { Network, Wand2, Globe, ArrowLeftRight, BarChart3, Boxes, ClipboardList, Factory, LayoutDashboard, NotebookPen, Package, ReceiptText, Settings, ShoppingCart, Store, UserCog, Users, Wallet, Wrench, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
  end?: boolean
  group: string
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true, group: 'Overview' },
  { to: '/setup', label: 'Shop Setup & GST', short: 'Setup', icon: Wand2, group: 'Overview' },
  { to: '/pos', label: 'Sales (POS)', short: 'POS', icon: ShoppingCart, group: 'Sell' },
  { to: '/sales', label: 'Sales History', short: 'Sales', icon: ReceiptText, group: 'Sell' },
  { to: '/exchange', label: 'Exchange & Used', short: 'Exchange', icon: ArrowLeftRight, group: 'Sell' },
  { to: '/repairs', label: 'Repairs', short: 'Repairs', icon: Wrench, group: 'Sell' },
  { to: '/udhaar', label: 'Udhaar Book', short: 'Udhaar', icon: NotebookPen, group: 'Sell' },
  { to: '/products', label: 'Products', short: 'Products', icon: Package, group: 'Stock' },
  { to: '/inventory', label: 'Inventory', short: 'Stock', icon: Boxes, group: 'Stock' },
  { to: '/purchases', label: 'Purchases', short: 'Purchases', icon: ClipboardList, group: 'Stock' },
  { to: '/suppliers', label: 'Suppliers', short: 'Suppliers', icon: Factory, group: 'Stock' },
  { to: '/online-store', label: 'Online Store', short: 'Store', icon: Globe, group: 'Online' },
  { to: '/ecommerce', label: 'E-commerce Platforms', short: 'E-com', icon: Store, group: 'Online' },
  { to: '/marketplace', label: 'Marketplace Hub', short: 'Market', icon: Network, group: 'Online' },
  { to: '/customers', label: 'Customers', short: 'Customers', icon: Users, group: 'People' },
  { to: '/staff', label: 'Staff & Roles', short: 'Staff', icon: UserCog, group: 'People' },
  { to: '/reports', label: 'Reports', short: 'Reports', icon: BarChart3, group: 'Business' },
  { to: '/expenses', label: 'Expenses', short: 'Expenses', icon: Wallet, group: 'Business' },
  { to: '/settings/bill', label: 'Bill Setup', short: 'Bill', icon: ReceiptText, group: 'Business' },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings, group: 'Business' },
]
