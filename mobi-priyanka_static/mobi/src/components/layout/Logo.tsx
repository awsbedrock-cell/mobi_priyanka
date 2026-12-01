import { brandInitials, useBrand } from '../../branding/BrandProvider'
import type { Brand } from '../../branding/types'
import { cn } from '../../lib/utils'

/** Square brand mark: the uploaded logo, the built-in Mobi mark, or a monogram. */
export function BrandMark({ brand, className }: { brand: Pick<Brand, 'id' | 'name' | 'logo'>; className?: string }) {
  if (brand.logo) return <img src={brand.logo} alt="" className={cn('h-9 w-9 shrink-0 rounded-xl border border-border bg-surface object-contain', className)} />
  return (
    <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-extrabold text-primary-fg shadow-brand', className)}>
      {brand.id === 'mobi' ? (
        <MobiGlyph className="h-[62%] w-[62%]" />
      ) : (
        brandInitials(brand.name)
      )}
    </span>
  )
}

/** Mobi mark: a simple phone outline with a tick, in white on the brand colour. */
export function MobiGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <path d="M9.2 12.2l2 2 3.6-3.8" />
      <path d="M10.5 18.2h3" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  const { brand } = useBrand()
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <BrandMark brand={brand} />
      <span className="min-w-0 leading-none">
        <span className={cn('block truncate text-text', brand.id === 'mobi' ? 'text-[18px] font-bold lowercase tracking-[-0.02em]' : 'text-[15px] font-semibold')}>{brand.name}</span>
        <span className="block truncate text-[10px] font-semibold text-text-muted">{brand.tagline}</span>
      </span>
    </span>
  )
}
