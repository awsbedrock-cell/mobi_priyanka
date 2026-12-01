import { localToday } from '../lib/utils'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useBrand } from '../branding/BrandProvider'
import { loadSaved, saveLocal } from '../lib/persist'

/** One line in a customer's credit (udhaar) book. */
export interface LedgerEntry {
  id: string
  customerId: string
  customerName: string
  phone: string
  date: string
  kind: 'Credit sale' | 'Payment'
  amount: number
  note: string
  method?: 'Cash' | 'UPI' | 'Card'
}

export type PhoneGrade = 'Like new' | 'Good' | 'Fair'

/** A second-hand phone bought from a customer or taken in exchange. */
export interface UsedPhone {
  id: string
  model: string
  storage: string
  imei: string
  grade: PhoneGrade
  source: 'Exchange' | 'Purchase'
  seller: string
  sellerId: string
  boughtOn: string
  buyPrice: number
  sellPrice: number
  status: 'In stock' | 'Sold'
  soldOn?: string
  soldPrice?: number
  buyer?: string
}

export const repairStages = ['Received', 'Diagnosing', 'Waiting for parts', 'Ready', 'Delivered'] as const
export type RepairStatus = (typeof repairStages)[number]

export interface RepairJob {
  id: string
  customer: string
  phone: string
  device: string
  imei: string
  issue: string
  technician: string
  estimate: number
  advance: number
  received: string
  promised: string
  status: RepairStatus
  finalAmount?: number
  delivered?: string
}

interface ShopOpsValue {
  ledger: LedgerEntry[]
  usedPhones: UsedPhone[]
  repairs: RepairJob[]
  addLedger: (entry: Omit<LedgerEntry, 'id' | 'date'>) => void
  dueFor: (customerId: string) => number
  addUsedPhone: (phone: Omit<UsedPhone, 'id' | 'boughtOn' | 'status'>) => UsedPhone
  sellUsedPhone: (id: string, price: number, buyer: string) => void
  addRepair: (job: Omit<RepairJob, 'id' | 'received' | 'status'>) => RepairJob
  updateRepair: (id: string, changes: Partial<RepairJob>) => void
}

const ShopOpsContext = createContext<ShopOpsValue | null>(null)

const today = () => localToday()
const daysFromNow = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)

/** Sample records so each screen opens in a realistic working state. */
function seedOps() {
  const ledger: LedgerEntry[] = [
    { id: 'L-3', customerId: 'c4', customerName: 'Tanvi Mam', phone: '+91 90123 45678', date: daysFromNow(-3), kind: 'Payment', amount: 2000, note: 'Part payment', method: 'UPI' },
    { id: 'L-2', customerId: 'c4', customerName: 'Tanvi Mam', phone: '+91 90123 45678', date: daysFromNow(-12), kind: 'Credit sale', amount: 7499, note: 'Redmi Buds 6 + charger' },
    { id: 'L-1', customerId: 'c2', customerName: 'Priya Singh', phone: '+91 91234 56780', date: daysFromNow(-20), kind: 'Credit sale', amount: 4990, note: 'Smart watch' },
  ]
  const usedPhones: UsedPhone[] = [
    { id: 'U-104', model: 'iPhone 13', storage: '128GB', imei: '356938035643809', grade: 'Good', source: 'Exchange', seller: 'Ankit Verma', sellerId: 'Aadhaar ••3412', boughtOn: daysFromNow(-6), buyPrice: 28000, sellPrice: 33500, status: 'In stock' },
    { id: 'U-103', model: 'Samsung Galaxy S22', storage: '256GB', imei: '352094101234561', grade: 'Like new', source: 'Purchase', seller: 'Rahul Jain', sellerId: 'DL ••7781', boughtOn: daysFromNow(-9), buyPrice: 24000, sellPrice: 28999, status: 'In stock' },
    { id: 'U-102', model: 'OnePlus 11R', storage: '128GB', imei: '863451049812347', grade: 'Fair', source: 'Exchange', seller: 'Walk-in', sellerId: 'Aadhaar ••0921', boughtOn: daysFromNow(-15), buyPrice: 14500, sellPrice: 17999, status: 'In stock' },
    { id: 'U-101', model: 'iPhone 12', storage: '64GB', imei: '353247104512340', grade: 'Good', source: 'Purchase', seller: 'Sneha Kapoor', sellerId: 'Aadhaar ••5530', boughtOn: daysFromNow(-24), buyPrice: 19000, sellPrice: 23500, status: 'Sold', soldOn: daysFromNow(-4), soldPrice: 23000, buyer: 'Walk-in' },
  ]
  const repairs: RepairJob[] = [
    { id: 'JC-2208', customer: 'Vikas Sharma', phone: '+91 98111 22334', device: 'iPhone 14', imei: '', issue: 'Cracked screen, touch working', technician: 'Imran', estimate: 14500, advance: 5000, received: daysFromNow(-1), promised: daysFromNow(1), status: 'Waiting for parts' },
    { id: 'JC-2207', customer: 'Neha Gupta', phone: '+91 99999 01234', device: 'Redmi Note 13', imei: '', issue: 'Charging port loose', technician: 'Suresh', estimate: 900, advance: 0, received: daysFromNow(-1), promised: daysFromNow(0), status: 'Ready' },
    { id: 'JC-2206', customer: 'Arjun Mehta', phone: '+91 97654 11223', device: 'Samsung Galaxy A54', imei: '', issue: 'Battery drains fast', technician: 'Imran', estimate: 2800, advance: 1000, received: daysFromNow(-3), promised: daysFromNow(-1), status: 'Diagnosing' },
    { id: 'JC-2205', customer: 'Pooja Rao', phone: '+91 90000 44556', device: 'Vivo V29', imei: '', issue: 'Water damage, no power', technician: 'Suresh', estimate: 3500, advance: 500, received: today(), promised: daysFromNow(3), status: 'Received' },
    { id: 'JC-2204', customer: 'Karan Malhotra', phone: '+91 98989 12121', device: 'iPhone 11', imei: '', issue: 'Back glass replacement', technician: 'Imran', estimate: 4200, advance: 2000, received: daysFromNow(-6), promised: daysFromNow(-4), status: 'Delivered', finalAmount: 4200, delivered: daysFromNow(-4) },
  ]
  return { ledger, usedPhones, repairs }
}

