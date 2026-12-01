import { localToday } from '../lib/utils'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useBrand } from '../branding/BrandProvider'
import {
  initialActivity, initialPurchases, initialSales, initialStaff, initialSuppliers,
  type Activity, type PoEmail, type PurchaseOrder, type PurchaseStatus, type SaleLine, type SaleRecord, type SaleStatus, type StaffMember, type Supplier, type PaymentMode,
} from '../data/business'
import { loadSaved, saveLocal } from '../lib/persist'
import { useStore } from './StoreContext'

interface State {
  suppliers: Supplier[]
  purchases: PurchaseOrder[]
  staff: StaffMember[]
  sales: SaleRecord[]
  activity: Activity[]
}

interface BusinessValue extends State {
  saveSupplier: (supplier: Supplier) => void
  paySupplier: (id: string, amount: number) => void
  createPurchase: (po: Omit<PurchaseOrder, 'id' | 'date' | 'paid'>) => PurchaseOrder
  setPurchaseStatus: (id: string, status: PurchaseStatus) => void
  receivePurchase: (id: string) => void
  /** Record an email attempt for a purchase order (and optionally move its status). */
  setPurchaseEmail: (id: string, email: PoEmail, status?: PurchaseStatus) => void
  saveStaff: (member: StaffMember) => void
  recordSale: (sale: { id: string; customer: string; phone: string; payment: PaymentMode; lines: SaleLine[]; discount: number }) => void
  returnSale: (id: string) => void
  /** Edit a bill: customer, payment, discount and line qty/price. Stock moves by the qty change. */
  updateSale: (id: string, changes: Pick<SaleRecord, 'customer' | 'phone' | 'payment' | 'discount' | 'lines'>) => void
  log: (kind: Activity['kind'], text: string) => void
  poTotal: (po: PurchaseOrder) => number
  saleTotal: (sale: SaleRecord) => number
}

const Ctx = createContext<BusinessValue | null>(null)

const seed = (): State => ({ suppliers: initialSuppliers, purchases: initialPurchases, staff: initialStaff, sales: initialSales, activity: initialActivity })
export const poTotal = (po: PurchaseOrder) => po.lines.reduce((sum, line) => sum + line.qty * line.cost, 0)
export const saleTotal = (sale: SaleRecord) => sale.lines.reduce((sum, line) => sum + line.qty * line.price, 0) - sale.discount

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { scope } = useBrand()
  return <Scoped key={scope} scope={scope}>{children}</Scoped>
}

