/**
 * "+ Add Category": the shop creates its own item type (e.g. "Cables", "Smart Speakers").
 * Used as a dialog on the Inventory category grid and inline inside the product form.
 */
import { ImagePlus, Plus, X } from 'lucide-react'
import { shrinkImage } from '../../lib/images'
import { useId, useRef, useState } from 'react'
import type { ProductCategory } from '../../data/types'
import { addItemType, baseChoices, type ItemType } from '../../lib/itemTypes'
import { Button } from '../ui/Button'
import { FormField, Select } from '../ui/Field'
import { Modal } from '../ui/Modal'

export function AddCategoryFields({ onAdded, onCancel, autoFocus = true }: { onAdded: (type: ItemType) => void; onCancel?: () => void; autoFocus?: boolean }) {
  const [name, setName] = useState('')
  const [base, setBase] = useState<ProductCategory>('Accessories')
  const [error, setError] = useState('')
  const [image, setImage] = useState<string>()
  const fileRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const pick = async (file?: File) => {
    if (!file) return
    try { setImage(await shrinkImage(file, 360)); setError('') } catch (e) { setError((e as Error).message) }
  }
  const submit = () => {
    const result = addItemType(name, base, image)
    if (typeof result === 'string') { setError(result); return }
    setName(''); setError(''); setImage(undefined)
    onAdded(result)
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Category name" required>
          <input
            id={id} className="field" value={name} maxLength={40} autoFocus={autoFocus} placeholder="e.g. Cables, Power Banks"
            onChange={(e) => { setName(e.target.value); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } }}
          />
        </FormField>
        <FormField label="Type (for GST / HSN)">
          <Select options={baseChoices} value={base} onChange={(e) => setBase(e.target.value as ProductCategory)} />
        </FormField>
      </div>
      <div>
        <span className="label">Category image</span>
        <div className="flex items-center gap-3">
          {image ? (
            <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
              <img src={image} alt="Category image preview" className="h-full w-full object-cover" />
              <button type="button" aria-label="Remove category image" onClick={() => setImage(undefined)} className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-white"><X className="h-3 w-3" /></button>
            </span>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="grid h-16 w-16 shrink-0 place-items-center rounded-lg border-2 border-dashed border-border-strong text-text-subtle hover:border-primary hover:text-primary" aria-label="Upload category image"><ImagePlus className="h-5 w-5" /></button>
          )}
          <div className="text-[12px] text-text-muted">
            <button type="button" onClick={() => fileRef.current?.click()} className="font-semibold text-primary hover:underline">{image ? 'Change image' : 'Upload image'}</button>
            <p>Optional. A photo or icon makes the category easy to spot.</p>
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Category image file" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      </div>
      {error && <p role="alert" className="text-[12.5px] font-medium text-error">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>}
        <Button type="button" size="sm" icon={<Plus className="h-4 w-4" />} onClick={submit}>Add category</Button>
      </div>
    </div>
  )
}

export function AddCategoryDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (type: ItemType) => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Add Category" size="md">
      <p className="mb-3 text-[13px] text-text-muted">The new category shows up in Inventory and in the Category list of the product form.</p>
      {open && <AddCategoryFields onAdded={onAdded} onCancel={onClose} />}
    </Modal>
  )
}