type OpsState = ReturnType<typeof seedOps>

export function ShopOpsProvider({ children }: { children: ReactNode }) {
  const { scope } = useBrand()
  return (
    <ScopedOps key={scope} scope={scope}>
      {children}
    </ScopedOps>
  )
}

function ScopedOps({ scope, children }: { scope: string; children: ReactNode }) {
  const key = `ops:${scope}`
  const [state, setState] = useState<OpsState>(() => loadSaved<OpsState>(key) ?? seedOps())
  useEffect(() => saveLocal(key, state), [key, state])

  const addLedger = useCallback((entry: Omit<LedgerEntry, 'id' | 'date'>) => {
    setState((s) => ({ ...s, ledger: [{ ...entry, id: `L-${Date.now()}`, date: today() }, ...s.ledger] }))
  }, [])

  const dueFor = useCallback((customerId: string) => state.ledger.reduce((sum, e) => (e.customerId !== customerId ? sum : e.kind === 'Credit sale' ? sum + e.amount : sum - e.amount), 0), [state.ledger])

  const addUsedPhone = useCallback((phone: Omit<UsedPhone, 'id' | 'boughtOn' | 'status'>) => {
    const record: UsedPhone = { ...phone, id: `U-${Date.now().toString().slice(-5)}`, boughtOn: today(), status: 'In stock' }
    setState((s) => ({ ...s, usedPhones: [record, ...s.usedPhones] }))
    return record
  }, [])

  const sellUsedPhone = useCallback((id: string, price: number, buyer: string) => {
    setState((s) => ({ ...s, usedPhones: s.usedPhones.map((p) => (p.id === id ? { ...p, status: 'Sold', soldOn: today(), soldPrice: price, buyer } : p)) }))
  }, [])

  const addRepair = useCallback(
    (job: Omit<RepairJob, 'id' | 'received' | 'status'>) => {
      const top = Math.max(2200, ...state.repairs.map((r) => Number(r.id.replace(/\D/g, '')) || 0))
      const created: RepairJob = { ...job, id: `JC-${top + 1}`, received: today(), status: 'Received' }
      setState((s) => ({ ...s, repairs: [created, ...s.repairs] }))
      return created
    },
    [state.repairs],
  )

  const updateRepair = useCallback((id: string, changes: Partial<RepairJob>) => {
    setState((s) => ({ ...s, repairs: s.repairs.map((r) => (r.id === id ? { ...r, ...changes } : r)) }))
  }, [])

  const value = useMemo<ShopOpsValue>(
    () => ({ ...state, addLedger, dueFor, addUsedPhone, sellUsedPhone, addRepair, updateRepair }),
    [state, addLedger, dueFor, addUsedPhone, sellUsedPhone, addRepair, updateRepair],
  )
  return <ShopOpsContext.Provider value={value}>{children}</ShopOpsContext.Provider>
}

export function useShopOps() {
  const ctx = useContext(ShopOpsContext)
  if (!ctx) throw new Error('useShopOps must be used inside ShopOpsProvider')
  return ctx
}
