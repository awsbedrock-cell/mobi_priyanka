import { BatteryCharging, Headphones, ShieldCheck, Smartphone, Watch } from 'lucide-react'
import type { Product, ProductCategory } from '../../data/types'
import { cn } from '../../lib/utils'

const visuals: Record<ProductCategory, { icon: typeof Smartphone; tone: string }> = {
  Smartphones: { icon: Smartphone, tone: 'bg-surface-muted text-text-muted' },
  Audio: { icon: Headphones, tone: 'bg-surface-muted text-text-muted' },
  Wearables: { icon: Watch, tone: 'bg-surface-muted text-text-muted' },
  Accessories: { icon: ShieldCheck, tone: 'bg-surface-muted text-text-muted' },
  Chargers: { icon: BatteryCharging, tone: 'bg-surface-muted text-text-muted' },
}

export function ProductThumb({ category, size = 'md', className, image, brand }: { category: ProductCategory; size?: 'sm' | 'md' | 'xl'; className?: string; image?: string; brand?: string }) {
  const { icon: Icon, tone } = visuals[category]
  const box = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-xl', xl: 'h-full w-full rounded-card' }[size]
  if (image) return <img src={image} alt="" loading="lazy" className={cn('shrink-0 border border-border bg-white object-cover', box, className)} />
  if (size === 'xl') {
    // Display tile until a product photo is added: quiet surface, thin line glyph, brand set in type.
    return (
      <span className={cn('relative flex shrink-0 flex-col items-center justify-center gap-2 overflow-hidden border border-border bg-gradient-to-b from-surface to-surface-muted', box, className)}>
        <Icon className="h-9 w-9 text-text-subtle" strokeWidth={1} />
        {brand && <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-text-subtle">{brand}</span>}
      </span>
    )
  }
  const glyph = { sm: 'h-4 w-4', md: 'h-5 w-5' }[size]
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', box, tone, className)}>
      <Icon className={glyph} strokeWidth={2} />
    </span>
  )
}

export function ProductCell({ product, subtitle }: { product: Pick<Product, 'name' | 'category' | 'sku' | 'image'>; subtitle?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ProductThumb category={product.category} image={product.image} />
      <div className="min-w-0">
        <p className="truncate font-semibold">{product.name}</p>
        <p className="truncate text-xs text-text-muted">{subtitle ?? product.sku}</p>
      </div>
    </div>
  )
}
