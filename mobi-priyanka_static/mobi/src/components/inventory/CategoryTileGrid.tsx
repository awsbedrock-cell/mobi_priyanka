import { Boxes, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { stockStatus, useStore } from '../../context/StoreContext'
import type { Product } from '../../data/types'
import { shrinkImage } from '../../lib/images'
import { itemTypeOf, setItemTypeImage, useItemTypes } from '../../lib/itemTypes'
import { cn, formatNumber } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { categoryArt } from './CategoryArt'

/**
 * Picture tiles for every category (item type): image, name and item/unit counts, with a
 * "change image" button on each tile. Each tile opens that category's Inventory page.
 * With `onAdd`, a dashed "+ Add Category" tile is shown last.
 */
export function CategoryTileGrid({ onAdd }: { onAdd?: () => void }) {
  const { products } = useStore()
  const notify = useToast()
  const itemTypes = useItemTypes()
  const [picFor, setPicFor] = useState<string | null>(null)
  const picType = picFor ? itemTypes.find((t) => t.slug === picFor) : undefined
  const picRef = useRef<HTMLInputElement>(null)
  const onPic = async (file?: File) => {
    if (!file || !picFor) return
    try { setItemTypeImage(picFor, await shrinkImage(file, 360)); notify('Category image saved') } catch (e) { notify((e as Error).message, 'error') }
  }
  const inType = (slug: string) => (p: Product) => itemTypeOf(p, itemTypes) === slug

  return (
    <>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 xl:grid-cols-7">
        {itemTypes.map((t) => {
          const list = products.filter(inType(t.slug))
          const issues = list.filter((p) => stockStatus(p) !== 'In Stock').length
          const Art = categoryArt[t.slug]
          return (
            <li key={t.slug} className="group/tile relative">
              <Link to={`/inventory/category/${t.slug}`} className="group block text-center">
                <span className={cn('relative block aspect-square overflow-hidden rounded-xl border border-border bg-white transition group-hover:border-primary/50 group-hover:shadow-card', !t.image && 'p-3')}>
                  {t.image ? <img src={t.image} alt="" className="h-full w-full object-cover" /> : Art ? <Art /> : <Boxes className="h-full w-full text-text-subtle" />}
                  {issues > 0 && <span className="absolute right-1.5 top-1.5 rounded-full bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-bold text-warning">{issues} low/out</span>}
                </span>
                <span className="mt-2 block truncate text-[14px] font-medium group-hover:text-primary">{t.label}</span>
                <span className="block text-[11.5px] text-text-muted">{list.length ? `${list.length} ${list.length === 1 ? 'item' : 'items'} · ${formatNumber(list.reduce((s, p) => s + p.stock, 0))} units` : 'No items yet'}</span>
              </Link>
              <button type="button" onClick={() => setPicFor(t.slug)} aria-label={`Change image for ${t.label}`} title="Change image" className="absolute left-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full border border-border bg-white/95 text-text-muted opacity-0 shadow-sm transition hover:text-primary focus:opacity-100 group-hover/tile:opacity-100 [@media(hover:none)]:opacity-100"><ImagePlus className="h-3.5 w-3.5" /></button>
            </li>
          )
        })}
        {onAdd && (
          <li>
            <button type="button" onClick={onAdd} className="group block w-full text-center" aria-label="Add a new category">
              <span className="grid aspect-square grid-cols-1 place-items-center rounded-xl border-2 border-dashed border-border-strong bg-surface-muted/60 text-text-subtle transition group-hover:border-primary group-hover:bg-primary-soft group-hover:text-primary">
                <Plus className="h-9 w-9" />
              </span>
              <span className="mt-2 block truncate text-[14px] font-medium text-primary">+ Add Category</span>
              <span className="block text-[11.5px] text-text-muted">Create your own</span>
            </button>
          </li>
        )}
      </ul>

      <Modal open={Boolean(picType)} onClose={() => setPicFor(null)} title={picType ? `${picType.label}: category image` : 'Category image'} size="md"
        footer={<Button variant="outline" onClick={() => setPicFor(null)}>Done</Button>}>
        {picType && (
          <div className="flex items-center gap-4">
            <span className={cn('block h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-white', !picType.image && 'p-2')}>
              {picType.image ? <img src={picType.image} alt={`${picType.label} category`} className="h-full w-full object-cover" /> : categoryArt[picType.slug]?.() ?? <Boxes className="h-full w-full text-text-subtle" />}
            </span>
            <div className="space-y-2">
              <Button size="sm" icon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => picRef.current?.click()}>{picType.image ? 'Change image' : 'Upload image'}</Button>
              {picType.image && <Button size="sm" variant="ghost" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => { setItemTypeImage(picType.slug); notify('Image removed') }}>Use default picture</Button>}
              <p className="text-[12px] text-text-muted">JPG or PNG. Shown on the category tile.</p>
            </div>
            <input ref={picRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Category image file" onChange={(e) => { void onPic(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        )}
      </Modal>
    </>
  )
}
