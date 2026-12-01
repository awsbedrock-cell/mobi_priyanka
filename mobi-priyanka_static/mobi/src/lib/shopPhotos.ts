/** Shop photos (counter, signboard, inside the shop), kept per store in this browser and shown on the shop website. */
import { useSyncExternalStore } from 'react'
import { loadSaved, saveLocal } from './persist'

export const MAX_SHOP_PHOTOS = 6
const key = (storeId: string) => `shop-photos:${storeId}`
const cache = new Map<string, string[]>()
const listeners = new Set<() => void>()
const EMPTY: string[] = []

function read(storeId: string) {
  if (!cache.has(storeId)) cache.set(storeId, (loadSaved<string[]>(key(storeId)) ?? []).filter((x) => typeof x === 'string' && x.startsWith('data:image/')))
  return cache.get(storeId) ?? EMPTY
}

export function useShopPhotos(storeId: string): string[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => read(storeId), () => read(storeId))
}

export function setShopPhotos(storeId: string, photos: string[]) {
  const next = photos.slice(0, MAX_SHOP_PHOTOS)
  cache.set(storeId, next)
  saveLocal(key(storeId), next)
  listeners.forEach((l) => l())
}
