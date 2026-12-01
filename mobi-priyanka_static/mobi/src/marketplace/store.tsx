/**
 * Marketplace Manager state (DEMO). Kept apart from the shop's own data (Products, Inventory, Sales),
 * saved only in this browser under the demo prefix, and cleared by "Reset demo".
 * No seller credentials, tokens or passwords are ever stored here.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { productPhotos } from '../data/photos'
import { loadSaved, saveLocal } from '../lib/persist'
import { channelById, type ChannelId } from './channels'
import {
  allocate, buildAccounts, buildHistory, buildLogs, buildMoves, buildOrders, buildProducts, buildSettings,
  type AccountStatus, type ActivityLog, type ChannelSettings, type Listing, type ListingStatus, type MpOrder, type MpProduct, type OrderStatus, type SellerAccount, type StockMove, type SyncStatus,
} from './seed'

export interface SyncJob {
  id: string
  channel: ChannelId
  productId: string
  sku: string
  qty: number
  stage: 'Queued' | 'Validating' | 'Success' | 'Failed'
  message?: string
}

interface State {
  version: number
  products: MpProduct[]
  orders: MpOrder[]
  logs: ActivityLog[]
  moves: StockMove[]
  accounts: SellerAccount[]
  settings: Record<ChannelId, ChannelSettings>
  queue: SyncJob[]
  dirty: string[]
}

const VERSION = 1
const KEY = 'marketplace'

function fresh(): State {
  const now = Date.now()
  const products = buildProducts(now)
  return { version: VERSION, products, orders: buildOrders(now, products), logs: buildLogs(now), moves: buildMoves(now, products), accounts: buildAccounts(now), settings: buildSettings(), queue: [], dirty: [] }
}

function load(): State {
  const saved = loadSaved<State>(KEY)
  if (!saved || saved.version !== VERSION) return fresh()
  const photos = productPhotos as Record<string, string | undefined>
  return { ...saved, queue: [], products: saved.products.map((p) => ({ ...p, image: p.image ?? photos[p.id] })) }
}

function persist(state: State) {
  const photos = productPhotos as Record<string, string | undefined>
  // Built-in photos are re-attached on load, so only photos the user added are written to storage.
  saveLocal(KEY, { ...state, queue: [], products: state.products.map((p) => (p.image && p.image === photos[p.id] ? { ...p, image: undefined } : p)) })
}

let seq = 0
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`
const nowIso = () => new Date().toISOString()

function useMarketplaceState() {
  const [state, setState] = useState<State>(load)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    persist(state)
  }, [state])

  const log = useCallback((entry: Omit<ActivityLog, 'id' | 'at'>) => {
    setState((s) => ({ ...s, logs: [{ ...entry, id: uid('log'), at: nowIso() }, ...s.logs].slice(0, 400) }))
  }, [])

  const upsertProduct = useCallback((p: MpProduct, isNew: boolean) => {
    setState((s) => ({
      ...s,
      products: isNew ? [allocate(p), ...s.products] : s.products.map((x) => (x.id === p.id ? allocate(p) : x)),
      dirty: [...new Set([...s.dirty, p.id])],
      logs: [{ id: uid('log'), at: nowIso(), channel: 'mobi' as const, activity: isNew ? 'Product Added' : 'Product Updated', status: 'Success' as SyncStatus, description: `${p.name} (${p.sku}) ${isNew ? 'added to' : 'updated in'} the central catalogue.`, ref: 'Product' }, ...s.logs],
    }))
  }, [])

  const deleteProduct = useCallback((id: string) => {
    setState((s) => {
      const p = s.products.find((x) => x.id === id)
      return { ...s, products: s.products.filter((x) => x.id !== id), logs: p ? [{ id: uid('log'), at: nowIso(), channel: 'mobi' as const, activity: 'Product Deleted', status: 'Info' as SyncStatus, description: `${p.name} removed from the demo catalogue.`, ref: 'Product' }, ...s.logs] : s.logs }
    })
  }, [])

  const setListing = useCallback((productId: string, channel: ChannelId, patch: Partial<Listing>, activity?: string) => {
    setState((s) => {
      const products = s.products.map((p) => {
        if (p.id !== productId || !p.listings[channel]) return p
        return allocate({ ...p, listings: { ...p.listings, [channel]: { ...p.listings[channel]!, ...patch, updatedAt: nowIso() } } })
      })
      const p = products.find((x) => x.id === productId)
      const logs = activity && p ? [{ id: uid('log'), at: nowIso(), channel, activity, status: 'Success' as SyncStatus, description: `${p.name} — ${activity.toLowerCase()} on ${channelById(channel).name} (demo).`, ref: 'Listing' }, ...s.logs] : s.logs
      return { ...s, products, logs }
    })
  }, [])

  const setListingStatus = useCallback((productId: string, channel: ChannelId, status: ListingStatus) => setListing(productId, channel, { status, note: undefined }, status === 'Demo Listed' ? 'Demo Listed' : `Listing ${status}`), [setListing])

  const setPrices = useCallback((changes: Array<{ productId: string; channel: ChannelId | 'base'; price: number }>) => {
    setState((s) => {
      const logs: ActivityLog[] = []
      const products = s.products.map((p) => {
        const mine = changes.filter((c) => c.productId === p.id)
        if (!mine.length) return p
        let next = { ...p, listings: { ...p.listings } }
        for (const c of mine) {
          if (c.channel === 'base') { logs.push({ id: uid('log'), at: nowIso(), channel: 'mobi', activity: 'Price Updated', status: 'Success', description: `${p.name}: base price ₹${p.price.toLocaleString('en-IN')} → ₹${c.price.toLocaleString('en-IN')}.`, ref: 'Price' }); next = { ...next, price: c.price } }
          else if (next.listings[c.channel]) {
            logs.push({ id: uid('log'), at: nowIso(), channel: c.channel, activity: 'Price Updated', status: 'Success', description: `${p.name}: ₹${next.listings[c.channel]!.price.toLocaleString('en-IN')} → ₹${c.price.toLocaleString('en-IN')} (demo price push).`, ref: 'Price' })
            next.listings[c.channel] = { ...next.listings[c.channel]!, price: c.price, updatedAt: nowIso() }
          }
        }
        return next
      })
      return { ...s, products, logs: [...logs, ...s.logs] }
    })
  }, [])

  const adjustStock = useCallback((productId: string, change: number, reason: string) => {
    setState((s) => {
      const products = s.products.map((p) => (p.id === productId ? allocate({ ...p, stock: Math.max(0, p.stock + change) }) : p))
      const p = products.find((x) => x.id === productId)!
      return {
        ...s, products, dirty: [...new Set([...s.dirty, productId])],
        moves: [{ id: uid('mv'), at: nowIso(), productId, change, reason, by: 'Nishu Saxena', balance: p.stock }, ...s.moves],
        logs: [{ id: uid('log'), at: nowIso(), channel: 'mobi' as const, activity: 'Inventory Updated', status: 'Success' as SyncStatus, description: `${p.name}: ${change > 0 ? '+' : ''}${change} (${reason}). New stock ${p.stock}.`, ref: 'Stock' }, ...s.logs],
      }
    })
  }, [])

  const setReorder = useCallback((productId: string, reorder: number) => setState((s) => ({ ...s, products: s.products.map((p) => (p.id === productId ? { ...p, reorder } : p)) })), [])

  /** Demo sync: queue → validation → simulated result. A few known sample cases fail on purpose. */
  const runSync = useCallback((productIds?: string[]) => {
    setState((s) => {
      const ids = productIds ?? (s.dirty.length ? s.dirty : s.products.slice(0, 4).map((p) => p.id))
      const jobs: SyncJob[] = []
      for (const id of ids) {
        const p = s.products.find((x) => x.id === id)
        if (!p) continue
        for (const ch of ['amazon', 'flipkart', 'meesho', 'blinkit'] as ChannelId[]) {
          const l = p.listings[ch]
          if (!l || l.status !== 'Demo Listed') continue
          jobs.push({ id: uid('job'), channel: ch, productId: id, sku: l.sellerSku, qty: l.qty, stage: 'Queued' })
        }
      }
      return { ...s, queue: jobs, dirty: [] }
    })
    const step = (fn: (q: SyncJob[]) => SyncJob[]) => setState((s) => ({ ...s, queue: fn(s.queue) }))
    window.setTimeout(() => step((q) => q.map((j) => ({ ...j, stage: 'Validating' }))), 700)
    window.setTimeout(() => {
      setState((s) => {
        const account = (c: ChannelId) => s.accounts.find((a) => a.channel === c)?.status
        const queue = s.queue.map((j) => {
          const p = s.products.find((x) => x.id === j.productId)
          let fail: string | undefined
          if (account(j.channel) !== 'Demo Connected') fail = `${channelById(j.channel).name} account is not connected in this demo — connect it in Seller Accounts.`
          else if (j.channel === 'meesho' && p && p.price > 20000) fail = 'Sample error: price above the category limit for this catalogue.'
          else if (j.channel === 'blinkit' && j.qty < 2) fail = 'Sample error: dark-store minimum is 2 units per SKU.'
          return { ...j, stage: fail ? ('Failed' as const) : ('Success' as const), message: fail ?? `Stock ${j.qty} accepted (demo).` }
        })
        const grouped = new Map<ChannelId, SyncJob[]>()
        queue.forEach((j) => grouped.set(j.channel, [...(grouped.get(j.channel) ?? []), j]))
        const logs: ActivityLog[] = []
        grouped.forEach((jobs, ch) => {
          const ok = jobs.filter((j) => j.stage === 'Success').length
          const bad = jobs.filter((j) => j.stage === 'Failed')
          if (ok) logs.push({ id: uid('log'), at: nowIso(), channel: ch, activity: 'Demo Stock Sync Completed', status: 'Success', description: `${ok} SKU${ok > 1 ? 's' : ''} validated and accepted by the demo sync queue.`, ref: 'Sync' })
          bad.forEach((j) => logs.push({ id: uid('log'), at: nowIso(), channel: ch, activity: 'Demo Stock Sync Failed', status: 'Failed', description: `${j.sku}: ${j.message}`, ref: 'Sync' }))
        })
        const accounts = s.accounts.map((a) => (grouped.has(a.channel) && a.status === 'Demo Connected' ? { ...a, lastConnection: nowIso(), lastEvent: 'Demo stock sync run' } : a))
        return { ...s, queue, accounts, logs: [...logs, ...s.logs] }
      })
    }, 1900)
  }, [])

  const setAccountStatus = useCallback((channel: ChannelId, status: AccountStatus, event: string) => {
    setState((s) => ({
      ...s,
      accounts: s.accounts.map((a) => (a.channel === channel ? { ...a, status, lastEvent: event, lastConnection: status === 'Demo Connected' ? nowIso() : a.lastConnection, sellerId: status === 'Demo Connected' && a.sellerId === '—' ? `DEMO-${channel.slice(0, 3).toUpperCase()}-00${s.accounts.indexOf(a) + 1}` : a.sellerId } : a)),
      logs: [{ id: uid('log'), at: nowIso(), channel, activity: status === 'Authorization Pending' ? 'Marketplace Connection Pending' : status === 'Demo Connected' ? 'Demo Connection Added' : 'Marketplace Disconnected', status: (status === 'Demo Connected' ? 'Success' : status === 'Authorization Pending' ? 'Pending' : 'Info') as SyncStatus, description: event, ref: 'Account' }, ...s.logs],
    }))
  }, [])

  const setOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId ? { ...o, status, payment: status === 'Delivered' && o.payment === 'COD — due' ? 'Paid' : status === 'Cancelled' ? (o.payment === 'Paid' ? 'Refund pending' : o.payment) : o.payment, history: [...o.history, { status, at: nowIso() }] } : o)),
      logs: [{ id: uid('log'), at: nowIso(), channel: s.orders.find((o) => o.id === orderId)!.channel, activity: `Order ${status}`, status: 'Success' as SyncStatus, description: `Order ${orderId} marked ${status} (demo).`, ref: 'Order' }, ...s.logs],
    }))
  }, [])

  const simulateOrder = useCallback(() => {
    setState((s) => {
      const listed = s.products.filter((p) => Object.values(p.listings).some((l) => l?.status === 'Demo Listed'))
      const p = listed[Math.floor(Math.random() * listed.length)]
      const ch = (Object.keys(p.listings) as ChannelId[]).find((c) => p.listings[c]!.status === 'Demo Listed')!
      const at = nowIso()
      const order: MpOrder = { ...s.orders[0], id: `${channelById(ch).orderPrefix}-DEMO-${Math.floor(Math.random() * 1e6)}`, channel: ch, productId: p.id, product: p.name, sku: p.listings[ch]!.sellerSku, qty: 1, amount: p.listings[ch]!.price, date: at, status: 'New', payment: 'Paid', courier: channelById(ch).courier, history: buildHistory('New', at) }
      return {
        ...s, orders: [order, ...s.orders],
        products: s.products.map((x) => (x.id === p.id ? allocate({ ...x, reserved: x.reserved + 1 }) : x)),
        logs: [{ id: uid('log'), at, channel: ch, activity: 'Sample Order Received', status: 'Info' as SyncStatus, description: `1 × ${p.name} — new sample order, 1 unit reserved.`, ref: 'Order' }, ...s.logs],
      }
    })
  }, [])

  const saveSettings = useCallback((channel: ChannelId, next: ChannelSettings) => {
    setState((s) => ({ ...s, settings: { ...s.settings, [channel]: next }, logs: [{ id: uid('log'), at: nowIso(), channel, activity: 'Settings Saved', status: 'Success' as SyncStatus, description: `${channelById(channel).name} marketplace settings updated (demo).`, ref: 'Settings' }, ...s.logs] }))
  }, [])

  const resetMarketplace = useCallback(() => setState(fresh()), [])

  return { ...state, log, upsertProduct, deleteProduct, setListing, setListingStatus, setPrices, adjustStock, setReorder, runSync, setAccountStatus, setOrderStatus, simulateOrder, saveSettings, resetMarketplace }
}

type Ctx = ReturnType<typeof useMarketplaceState>
const MarketplaceContext = createContext<Ctx | null>(null)

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const value = useMarketplaceState()
  const memo = useMemo(() => value, [value])
  return <MarketplaceContext.Provider value={memo}>{children}</MarketplaceContext.Provider>
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext)
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider')
  return ctx
}

export { uid }
