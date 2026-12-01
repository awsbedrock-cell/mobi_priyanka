import { CalendarDays, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput, Select } from '../components/ui/Field'
import { PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { useStore } from '../context/StoreContext'
import { expenseCategories } from '../data/mock'
import type { Expense } from '../data/types'
import { cn, formatCurrency, formatDate, localToday } from '../lib/utils'

const methods: Expense['method'][] = ['Cash', 'UPI', 'Card', 'Bank Transfer']
const today = () => localToday()
const blank = () => ({ date: today(), category: expenseCategories[0], description: '', amount: '', method: methods[1] })

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export default function Expenses() {
  const { expenses, addExpense, deleteExpense, updateExpense } = useStore()
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<Expense | null>(null)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  // Monthly Expenses: pick a year, then a month (or the whole year) to see and edit its expenses.
  const years = useMemo(() => [...new Set([new Date().getFullYear(), ...expenses.map((e) => Number(e.date.slice(0, 4)))])].sort((a, b) => b - a), [expenses])
  const [year, setYear] = useState(() => years[0])
  const [month, setMonth] = useState<number | 'all'>(() => {
    const latest = [...expenses].sort((a, b) => b.date.localeCompare(a.date))[0]
    return latest && Number(latest.date.slice(0, 4)) === years[0] ? Number(latest.date.slice(5, 7)) - 1 : 'all'
  })
  const inYear = expenses.filter((e) => Number(e.date.slice(0, 4)) === year)
  const monthTotals = MONTHS.map((_, i) => {
    const list = inYear.filter((e) => Number(e.date.slice(5, 7)) - 1 === i)
    return { count: list.length, amount: list.reduce((s, e) => s + e.amount, 0) }
  })
  const yearTotal = inYear.reduce((s, e) => s + e.amount, 0)
  const periodLabel = month === 'all' ? `${year}` : `${MONTHS[month]} ${year}`

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return expenses
      .filter((expense) => Number(expense.date.slice(0, 4)) === year && (month === 'all' || Number(expense.date.slice(5, 7)) - 1 === month))
      .filter((expense) => (category === 'All Categories' || expense.category === category) && (!term || expense.description.toLowerCase().includes(term) || expense.id.toLowerCase().includes(term)))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, query, category, year, month])
  const periodTotal = rows.reduce((s, e) => s + e.amount, 0)

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const byCategory = expenseCategories
    .map((name) => ({ name, amount: expenses.filter((expense) => expense.category === name).reduce((sum, expense) => sum + expense.amount, 0) }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount)

  const columns: Column<Expense>[] = [
    {
      key: 'description',
      header: 'Description',
      mobile: 'title',
      render: (expense) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">{expense.description}</p>
          <p className="text-xs text-text-muted">{expense.id}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (expense) => <Badge tone="primary" dot={false}>{expense.category}</Badge> },
    { key: 'date', header: 'Date · Paid by', render: (expense) => (
      <div className="whitespace-nowrap">
        <p>{formatDate(expense.date)}</p>
        <p className="text-xs text-text-muted">{expense.method}</p>
      </div>
    ) },
    { key: 'amount', header: 'Amount', align: 'right', render: (expense) => <span className="whitespace-nowrap font-bold">{formatCurrency(expense.amount)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      mobile: 'aside',
      render: (expense) => (
        <span className="inline-flex items-center gap-1.5">
          <button type="button" onClick={() => openEdit(expense)} aria-label={`Edit expense ${expense.id}`} title={`Edit ${expense.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] font-semibold text-text-muted transition hover:border-primary hover:text-primary">
            <Pencil className="h-3.5 w-3.5" />Edit
          </button>
          <button type="button" onClick={() => setConfirming(expense)} aria-label={`Delete expense ${expense.id}`} title={`Delete ${expense.id}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition hover:border-error hover:text-error">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </span>
      ),
    },
  ]

  const openEdit = (expense: Expense) => {
    setForm({ date: expense.date, category: expense.category, description: expense.description, amount: String(expense.amount), method: expense.method })
    setError('')
    setEditingId(expense.id)
    setAdding(true)
  }

  const closeForm = () => {
    setAdding(false)
    setEditingId(null)
    setForm(blank())
    setError('')
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const amount = Number(form.amount)
    if (!form.description.trim() || !(amount > 0)) {
      setError('Add a description and an amount greater than zero.')
      return
    }
    const fields = { date: form.date, category: form.category, description: form.description.trim(), amount, method: form.method }
    if (editingId) {
      updateExpense({ id: editingId, ...fields })
      notify('Expense updated')
    } else {
      const next = Math.max(0, ...expenses.map((expense) => Number(expense.id.replace('EXP-', '')))) + 1
      addExpense({ id: `EXP-${String(next).padStart(4, '0')}`, ...fields })
      notify('Expense added')
    }
    // Show the month the expense belongs to, so it is easy to find again.
    setYear(Number(fields.date.slice(0, 4))); setMonth(Number(fields.date.slice(5, 7)) - 1)
    closeForm()
  }

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle="Record and review what the shop spends."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingId(null); setForm(blank()); setAdding(true) }}>
            Add Expense
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total Expenses" value={formatCurrency(total)} icon={<Wallet className="h-5 w-5" />} tone="error" />
        <StatCard label="Entries" value={expenses.length} icon={<CalendarDays className="h-5 w-5" />} tone="info" />
        <StatCard label="Largest Category" value={byCategory[0]?.name ?? '—'} icon={<Wallet className="h-5 w-5" />} tone="warning" />
      </div>

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-[15px] font-semibold">Monthly Expenses</h2>
            <p className="text-[12.5px] text-text-muted">Pick a year and a month to see and edit its expenses.</p>
          </div>
          <div className="flex items-center gap-2">
            <Select aria-label="Year" className="w-28" options={years.map((y) => ({ value: String(y), label: String(y) }))} value={String(year)} onChange={(e) => { setYear(Number(e.target.value)); setMonth('all') }} />
            <button type="button" aria-pressed={month === 'all'} onClick={() => setMonth('all')}
              className={cn('h-10 rounded-lg border px-3 text-[13px] font-semibold transition', month === 'all' ? 'border-primary bg-primary text-primary-fg' : 'border-border hover:border-primary hover:text-primary')}>
              Whole year · {formatCurrency(yearTotal)}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3 sm:grid-cols-4 sm:p-4 lg:grid-cols-6 xl:grid-cols-12" role="group" aria-label={`Months of ${year}`}>
          {MONTHS.map((m, i) => {
            const t = monthTotals[i]
            const on = month === i
            return (
              <button key={m} type="button" aria-pressed={on} aria-label={`${m} ${year}: ${t.count} expenses, ${formatCurrency(t.amount)}`} onClick={() => setMonth(i)}
                className={cn('min-w-0 rounded-xl border px-2 py-2.5 text-left transition', on ? 'border-primary bg-primary text-primary-fg' : t.count ? 'border-border bg-surface hover:border-primary' : 'border-dashed border-border bg-surface-muted/50 text-text-subtle hover:border-primary/50')}>
                <span className="block text-[12.5px] font-semibold">{m.slice(0, 3)}</span>
                <span className={cn('block whitespace-nowrap text-[12px] font-bold tabular-nums tracking-[-0.01em]', !on && !t.count && 'font-medium')}>{t.count ? formatCurrency(t.amount) : '—'}</span>
                <span className={cn('block text-[11px]', on ? 'opacity-85' : 'text-text-muted')}>{t.count} {t.count === 1 ? 'entry' : 'entries'}</span>
              </button>
            )
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[1.7fr_1fr]">
        <Card className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
            <h2 className="text-[15px] font-semibold">Expenses · {periodLabel}</h2>
            <p className="text-[13px] text-text-muted"><b className="text-text tabular-nums">{formatCurrency(periodTotal)}</b> · {rows.length} {rows.length === 1 ? 'entry' : 'entries'}</p>
          </div>
          <Toolbar>
            <SearchInput className="flex-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search expenses…" aria-label="Search expenses" />
            <Select aria-label="Filter by category" className="sm:w-48" options={['All Categories', ...expenseCategories]} value={category} onChange={(event) => setCategory(event.target.value)} />
          </Toolbar>
          <DataTable columns={columns} rows={rows} rowKey={(expense) => expense.id} empty={`No expenses in ${periodLabel}${query || category !== 'All Categories' ? ' match your filters' : ''}.`} />
        </Card>

        <Card className="self-start">
          <CardHeader title="By Category" subtitle="Share of total spend" />
          <ul className="space-y-4 p-4 sm:p-5">
            {byCategory.map((item) => (
              <li key={item.name}>
                <div className="mb-1.5 flex justify-between gap-2 text-sm">
                  <span className="font-medium">{item.name}</span>
                  <span className="font-bold">{formatCurrency(item.amount)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(item.amount / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal
        open={adding}
        onClose={closeForm}
        title={editingId ? `Edit ${editingId}` : 'Add Expense'}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={closeForm}>
              Cancel
            </Button>
            <Button type="submit" form="expense-form">
              {editingId ? 'Save changes' : 'Save Expense'}
            </Button>
          </>
        }
      >
        <form id="expense-form" onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          {error && (
            <p role="alert" className="rounded-control bg-error-soft px-3 py-2 text-sm font-medium text-error sm:col-span-2">
              {error}
            </p>
          )}
          <FormField label="Description" required className="sm:col-span-2">
            <input className="field" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Electricity bill — November" autoFocus />
          </FormField>
          <FormField label="Amount (₹)" required>
            <input className="field" type="number" min={0} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0" />
          </FormField>
          <FormField label="Date">
            <input className="field" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          </FormField>
          <FormField label="Category">
            <Select options={expenseCategories} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          </FormField>
          <FormField label="Paid By">
            <Select options={methods} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value as Expense['method'] })} />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title="Delete this expense?"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                if (!confirming) return
                deleteExpense(confirming.id)
                notify(`${confirming.id} deleted`)
                setConfirming(null)
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        {confirming && (
          <p className="text-sm text-text-muted">
            <span className="font-semibold text-text">{confirming.description}</span> ({confirming.id}, {formatCurrency(confirming.amount)}, {formatDate(confirming.date)}) will be removed. This cannot be undone.
          </p>
        )}
      </Modal>
    </>
  )
}