function Scoped({ scope, children }: { scope: string; children: ReactNode }) {
  const key = `biz:${scope}`
  const { adjustStock } = useStore()
  const [state, setState] = useState<State>(() => {
    const loaded: State = { ...seed(), ...loadSaved<State>(key) }
    // A send still marked "Sending" means the page closed before the provider answered: never assume it was sent.
    return {
      ...loaded,
      purchases: loaded.purchases.map((po) => (po.email?.status === 'Sending'
        ? { ...po, email: { ...po.email, status: 'Failed', outcomeUnknown: true, error: 'The page closed before the email provider confirmed. Check your Gmail Sent folder before sending again.' } }
        : po)),
    }
  })
  useEffect(() => saveLocal(key, state), [key, state])

  /** The signed-in user in the prototype. */
  const me = 'Nishu Saxena'
  const log = useCallback((kind: Activity['kind'], text: string) => {
    setState((s) => ({ ...s, activity: [{ id: `a${Date.now()}`, time: new Date().toISOString(), kind, text, by: me }, ...s.activity].slice(0, 40) }))
  }, [])

  const value = useMemo<BusinessValue>(() => ({
    ...state,
    poTotal,
    saleTotal,
    log,
    saveSupplier: (supplier) => {
      setState((s) => ({ ...s, suppliers: s.suppliers.some((x) => x.id === supplier.id) ? s.suppliers.map((x) => (x.id === supplier.id ? supplier : x)) : [supplier, ...s.suppliers] }))
      log('purchase', `Supplier ${supplier.name} saved`)
    },
    paySupplier: (id, amount) => {
      setState((s) => ({ ...s, suppliers: s.suppliers.map((x) => (x.id === id ? { ...x, balance: Math.max(0, x.balance - amount) } : x)) }))
      log('purchase', `Paid ₹${amount.toLocaleString('en-IN')} to ${state.suppliers.find((x) => x.id === id)?.name ?? 'supplier'}`)
    },
    createPurchase: (draft) => {
      const next = Math.max(...state.purchases.map((p) => Number(p.id.replace(/\D/g, '')) || 0), 2000) + 1
      const po: PurchaseOrder = { ...draft, id: `PO-${next}`, date: localToday(), paid: 0 }
      setState((s) => ({ ...s, purchases: [po, ...s.purchases] }))
      log('purchase', `${po.id} ${po.status === 'Draft' ? 'saved as draft' : 'created'}`)
      return po
    },
    setPurchaseStatus: (id, status) => {
      setState((s) => ({ ...s, purchases: s.purchases.map((p) => (p.id === id ? { ...p, status } : p)) }))
      log('purchase', `${id} marked ${status.toLowerCase()}`)
    },
    receivePurchase: (id) => {
      const po = state.purchases.find((p) => p.id === id)
      if (!po) return
      po.lines.forEach((line) => line.qty > line.received && adjustStock(line.productId, line.qty - line.received))
      const owed = po.lines.reduce((sum, line) => sum + (line.qty - line.received) * line.cost, 0)
      setState((s) => ({
        ...s,
        purchases: s.purchases.map((p) => (p.id === id ? { ...p, status: 'Received', lines: p.lines.map((l) => ({ ...l, received: l.qty })) } : p)),
        suppliers: s.suppliers.map((x) => (x.id === po.supplierId ? { ...x, balance: x.balance + owed } : x)),
      }))
      log('stock', `${id} received in full · stock updated`)
    },
    setPurchaseEmail: (id, email, status) => {
      setState((s) => ({ ...s, purchases: s.purchases.map((p) => (p.id === id ? { ...p, email, ...(status ? { status } : {}) } : p)) }))
      if (email.status === 'Sent') log('purchase', `${id} emailed to ${email.to}`)
      if (email.status === 'Failed') log('purchase', `${id} email failed`)
    },
    saveStaff: (member) => {
      setState((s) => ({ ...s, staff: s.staff.some((x) => x.id === member.id) ? s.staff.map((x) => (x.id === member.id ? member : x)) : [...s.staff, member] }))
      log('staff', `${member.name} saved as ${member.role}`)
    },
    recordSale: (sale) => {
      const record: SaleRecord = { ...sale, date: new Date().toISOString(), staffId: 'u1', status: sale.payment === 'Udhaar' ? 'Udhaar' : 'Paid' }
      setState((s) => ({ ...s, sales: [record, ...s.sales] }))
      log('sale', `Billed ${sale.id} · ${sale.lines.length} item${sale.lines.length > 1 ? 's' : ''}`)
    },
    returnSale: (id) => {
      const sale = state.sales.find((x) => x.id === id)
      if (!sale || sale.status === 'Returned') return
      sale.lines.forEach((line) => adjustStock(line.productId, line.qty))
      setState((s) => ({ ...s, sales: s.sales.map((x) => (x.id === id ? { ...x, status: 'Returned' } : x)) }))
      log('sale', `${id} returned · items back in stock`)
    },
    updateSale: (id, changes) => {
      const sale = state.sales.find((x) => x.id === id)
      if (!sale || sale.status === 'Returned') return
      const lines = changes.lines.filter((line) => line.qty > 0)
      // Put back what was sold before, take out what is sold now: only the difference moves.
      const before = new Map(sale.lines.map((line) => [line.productId, line.qty]))
      const after = new Map(lines.map((line) => [line.productId, line.qty]))
      for (const productId of new Set([...before.keys(), ...after.keys()])) {
        const delta = (before.get(productId) ?? 0) - (after.get(productId) ?? 0)
        if (delta) adjustStock(productId, delta)
      }
      const status: SaleStatus = changes.payment === 'Udhaar' ? 'Udhaar' : 'Paid'
      setState((s) => ({ ...s, sales: s.sales.map((x) => (x.id === id ? { ...x, ...changes, lines, status } : x)) }))
      log('sale', `${id} edited`)
    },
  }), [state, log, adjustStock])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useBusiness() {
  const value = useContext(Ctx)
  if (!value) throw new Error('useBusiness must be used inside BusinessProvider')
  return value
}
