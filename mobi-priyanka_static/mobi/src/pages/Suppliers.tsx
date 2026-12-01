import { Factory, HandCoins, IndianRupee, Mail, MapPin, Pencil, Phone, Plus, Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProductThumb } from '../components/products/ProductThumb'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { FormField, SearchInput, Select } from '../components/ui/Field'
import { Avatar, PageHeader, StatCard } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { poTotal, useBusiness } from '../context/BusinessContext'
import { useStore } from '../context/StoreContext'
import type { Supplier } from '../data/business'
import { MultiSelect } from '../components/ui/MultiSelect'
import { useItemTypes } from '../lib/itemTypes'

/** Old sample suppliers used the five base categories; show them with today's category names. */
const legacy: Record<string, string> = { Smartphones: 'Mobiles', Audio: 'Earphones', Wearables: 'Smart Watches', Accessories: 'Covers', Chargers: 'Chargers' }
const modern = (list: string[]) => [...new Set(list.map((c) => legacy[c] ?? c))]
import { cn, formatCurrency, formatDate, localToday } from '../lib/utils'

const blank = { id: '', name: '', contact: '', phone: '', email: '', city: '', gstin: '', terms: '15', categories: [] as string[] }
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/

export default function Suppliers() {
  const { suppliers, purchases, saveSupplier, paySupplier } = useBusiness()
  const itemTypes = useItemTypes()
  const { products } = useStore()
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [openId, setOpenId] = useState<string | null>(null)
  const [form, setForm] = useState<typeof blank | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pay, setPay] = useState('')

  const list = useMemo(() => {
    const term = query.trim().toLowerCase()
    return suppliers.filter((s) => (category === 'All' || modern(s.categories).includes(category)) && (!term || `${s.name} ${s.contact} ${s.city} ${s.gstin}`.toLowerCase().includes(term)))
  }, [suppliers, query, category])

  const open = suppliers.find((s) => s.id === openId) ?? null
  const startEdit = (s: Supplier) => {
    setForm({ id: s.id, name: s.name, contact: s.contact, phone: s.phone, email: s.email, city: s.city === '—' ? '' : s.city, gstin: s.gstin, terms: String(s.terms), categories: modern(s.categories) })
    setErrors({})
    setOpenId(null)
  }
  // /suppliers/edit/:id opens that supplier's form directly (used from a purchase order with a missing email).
  const { id: editId } = useParams<{ id?: string }>()
  useEffect(() => {
    const target = editId ? suppliers.find((s) => s.id === editId) : undefined
    if (target) startEdit(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId])
  const ordersOf = (id: string) => purchases.filter((po) => po.supplierId === id)
  const owed = suppliers.reduce((sum, s) => sum + s.balance, 0)

  const submit = () => {
    if (!form) return
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Enter the business name'
    if (!/^(\+91[\s-]?)?[6-9]\d{4}\s?\d{5}$/.test(form.phone.trim())) next.phone = 'Enter a 10-digit Indian mobile number'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'This email looks incomplete'
    if (form.gstin && !GSTIN.test(form.gstin.trim().toUpperCase())) next.gstin = 'GSTIN is 15 characters, like 07AAACI1234F1Z5'
    if (form.categories.length === 0) next.categories = 'Pick what this supplier sells'
    setErrors(next)
    if (Object.keys(next).length) return
    const existing = form.id ? suppliers.find((x) => x.id === form.id) : undefined
    const supplier: Supplier = { ...(existing ?? { balance: 0, rating: 4, since: localToday() }), id: existing?.id ?? `s${Date.now()}`, name: form.name.trim(), contact: form.contact.trim() || form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), city: form.city.trim() || '—', gstin: form.gstin.trim().toUpperCase(), categories: form.categories, terms: Number(form.terms) || 0 }
    saveSupplier(supplier)
    notify(existing ? `${supplier.name} updated` : `${supplier.name} added`)
    setForm(null)
  }

  const recordPayment = () => {
    if (!open) return
    const amount = Math.round(Number(pay))
    if (!amount || amount <= 0) return notify('Enter the amount paid', 'error')
    if (amount > open.balance) return notify(`You owe ${formatCurrency(open.balance)}. Enter that or less.`, 'error')
    paySupplier(open.id, amount)
    notify(`${formatCurrency(amount)} paid to ${open.name}`)
    setPay('')
  }

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Distributors and wholesalers you buy from, with credit terms and what you owe."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setForm(blank); setErrors({}) }}>Add supplier</Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 lg:grid-cols-3 sm:gap-4">
        <StatCard label="Suppliers" value={suppliers.length} icon={<Factory className="h-5 w-5" />} />
        <StatCard label="You owe" value={formatCurrency(owed)} icon={<IndianRupee className="h-5 w-5" />} tone="error" />
        <StatCard label="Bought this month" value={formatCurrency(purchases.filter((po) => po.status !== 'Cancelled' && po.date.startsWith('2026-11')).reduce((s, po) => s + poTotal(po), 0))} icon={<HandCoins className="h-5 w-5" />} tone="success" />
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, city or GSTIN…" aria-label="Search suppliers" className="sm:max-w-sm sm:flex-1" />
        <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} options={['All', ...itemTypes.map((t) => t.label)]} className="sm:w-48" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => {
          const recent = [...new Set(ordersOf(s.id).flatMap((po) => po.lines.map((l) => l.productId)))].slice(0, 4)
          return (
            <Card key={s.id} className="flex cursor-pointer flex-col gap-4 p-5 transition-colors hover:border-primary" onClick={() => { setOpenId(s.id); setPay('') }}>
              <div className="flex items-start gap-3">
                <Avatar name={s.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="flex items-center gap-1 text-xs text-text-muted"><MapPin className="h-3.5 w-3.5" />{s.city} · {s.contact}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent"><Star className="h-3.5 w-3.5 fill-current" />{s.rating.toFixed(1)}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">{modern(s.categories).map((c) => <Badge key={c} dot={false}>{c}</Badge>)}</div>
              <div className="flex items-end justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-xs text-text-muted">You owe · {s.terms}-day credit</p>
                  <p className={cn('text-lg font-semibold tabular-nums', s.balance > 0 ? 'text-text' : 'text-success')}>{s.balance > 0 ? formatCurrency(s.balance) : 'Settled'}</p>
                </div>
                <div className="flex -space-x-2">{recent.map((id) => { const p = products.find((x) => x.id === id); return p ? <ProductThumb key={id} category={p.category} image={p.image} className="ring-2 ring-surface" /> : null })}</div>
              </div>
            </Card>
          )
        })}
        {list.length === 0 && <Card className="p-10 text-center text-sm text-text-muted md:col-span-2 xl:col-span-3">No suppliers match.</Card>}
      </div>

      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.name ?? ''} size="md" footer={open && <div className="flex w-full justify-end"><Button variant="outline" icon={<Pencil className="h-4 w-4" />} onClick={() => startEdit(open)}>Edit supplier</Button></div>}>
        {open && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-text-subtle" /><span className="select-all">{open.phone}</span></p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-text-subtle" />{open.email ? <span className="truncate select-all">{open.email}</span> : <span className="text-warning">No email — needed to email purchase orders</span>}</p>
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-text-subtle" />{open.city}</p>
              <p className="font-mono text-xs text-text-muted">GSTIN {open.gstin || '—'}</p>
            </div>
            <Card className="flex flex-col gap-3 bg-surface-muted p-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <p className="text-xs text-text-muted">Balance due</p>
                <p className="text-2xl font-semibold tabular-nums">{formatCurrency(open.balance)}</p>
              </div>
              {open.balance > 0 && (
                <div className="flex gap-2">
                  <input type="number" min={1} className="field h-10 w-36" placeholder="Amount ₹" value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Amount paid" />
                  <Button onClick={recordPayment}>Record payment</Button>
                </div>
              )}
            </Card>
            <div>
              <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold">Purchase orders</p><Link to="/purchases" className="text-xs font-semibold text-primary hover:underline">Open purchases</Link></div>
              <ul className="divide-y divide-border rounded-card border border-border">
                {ordersOf(open.id).map((po) => (
                  <li key={po.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                    <span><span className="font-semibold">{po.id}</span> <span className="text-text-muted">· {formatDate(po.date)}</span></span>
                    <span className="flex items-center gap-2"><Badge tone={po.status === 'Received' ? 'success' : po.status === 'Cancelled' ? 'error' : 'info'}>{po.status}</Badge><span className="tabular-nums">{formatCurrency(poTotal(po))}</span></span>
                  </li>
                ))}
                {ordersOf(open.id).length === 0 && <li className="px-3 py-4 text-center text-sm text-text-muted">No orders yet.</li>}
              </ul>
            </div>
            <p className="text-xs text-text-subtle">Supplier since {formatDate(open.since)}</p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit supplier" : "Add supplier"}
        size="md"
        footer={<div className="flex w-full justify-end gap-2"><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit}>Save supplier</Button></div>}
      >
        {form && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {([['name', 'Business name', true], ['contact', 'Contact person', false], ['phone', 'Mobile', true], ['email', 'Email', false], ['city', 'City', false], ['gstin', 'GSTIN', false]] as const).map(([key, label, required]) => (
              <FormField key={key} label={label} required={required}>
                <input className={cn('field', errors[key] && 'border-error')} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                {errors[key] && <p className="mt-1 text-xs text-error">{errors[key]}</p>}
              </FormField>
            ))}
            <FormField label="Credit days">
              <Select value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} options={['0', '7', '15', '21', '30', '45']} />
            </FormField>
            <FormField label="Sells" required className="sm:col-span-2">
              <MultiSelect label="Sells" options={itemTypes.map((t) => t.label)} value={form.categories} onChange={(categories) => setForm({ ...form, categories })} placeholder="Choose categories (Mobiles, Covers, Glass…)" invalid={Boolean(errors.categories)} />
              {errors.categories && <p className="mt-1 text-xs text-error">{errors.categories}</p>}
            </FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
