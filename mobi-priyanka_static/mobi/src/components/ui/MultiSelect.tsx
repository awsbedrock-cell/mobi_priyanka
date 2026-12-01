import { Check, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../lib/utils'

/** Dropdown with tick boxes for picking several options (e.g. what a supplier sells). */
export function MultiSelect({ options, value, onChange, placeholder = 'Choose…', label, invalid }: { options: string[]; value: string[]; onChange: (next: string[]) => void; placeholder?: string; label: string; invalid?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  const all = [...options, ...value.filter((v) => !options.includes(v))]
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((v) => !v)}
        className={cn('field flex min-h-10 items-center gap-2 py-1.5 text-left', invalid && 'border-error')}>
        <span className="flex min-w-0 flex-1 flex-wrap gap-1">
          {value.length === 0 ? <span className="text-text-subtle">{placeholder}</span> : value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-1.5 py-0.5 text-[12px] font-medium text-primary">
              {v}
              <span role="button" tabIndex={-1} aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); toggle(v) }} className="hover:text-text"><X className="h-3 w-3" /></span>
            </span>
          ))}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-text-subtle transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-multiselectable="true" aria-label={label} className="scroll-thin absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-pop">
          {all.map((o) => {
            const on = value.includes(o)
            return (
              <li key={o} role="option" aria-selected={on}>
                <button type="button" onClick={() => toggle(o)} className={cn('flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] hover:bg-surface-muted', on && 'font-semibold text-primary')}>
                  <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-primary bg-primary text-primary-fg' : 'border-border-strong')}>{on && <Check className="h-3 w-3" />}</span>
                  {o}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
