/**
 * Brand Management: the brands the shop sells, each assigned to one or more categories (item types).
 * Brands drive the Brand dropdown in the product form (the chosen category's brands first) and the
 * Brands tab under Products. Brands found on products are always listed; shop-added brands and
 * category assignments are kept in this browser with the rest of the shop data.
 */
import { useSyncExternalStore } from 'react'
import { brands as seedBrands } from '../data/mock'
import { loadSaved, saveLocal } from './persist'

export interface ProductBrand {
  name: string
  /** Item-type slugs (categories) this brand belongs to. */
  categories: string[]
  /** True for brands the shop added itself. */
  custom?: boolean
}

const KEY = 'product-brands'
const clean = (list: unknown): ProductBrand[] =>
  Array.isArray(list)
    ? list.filter((b): b is ProductBrand => Boolean(b) && typeof b.name === 'string' && Array.isArray(b.categories)).map((b) => ({ name: b.name, categories: b.categories.filter((c) => typeof c === 'string'), custom: Boolean(b.custom) }))
    : []

let saved: ProductBrand[] = clean(loadSaved<ProductBrand[]>(KEY))
let snapshot: ProductBrand[] = build()
const listeners = new Set<() => void>()

function build(): ProductBrand[] {
  const byName = new Map<string, ProductBrand>()
  for (const name of seedBrands) byName.set(name.toLowerCase(), { name, categories: [] })
  for (const brand of saved) byName.set(brand.name.toLowerCase(), brand)
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function commit(next: ProductBrand[]) {
  saved = next
  saveLocal(KEY, saved)
  snapshot = build()
  listeners.forEach((listener) => listener())
}

export function useProductBrands(): ProductBrand[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => snapshot, () => snapshot)
}

/** Adds a brand under the given categories. Returns an error message when the name is empty or taken. */
export function addProductBrand(name: string, categories: string[]): ProductBrand | string {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 40)
  if (!clean) return 'Enter a brand name.'
  if (snapshot.some((b) => b.name.toLowerCase() === clean.toLowerCase())) return `"${clean}" is already a brand.`
  const brand: ProductBrand = { name: clean, categories: [...new Set(categories)], custom: true }
  commit([...saved.filter((b) => b.name.toLowerCase() !== clean.toLowerCase()), brand])
  return brand
}

/** Replaces the categories a brand is assigned to. */
export function setBrandCategories(name: string, categories: string[]) {
  const current = snapshot.find((b) => b.name === name)
  if (!current) return
  const next: ProductBrand = { ...current, categories: [...new Set(categories)] }
  commit([...saved.filter((b) => b.name !== name), next])
}

/** Removes a shop-added brand (built-in brands and brands on products stay). */
export function removeProductBrand(name: string) {
  commit(saved.filter((b) => !(b.custom && b.name === name)))
}

/** Brand names for a category: that category's brands first, then every other brand, then any extra (e.g. found on products). */
export function brandOptions(all: ProductBrand[], categorySlug: string | undefined, extra: string[] = []): { inCategory: string[]; others: string[] } {
  const names = new Set(all.map((b) => b.name))
  extra.forEach((n) => n && names.add(n))
  const inCategory = categorySlug ? all.filter((b) => b.categories.includes(categorySlug)).map((b) => b.name) : []
  const others = [...names].filter((n) => !inCategory.includes(n)).sort((a, b) => a.localeCompare(b))
  return { inCategory, others }
}
