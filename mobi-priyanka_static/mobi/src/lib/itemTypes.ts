/**
 * Item types ("categories" in the shop's own words): Mobiles, Smart TV's, Covers, Glass, …
 * Shown as the Inventory category tiles and in the Category dropdown of the product form.
 *
 * Each item type sits on one of the five base categories (Product.category), which keeps GST/HSN codes,
 * IMEI rules and marketplace listing fields working. A product's item type is stored in
 * Product.itemType; older products without one are placed by name and base category.
 * Shop-made item types ("+ Add Category") are kept in this browser with the rest of the shop data.
 */
import { useSyncExternalStore } from 'react'
import type { Product, ProductCategory } from '../data/types'
import { loadSaved, saveLocal } from './persist'

export interface ItemType {
  slug: string
  label: string
  /** Base category used for GST/HSN, IMEI and marketplace fields. */
  base: ProductCategory
  /** True for item types the shop created itself. */
  custom?: boolean
  /** Picture the shop uploaded for this category (data URL), shown on the category tile. */
  image?: string
}

const isTablet = (p: Product) => /\b(tab|ipad|pad)\b/i.test(p.name)
const isGlass = (p: Product) => /glass|guard|protector/i.test(p.name)

/** Built-in item types in display order, each with the rule that places products saved before item types existed. */
const builtIn: Array<ItemType & { test: (p: Product) => boolean }> = [
  { slug: 'mobiles', label: 'Mobiles', base: 'Smartphones', test: (p) => p.category === 'Smartphones' && !isTablet(p) },
  { slug: 'smart-tvs', label: "Smart TV's", base: 'Accessories', test: (p) => /\b(tv|television)\b/i.test(p.name) },
  { slug: 'acs', label: "AC's", base: 'Accessories', test: (p) => /\b(ac|air conditioner)\b/i.test(p.name) },
  { slug: 'smartwatches', label: 'Smart Watches', base: 'Wearables', test: (p) => p.category === 'Wearables' },
  { slug: 'earpods', label: 'Earpods', base: 'Audio', test: (p) => p.category === 'Audio' && /airpods|buds|earbuds|tws|pods/i.test(p.name) },
  { slug: 'laptops', label: 'Laptops', base: 'Accessories', test: (p) => /laptop|macbook|notebook/i.test(p.name) },
  { slug: 'tabs', label: 'Tabs', base: 'Smartphones', test: isTablet },
  { slug: 'headphones', label: 'Headphones', base: 'Audio', test: (p) => p.category === 'Audio' && /headphone|wh-|over-ear/i.test(p.name) },
  { slug: 'neckbands', label: 'Neckbands', base: 'Audio', test: (p) => /neckband/i.test(p.name) },
  { slug: 'earphones', label: 'Earphones', base: 'Audio', test: (p) => p.category === 'Audio' && /earphone|in-ear|wired/i.test(p.name) },
  { slug: 'speakers', label: 'Speakers', base: 'Audio', test: (p) => p.category === 'Audio' && /speaker|go 2|boombox|soundbar/i.test(p.name) },
  { slug: 'chargers', label: 'Chargers', base: 'Chargers', test: (p) => p.category === 'Chargers' },
  { slug: 'covers', label: 'Covers', base: 'Accessories', test: (p) => p.category === 'Accessories' && !isGlass(p) },
  { slug: 'glass', label: 'Glass', base: 'Accessories', test: (p) => p.category === 'Accessories' && isGlass(p) },
]

/** Base categories offered when the shop adds its own item type, with plain names. */
export const baseChoices: Array<{ value: ProductCategory; label: string }> = [
  { value: 'Smartphones', label: 'Phones & tablets' },
  { value: 'Audio', label: 'Audio' },
  { value: 'Wearables', label: 'Watches & bands' },
  { value: 'Chargers', label: 'Chargers & cables' },
  { value: 'Accessories', label: 'Accessories & other' },
]

const KEY = 'item-types'
const IMG_KEY = 'item-type-images'
let custom: ItemType[] = (loadSaved<ItemType[]>(KEY) ?? []).filter((t) => t && typeof t.slug === 'string' && typeof t.label === 'string')
let images: Record<string, string> = loadSaved<Record<string, string>>(IMG_KEY) ?? {}
const build = () => [...builtIn.map(({ slug, label, base }) => ({ slug, label, base })), ...custom].map((t) => (images[t.slug] ? { ...t, image: images[t.slug] } : { ...t, image: undefined }))
let snapshot: ItemType[] = build()
const listeners = new Set<() => void>()

export const slugify = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** All item types: built-in first, then the shop's own. */
export function useItemTypes(): ItemType[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => snapshot, () => snapshot)
}

/** Adds a shop-made item type. Returns it, or an error message when the name is empty or already used. */
/** Sets (or clears, with undefined) the picture of any category, built-in or the shop's own. */
export function setItemTypeImage(slug: string, image?: string) {
  images = { ...images }
  if (image) images[slug] = image
  else delete images[slug]
  saveLocal(IMG_KEY, images)
  snapshot = build()
  listeners.forEach((l) => l())
}

export function addItemType(label: string, base: ProductCategory, image?: string): ItemType | string {
  const name = label.trim().replace(/\s+/g, ' ')
  const slug = slugify(name)
  if (!slug) return 'Enter a category name.'
  if (snapshot.some((t) => t.slug === slug || t.label.toLowerCase() === name.toLowerCase())) return `"${name}" is already a category.`
  const next: ItemType = { slug, label: name.slice(0, 40), base, custom: true }
  custom = [...custom, next]
  saveLocal(KEY, custom)
  if (image) { images = { ...images, [slug]: image }; saveLocal(IMG_KEY, images) }
  snapshot = build()
  listeners.forEach((l) => l())
  return snapshot.find((t) => t.slug === slug) ?? next
}

/** The item type a product belongs to (its saved one, else the first built-in rule it matches). */
export function itemTypeOf(p: Product, types: ItemType[] = snapshot): string | undefined {
  if (p.itemType && types.some((t) => t.slug === p.itemType)) return p.itemType
  return builtIn.find((t) => t.test(p))?.slug
}
