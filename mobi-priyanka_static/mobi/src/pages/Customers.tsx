import { ChevronRight, IndianRupee, Search, UserCheck, UserPlus, Users } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput } from '../components/ui/Field'
import { Avatar } from '../components/ui/Misc'
import { LetterPicker, countByLetter, startsWithLetter } from '../components/customers/LetterPicker'
import { CUSTOMER_FONT, loadCustomerFont } from '../lib/pageFont'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { useToast } from '../components/ui/Toast'
import { useStore } from '../context/StoreContext'
import type { Customer } from '../data/types'
import { formatCurrency, formatDate, localToday } from '../lib/utils'

const PAGE_SIZE = 6
const blank = { name: '', phone: '', email: '', address: '' }

export default function Customers() {
  const { customers, addCustomer } = useStore()
  const navigate = useNavigate()
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [letter, setLetter] = useState('')
  const countBy = useMemo(() => countByLetter(customers.map((c) => c.name)), [customers])
  const active = customers.filter((c) => c.status === 'Active').length
  const lifetime = customers.reduce((sum, c) => sum + c.totalPurchase, 0)
  useEffect(loadCustomerFont, [])
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    // Nothing is listed until a letter is picked or something is searched.
    if (!term && !letter) return []
    return customers
      .filter((customer) => startsWithLetter(customer.name, letter) && (!term || [customer.name, customer.phone, customer.email].some((field) => field.toLowerCase().includes(term))))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [customers, query, letter])
  const showing = Boolean(query.trim() || letter)

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const columns: Column<Customer>[] = [
    {
      key: 'customer',
      header: 'Customer',
      mobile: 'title',
      render: (customer) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={customer.name} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{customer.name}</p>
            <p className="truncate text-xs text-text-muted md:hidden">{customer.phone}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', mobile: 'hidden', render: (customer) => <span className="whitespace-nowrap">{customer.phone}</span> },
    { key: 'email', header: 'Email', mobile: 'hidden', render: (customer) => <span className="text-text-muted">{customer.email}</span> },
    { key: 'total', header: 'Total Purchase', align: 'right', render: (customer) => <span className="font-bold">{formatCurrency(customer.totalPurchase)}</span> },
    { key: 'last', header: 'Last Purchase', render: (customer) => formatDate(customer.lastPurchase) },
    { key: 'status', header: 'Status', mobile: 'hidden', render: (customer) => <Badge tone={customer.status === 'Active' ? 'success' : 'neutral'}>{customer.status}</Badge> },
    { key: 'open', header: '', align: 'right', mobile: 'aside', render: () => <ChevronRight className="h-4 w-4 text-text-subtle" /> },
  ]

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.name.trim() || !/^[+\d][\d\s-]{7,}$/.test(form.phone.trim())) {
      setError('Enter a name and a valid phone number.')
      return
    }
    addCustomer({ id: `c${Date.now()}`, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || '—', address: form.address.trim() || '—', status: 'Active', totalPurchase: 0, lastPurchase: localToday(), notes: '', invoices: [] })
    notify(`${form.name.trim()} added`)
    setAdding(false)
    setForm(blank)
    setError('')
  }

  return (
    <>
      <div className="customer-font" style={{ fontFamily: CUSTOMER_FONT }}>
        <style>{'.customer-font :is(h1,h2,h3,h4,th,button,input,select){font-family:inherit}'}</style>
        {/* Hero header */}
        <section className="relative mb-4 overflow-hidden rounded-card bg-gradient-to-br from-primary-soft via-surface to-surface p-5 shadow-card sm:p-6">
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-primary/10 blur-2xl" aria-hidden />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-primary">Your people</p>
              <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.02em] text-text sm:text-[32px]">Customers</h1>
              <p className="mt-1 text-[14px] text-text-muted">Look anyone up by letter or search. Details stay private until you do.</p>
            </div>
            <Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setAdding(true)}>
              Add Customer
            </Button>
          </div>
          <dl className="relative mt-5 grid grid-cols-3 gap-2 sm:max-w-xl">
            {[
              { label: 'On record', value: customers.length, icon: Users },
              { label: 'Active', value: active, icon: UserCheck },
              { label: 'Lifetime sales', value: formatCurrency(lifetime), icon: IndianRupee },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="min-w-0 rounded-xl bg-surface/80 px-3 py-2.5 shadow-card backdrop-blur">
                <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-text-muted"><Icon className="h-3.5 w-3.5 text-primary" />{label}</dt>
                <dd className="mt-0.5 truncate text-[18px] font-bold tabular-nums tracking-[-0.01em]">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Card>
          <div className="space-y-4 border-b border-border p-3 sm:p-4">
            <SearchInput className="w-full" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search by name, phone or email…" aria-label="Search customers" />
            <LetterPicker value={letter} onChange={(l) => { setLetter(l); setPage(1) }} counts={countBy} />
          </div>
          {showing ? (
            <>
              <p className="px-4 pt-3 text-[13px] font-medium text-text-muted">{filtered.length} customer{filtered.length === 1 ? '' : 's'}{letter ? ` starting with ${letter}` : ''}{query.trim() ? ` matching “${query.trim()}”` : ''}</p>
              <DataTable columns={columns} rows={rows} rowKey={(customer) => customer.id} onRowClick={(customer) => navigate(`/customers/${customer.id}`)} empty="No customers match your search." />
              <div className="border-t border-border">
                <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="customers" />
              </div>
            </>
          ) : (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary"><Search className="h-6 w-6" /></span>
              <p className="mt-3 text-[17px] font-semibold tracking-[-0.01em]">Pick a letter or search to see a customer</p>
              <p className="mt-1 text-[13.5px] text-text-muted">Customer details stay hidden until you look someone up.</p>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add Customer"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" form="customer-form">
              Save Customer
            </Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          {error && (
            <p role="alert" className="rounded-control bg-error-soft px-3 py-2 text-sm font-medium text-error sm:col-span-2">
              {error}
            </p>
          )}
          <FormField label="Full Name" required>
            <input className="field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoFocus />
          </FormField>
          <FormField label="Phone" required>
            <input className="field" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91 98765 43210" />
          </FormField>
          <FormField label="Email" className="sm:col-span-2">
            <input className="field" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </FormField>
          <FormField label="Address" className="sm:col-span-2">
            <textarea className="field" rows={2} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
          </FormField>
        </form>
      </Modal>
    </>
  )
}
