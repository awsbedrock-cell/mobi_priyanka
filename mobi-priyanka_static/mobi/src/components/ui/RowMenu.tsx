import { MoreVertical } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/utils'

export interface RowMenuItem {
  label: string
  icon?: ReactNode
  tone?: 'default' | 'danger'
  onSelect: () => void
}

/**
 * Three-dot (⋮) menu for a table row. The menu is positioned `fixed` next to the button,
 * so it is never clipped by a scrolling table; it follows the button on scroll and closes on outside click or Escape.
 */
export function RowMenu({ label, items }: { label: string; items: RowMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 0 })
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const place = useCallback(() => {
    if (!button.current) return
    const rect = button.current.getBoundingClientRect()
    const menuHeight = menu.current?.offsetHeight ?? 96
    const below = rect.bottom + 6 + menuHeight <= window.innerHeight
    setPos({ top: below ? rect.bottom + 6 : Math.max(8, rect.top - 6 - menuHeight), right: Math.max(8, window.innerWidth - rect.right) })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (!menu.current?.contains(target) && !button.current?.contains(target)) close()
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    // Follow the button when the page or the table scrolls.
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  return (
    <span className="inline-flex" onClick={(event) => event.stopPropagation()}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={cn('grid h-8 w-8 place-items-center rounded-lg border border-transparent text-text-muted transition hover:border-border hover:bg-surface-muted hover:text-text', open && 'border-border bg-surface-muted text-text')}
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {open && createPortal(
        <div ref={menu} role="menu" className="fixed z-50 min-w-[9.5rem] rounded-xl bg-surface-raised p-1.5 text-text shadow-pop" style={{ top: pos.top, right: pos.right }}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); item.onSelect() }}
              className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors', item.tone === 'danger' ? 'text-error hover:bg-error-soft' : 'hover:bg-surface-muted')}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </span>
  )
}
