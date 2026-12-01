import { useLang } from '../../i18n'
import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../../lib/utils'

const base = 'inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors'
const on = 'bg-bg-subtle text-text font-semibold shadow-[inset_0_0_0_1px_rgb(var(--color-border-strong)/0.6)]'
const off = 'text-text-muted hover:bg-surface-muted hover:text-text'

export interface TabItem<T extends string = string> {
  value: T
  label: string
  icon?: ReactNode
}

/** Pill tabs that scroll horizontally on small screens. */
export function Tabs<T extends string>({ items, value, onChange, className }: { items: TabItem<T>[]; value: T; onChange: (value: T) => void; className?: string }) {
  const { tx } = useLang()
  return (
    <div role="tablist" className={cn('no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 py-1', className)}>
      {items.map((item) => (
        <button key={item.value} role="tab" type="button" aria-selected={item.value === value} onClick={() => onChange(item.value)} className={cn(base, item.value === value ? on : off)}>
          {item.icon}
          {tx(item.label)}
        </button>
      ))}
    </div>
  )
}

export function NavTabs({ items, className }: { items: Array<{ to: string; label: string; icon?: ReactNode; end?: boolean }>; className?: string }) {
  const { tx } = useLang()
  const ref = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  // Keep the active tab visible when the row scrolls sideways (phones, tablets).
  useEffect(() => {
    const nav = ref.current
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nav && active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2)
  }, [pathname])
  return (
    <nav ref={ref} className={cn('no-scrollbar relative -mx-1 flex gap-1 overflow-x-auto px-1 py-1', className)}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn(base, isActive ? on : off)}>
          {item.icon}
          {tx(item.label)}
        </NavLink>
      ))}
    </nav>
  )
}
