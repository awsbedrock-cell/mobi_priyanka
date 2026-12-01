import { WhatsAppButton } from '../components/share/WhatsAppButton'
import { Copy, HandCoins, IndianRupee, NotebookPen, Search, Users } from 'lucide-react'
import { LetterPicker, countByLetter, startsWithLetter } from '../components/customers/LetterPicker'
import { useMemo, useState } from 'react'
import { useBrand } from '../branding/BrandProvider'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput, Select } from '../components/ui/Field'
import { Avatar, PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { useShopOps, type LedgerEntry } from '../context/ShopOpsContext'
import { useStore } from '../context/StoreContext'
import { formatCurrency, formatDate } from '../lib/utils'

interface Account {
  customerId: string
  name: string
  phone: string
  due: number
  lastDate: string
  oldestCredit: string
  entries: LedgerEntry[]
}

const daysSince = (iso: string) => Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 864e5))

export default function Udhaar() {
  const { ledger, addLedger } = useShopOps()
  const { customers } = useStore()
  const { brand, store } = useBrand()
  const notify = useToast()
  const [view, setView] = useState<'Due' | 'All'>('Due')
  const [query, setQuery] = useState('')
  const [letter, setLetter] = useState('')
  const [open, setOpen] = useState<Account | null>(null)
  const [paying, setPaying] = useState<Account | null>(null)
  const [adding, setAdding] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'Cash' | 'UPI' | 'Card'>('UPI')
  const [note, setNote] = useState('')
  const [customerId, setCustomerId] = useState('')

  const accounts = useMemo(() => {
    const map = new Map<string, Account>()
    for (const entry of [...ledger].sort((a, b) => a.date.localeCompare(b.date))) {
      const acc = map.get(entry.customerId) ?? { customerId: entry.customerId, name: entry.customerName, phone: entry.phone, due: 0, lastDate: entry.date, oldestCredit: '', entries: [] }
      acc.due += entry.kind === 'Credit sale' ? entry.amount : -entry.amount
      acc.lastDate = entry.date
      if (entry.kind === 'Credit sale' && !acc.oldestCredit) acc.oldestCredit = entry.date
      if (acc.due <= 0) acc.oldestCredit = ''
      acc.entries.unshift(entry)
      map.set(entry.customerId, acc)
    }
    return [...map.values()].sort((a, b) => b.due - a.due)
  }, [ledger])

  const inView = accounts.filter((acc) => view === 'All' || acc.due > 0)
  const letterCounts = useMemo(() => countByLetter(inView.map((acc) => acc.name)), [inView])
  // Nobody is listed until a letter is picked or something is searched.
  const lookingUp = Boolean(letter || query.trim())
  const shown = lookingUp
    ? inView.filter((acc) => startsWithLetter(acc.name, letter) && (!query.trim() || `${acc.name} ${acc.phone}`.toLowerCase().includes(query.trim().toLowerCase())))
    : []
  const outstanding = accounts.reduce((sum, acc) => sum + Math.max(0, acc.due), 0)
  const month = new Date().toISOString().slice(0, 7)
  const collected = ledger.filter((e) => e.kind === 'Payment' && e.date.startsWith(month)).reduce((sum, e) => sum + e.amount, 0)

  const reminder = (acc: Account) =>
    `Namaste ${acc.name} ji, ${brand.name} (${store.name}) par aapka ${formatCurrency(acc.due)} baaki hai. Kripya jaldi bhugtan karein. Dhanyavaad!`

  const copyReminder = async (acc: Account) => {
    try {
      await navigator.clipboard.writeText(reminder(acc))
      notify('Reminder copied. Paste it into WhatsApp.')
    } catch {
      notify('Copying is blocked here. Open the account to select the text.', 'error')
    }
  }

  const resetForm = () => {
    setAmount('')
    setNote('')
    setMethod('UPI')
    setCustomerId('')
  }

  const recordPayment = () => {
    const value = Math.round(Number(amount))
    if (!paying || !value || value <= 0) return notify('Enter the amount received', 'error')
    addLedger({ customerId: paying.customerId, customerName: paying.name, phone: paying.phone, kind: 'Payment', amount: value, note: note || 'Payment received', method })
    notify(`${formatCurrency(value)} received from ${paying.name}`)
    setPaying(null)
    setOpen(null)
    resetForm()
  }

  const addCredit = () => {
    const customer = customers.find((c) => c.id === customerId)
    const value = Math.round(Number(amount))
    if (!customer) return notify('Choose a customer', 'error')
    if (!value || value <= 0) return notify('Enter the amount given on credit', 'error')
    addLedger({ customerId: customer.id, customerName: customer.name, phone: customer.phone, kind: 'Credit sale', amount: value, note: note || 'Credit given' })
    notify(`${formatCurrency(value)} added to ${customer.name}'s udhaar`)
    setAdding(false)
    resetForm()
  }

  const columns: Column<Account>[] = [
    { key: 'name', header: 'Customer', mobile: 'title', render: (acc) => (
      <span className="flex items-center gap-3">
        <Avatar name={acc.name} size="sm" />
        <span className="min-w-0">
          <span className="block font-semibold">{acc.name}</span>
          <span className="block text-xs text-text-muted">{acc.phone}</span>
        </span>
      </span>
    ) },
    { key: 'due', header: 'Balance due', align: 'right', mobile: 'aside', render: (acc) => (acc.due > 0 ? <span className="font-extrabold text-error">{formatCurrency(acc.due)}</span> : <Badge tone="success">Settled</Badge>) },
    { key: 'age', header: 'Pending for', render: (acc) => (acc.due > 0 && acc.oldestCredit ? <Badge tone={daysSince(acc.oldestCredit) > 30 ? 'error' : daysSince(acc.oldestCredit) > 14 ? 'warning' : 'neutral'}>{daysSince(acc.oldestCredit)} days</Badge> : '—') },
    { key: 'last', header: 'Last entry', render: (acc) => formatDate(acc.lastDate) },
    { key: 'actions', header: '', align: 'right', mobile: 'field', render: (acc) => (
      <span className="inline-flex gap-2" onClick={(event) => event.stopPropagation()}>
        {acc.due > 0 && (
          <>
            <WhatsAppButton size="sm" phone={acc.phone} text={reminder(acc)} />
            <Button size="sm" onClick={() => { setAmount(String(acc.due)); setPaying(acc) }}>
              Receive
            </Button>
          </>
        )}
      </span>
    ) },
  ]

  return (
    <>
      <PageHeader
        title="Udhaar Book"
        subtitle="Credit given to customers, payments received and who to remind."
        actions={
          <Button icon={<NotebookPen className="h-4 w-4" />} onClick={() => setAdding(true)}>
            Add Udhaar
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-3">
        <StatCard label="Total outstanding" value={formatCurrency(outstanding)} icon={<IndianRupee className="h-5 w-5" />} tone="error" />
        <StatCard label="Customers with dues" value={accounts.filter((a) => a.due > 0).length} icon={<Users className="h-5 w-5" />} tone="warning" />
        <StatCard label="Collected this month" value={formatCurrency(collected)} icon={<HandCoins className="h-5 w-5" />} tone="success" />
      </div>

      <Card>
        <Toolbar className="sm:justify-between">
          <Tabs items={[{ value: 'Due', label: 'Balance due' }, { value: 'All', label: 'All accounts' }]} value={view} onChange={(v) => { setView(v); setLetter('') }} />
          <SearchInput className="sm:w-64" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or phone…" aria-label="Search customers" />
        </Toolbar>
        <div className="border-b border-border px-3 pb-3 sm:px-4">
          <LetterPicker value={letter} onChange={setLetter} counts={letterCounts} />
        </div>
        {lookingUp ? (
          <>
            <p className="px-4 pt-3 text-[12.5px] text-text-muted">{shown.length} account{shown.length === 1 ? '' : 's'}{letter ? ` starting with ${letter}` : ''}{query.trim() ? ` matching “${query.trim()}”` : ''}</p>
            <DataTable columns={columns} rows={shown} rowKey={(acc) => acc.customerId} onRowClick={setOpen} empty={view === 'Due' ? 'Nobody here owes you money. Try All accounts.' : 'No accounts match.'} />
          </>
        ) : (
          <div className="px-5 py-12 text-center">
            <Search className="mx-auto h-8 w-8 text-text-subtle" />
            <p className="mt-2 text-[14px] font-semibold">{inView.length ? 'Pick a letter or search to see an account' : 'No one owes you money right now'}</p>
            <p className="mt-1 text-[12.5px] text-text-muted">{inView.length ? `${inView.length} account${inView.length === 1 ? '' : 's'} · details stay hidden until you look someone up.` : 'Credit sales from billing show up here.'}</p>
          </div>
        )}
      </Card>

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open ? `${open.name} · Udhaar` : ''} size="md"
        footer={open && open.due > 0 ? (
          <>
            <Button variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyReminder(open)}>Copy reminder</Button>
            <WhatsAppButton phone={open.phone} text={reminder(open)} />
            <Button onClick={() => { setAmount(String(open.due)); setPaying(open) }}>Receive payment</Button>
          </>
        ) : undefined}
      >
        {open && (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between rounded-card bg-surface-muted p-4">
              <span className="text-sm text-text-muted">Balance due</span>
              <span className={open.due > 0 ? 'text-2xl font-extrabold text-error' : 'text-2xl font-extrabold text-success'}>{formatCurrency(Math.max(0, open.due))}</span>
            </div>
            {open.due > 0 && <p className="rounded-control border border-border p-3 text-sm text-text-muted">{reminder(open)}</p>}
            <ul className="divide-y divide-border">
              {open.entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block font-semibold">{entry.note}</span>
                    <span className="block text-xs text-text-muted">{formatDate(entry.date)} · {entry.kind}{entry.method ? ` · ${entry.method}` : ''}</span>
                  </span>
                  <span className={entry.kind === 'Payment' ? 'font-bold text-success' : 'font-bold'}>
                    {entry.kind === 'Payment' ? '−' : '+'}{formatCurrency(entry.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>

      <Modal open={paying !== null} onClose={() => { setPaying(null); resetForm() }} title="Receive payment" size="md"
        footer={<><Button variant="outline" onClick={() => { setPaying(null); resetForm() }}>Cancel</Button><Button onClick={recordPayment}>Save payment</Button></>}
      >
        {paying && (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">{paying.name} owes {formatCurrency(paying.due)}.</p>
            <FormField label="Amount received (₹)" required>
              <input id="pay-amount" type="number" min={1} className="field" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </FormField>
            <FormField label="Paid by">
              <Tabs items={(['UPI', 'Cash', 'Card'] as const).map((value) => ({ value, label: value }))} value={method} onChange={setMethod} className="[&>button]:flex-1 [&>button]:justify-center" />
            </FormField>
            <FormField label="Note">
              <input id="pay-note" className="field" placeholder="Optional" value={note} onChange={(event) => setNote(event.target.value)} />
            </FormField>
          </div>
        )}
      </Modal>

      <Modal open={adding} onClose={() => { setAdding(false); resetForm() }} title="Add Udhaar" size="md"
        footer={<><Button variant="outline" onClick={() => { setAdding(false); resetForm() }}>Cancel</Button><Button onClick={addCredit}>Add to book</Button></>}
      >
        <div className="space-y-3">
          <p className="text-sm text-text-muted">Credit sales from billing are added automatically. Use this for anything given on credit outside a bill.</p>
          <FormField label="Customer" required>
            <Select id="credit-customer" value={customerId} onChange={(event) => setCustomerId(event.target.value)} options={[{ value: '', label: 'Choose a customer' }, ...customers.map((c) => ({ value: c.id, label: c.name }))]} />
          </FormField>
          <FormField label="Amount (₹)" required>
            <input id="credit-amount" type="number" min={1} className="field" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </FormField>
          <FormField label="What for">
            <input id="credit-note" className="field" placeholder="e.g. Screen guard + cover" value={note} onChange={(event) => setNote(event.target.value)} />
          </FormField>
        </div>
      </Modal>
    </>
  )
}
