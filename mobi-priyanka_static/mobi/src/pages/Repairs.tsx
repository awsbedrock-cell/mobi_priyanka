import { WhatsAppButton } from '../components/share/WhatsAppButton'
import { CheckCircle2, ChevronRight, Clock, Copy, Plus, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useBrand } from '../branding/BrandProvider'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput } from '../components/ui/Field'
import { PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { repairStages, useShopOps, type RepairJob, type RepairStatus } from '../context/ShopOpsContext'
import { cn, formatCurrency, formatDate, localToday } from '../lib/utils'

const tones: Record<RepairStatus, 'neutral' | 'info' | 'warning' | 'success' | 'primary'> = { Received: 'neutral', Diagnosing: 'info', 'Waiting for parts': 'warning', Ready: 'success', Delivered: 'primary' }
const today = () => localToday()
const plusDays = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)
const blank = { customer: '', phone: '', device: '', imei: '', issue: '', technician: '', estimate: '', advance: '', promised: plusDays(2) }

type View = 'Open' | RepairStatus | 'All'

export default function Repairs() {
  const { repairs, addRepair, updateRepair } = useShopOps()
  const { brand, store } = useBrand()
  const notify = useToast()
  const [view, setView] = useState<View>('Open')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(blank)
  const [open, setOpen] = useState<RepairJob | null>(null)
  const [delivering, setDelivering] = useState<RepairJob | null>(null)
  const [finalAmount, setFinalAmount] = useState('')

  const isOverdue = (job: RepairJob) => job.status !== 'Delivered' && job.status !== 'Ready' && job.promised < today()
  const openJobs = repairs.filter((job) => job.status !== 'Delivered')

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return repairs.filter(
      (job) =>
        (view === 'All' || (view === 'Open' ? job.status !== 'Delivered' : job.status === view)) &&
        (!term || [job.id, job.customer, job.phone, job.device, job.issue].some((f) => f.toLowerCase().includes(term))),
    )
  }, [repairs, view, query])

  const set = (key: keyof typeof blank) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  const create = () => {
    if (!form.customer.trim() || !form.phone.trim()) return notify('Enter the customer name and phone', 'error')
    if (!form.device.trim() || !form.issue.trim()) return notify('Enter the device and the problem', 'error')
    const job = addRepair({ customer: form.customer.trim(), phone: form.phone.trim(), device: form.device.trim(), imei: form.imei.trim(), issue: form.issue.trim(), technician: form.technician.trim() || 'Unassigned', estimate: Math.round(Number(form.estimate)) || 0, advance: Math.round(Number(form.advance)) || 0, promised: form.promised || plusDays(2) })
    notify(`Job card ${job.id} created`)
    setCreating(false)
    setForm(blank)
  }

  const next = (job: RepairJob) => {
    const index = repairStages.indexOf(job.status)
    const stage = repairStages[index + 1]
    if (!stage) return
    if (stage === 'Delivered') {
      setFinalAmount(String(job.estimate))
      setDelivering(job)
      return
    }
    updateRepair(job.id, { status: stage })
    setOpen((current) => (current?.id === job.id ? { ...job, status: stage } : current))
    notify(`${job.id} moved to ${stage}`)
  }

  const deliver = () => {
    if (!delivering) return
    const amount = Math.round(Number(finalAmount)) || 0
    updateRepair(delivering.id, { status: 'Delivered', finalAmount: amount, delivered: today() })
    const balance = amount - delivering.advance
    notify(balance > 0 ? `Collect ${formatCurrency(balance)} from ${delivering.customer}` : `${delivering.id} delivered`)
    setDelivering(null)
    setOpen(null)
  }

  const message = (job: RepairJob) =>
    job.status === 'Ready'
      ? `Namaste ${job.customer} ji, aapka ${job.device} repair ho gaya hai (Job ${job.id}). ${brand.name}, ${store.name} se le jaayein. Baaki amount: ${formatCurrency(Math.max(0, job.estimate - job.advance))}.`
      : `Namaste ${job.customer} ji, aapka ${job.device} (Job ${job.id}) abhi "${job.status}" hai. Delivery ${formatDate(job.promised)} tak. - ${brand.name}, ${store.name}`

  const copyMessage = async (job: RepairJob) => {
    try {
      await navigator.clipboard.writeText(message(job))
      notify('Message copied. Paste it into WhatsApp.')
    } catch {
      notify('Copying is blocked here. Select the message text instead.', 'error')
    }
  }

  const nextLabel = (job: RepairJob) => {
    const stage = repairStages[repairStages.indexOf(job.status) + 1]
    return stage === 'Delivered' ? 'Deliver' : stage ? `Move to ${stage}` : ''
  }

  const columns: Column<RepairJob>[] = [
    { key: 'id', header: 'Job card', mobile: 'title', render: (job) => (
      <span className="min-w-0">
        <span className="block font-semibold text-primary">{job.id}</span>
        <span className="block text-xs text-text-muted">{job.device}</span>
      </span>
    ) },
    { key: 'customer', header: 'Customer', render: (job) => (
      <span className="min-w-0">
        <span className="block">{job.customer}</span>
        <span className="block text-xs text-text-muted">{job.phone}</span>
      </span>
    ) },
    { key: 'issue', header: 'Problem', render: (job) => <span className="text-text-muted">{job.issue}</span> },
    { key: 'tech', header: 'Technician', mobile: 'hidden', render: (job) => job.technician },
    { key: 'promised', header: 'Promised', render: (job) => <span className={cn(isOverdue(job) && 'font-semibold text-error')}>{formatDate(job.promised)}{isOverdue(job) ? ' · late' : ''}</span> },
    { key: 'amount', header: 'Estimate / advance', align: 'right', render: (job) => <span className="tabular-nums">{formatCurrency(job.finalAmount ?? job.estimate)} <span className="text-xs text-text-muted">/ {formatCurrency(job.advance)}</span></span> },
    { key: 'status', header: 'Status', mobile: 'aside', render: (job) => <Badge tone={tones[job.status]}>{job.status}</Badge> },
    { key: 'next', header: '', align: 'right', mobile: 'field', render: (job) => job.status !== 'Delivered' && (
      <span onClick={(event) => event.stopPropagation()}>
        <Button size="sm" variant={job.status === 'Ready' ? 'primary' : 'outline'} iconRight={<ChevronRight className="h-3.5 w-3.5" />} onClick={() => next(job)}>
          {nextLabel(job)}
        </Button>
      </span>
    ) },
  ]

  const tabItems: View[] = ['Open', ...repairStages, 'All']

  return (
    <>
      <PageHeader title="Repairs" subtitle="Job cards from drop-off to delivery, with estimates, advances and customer updates." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>New Job Card</Button>} />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Open jobs" value={openJobs.length} icon={<Wrench className="h-5 w-5" />} />
        <StatCard label="Ready for pickup" value={repairs.filter((j) => j.status === 'Ready').length} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
        <StatCard label="Past promised date" value={repairs.filter(isOverdue).length} icon={<Clock className="h-5 w-5" />} tone="error" />
        <StatCard label="Advance collected (open)" value={formatCurrency(openJobs.reduce((s, j) => s + j.advance, 0))} icon={<CheckCircle2 className="h-5 w-5" />} tone="info" />
      </div>

      <Card>
        <Toolbar className="sm:justify-between">
          <Tabs items={tabItems.map((v) => ({ value: v, label: `${v} (${repairs.filter((j) => (v === 'All' ? true : v === 'Open' ? j.status !== 'Delivered' : j.status === v)).length})` }))} value={view} onChange={setView} />
          <SearchInput className="sm:w-64" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Job, customer, phone, device…" aria-label="Search repairs" />
        </Toolbar>
        <DataTable columns={columns} rows={rows} rowKey={(job) => job.id} onRowClick={setOpen} empty="No job cards here." />
      </Card>

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open ? `Job card ${open.id}` : ''} size="md"
        footer={open ? (
          <>
            <Button variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyMessage(open)}>Copy update</Button>
            <WhatsAppButton phone={open.phone} text={message(open)} />
            {open.status !== 'Delivered' && <Button onClick={() => next(open)}>{nextLabel(open)}</Button>}
          </>
        ) : undefined}
      >
        {open && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-1.5">
              {repairStages.map((stage, i) => (
                <span key={stage} className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', i <= repairStages.indexOf(open.status) ? 'bg-primary text-primary-fg' : 'bg-surface-muted text-text-muted')}>{stage}</span>
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
              <dt className="text-text-muted">Customer</dt><dd className="font-semibold">{open.customer} · {open.phone}</dd>
              <dt className="text-text-muted">Device</dt><dd className="font-semibold">{open.device}{open.imei ? ` · IMEI ${open.imei}` : ''}</dd>
              <dt className="text-text-muted">Problem</dt><dd>{open.issue}</dd>
              <dt className="text-text-muted">Technician</dt><dd>{open.technician}</dd>
              <dt className="text-text-muted">Received</dt><dd>{formatDate(open.received)}</dd>
              <dt className="text-text-muted">Promised</dt><dd className={cn(isOverdue(open) && 'font-semibold text-error')}>{formatDate(open.promised)}</dd>
              <dt className="text-text-muted">Estimate</dt><dd className="font-semibold">{formatCurrency(open.finalAmount ?? open.estimate)}</dd>
              <dt className="text-text-muted">Advance paid</dt><dd>{formatCurrency(open.advance)}</dd>
              <dt className="text-text-muted">Balance</dt><dd className="font-bold text-primary">{formatCurrency(Math.max(0, (open.finalAmount ?? open.estimate) - open.advance))}</dd>
            </dl>
            <p className="rounded-control border border-border p-3 text-text-muted">{message(open)}</p>
          </div>
        )}
      </Modal>

      <Modal open={delivering !== null} onClose={() => setDelivering(null)} title="Deliver repair" size="md"
        footer={<><Button variant="outline" onClick={() => setDelivering(null)}>Cancel</Button><Button onClick={deliver}>Mark delivered</Button></>}
      >
        {delivering && (
          <div className="space-y-3 text-sm">
            <p className="text-text-muted">{delivering.device} for {delivering.customer}. Advance paid {formatCurrency(delivering.advance)}.</p>
            <FormField label="Final bill (₹)"><input id="final-amount" type="number" min={0} className="field" value={finalAmount} onChange={(e) => setFinalAmount(e.target.value)} /></FormField>
            <p className="flex justify-between rounded-control bg-surface-muted p-3 font-semibold"><span>Collect now</span><span className="text-primary">{formatCurrency(Math.max(0, (Math.round(Number(finalAmount)) || 0) - delivering.advance))}</span></p>
          </div>
        )}
      </Modal>

      <Modal open={creating} onClose={() => { setCreating(false); setForm(blank) }} title="New Job Card" size="md"
        footer={<><Button variant="outline" onClick={() => { setCreating(false); setForm(blank) }}>Cancel</Button><Button onClick={create}>Create job card</Button></>}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Customer name" required><input id="job-customer" className="field" value={form.customer} onChange={(e) => set('customer')(e.target.value)} /></FormField>
          <FormField label="Phone" required><input id="job-phone" className="field" inputMode="tel" placeholder="+91" value={form.phone} onChange={(e) => set('phone')(e.target.value)} /></FormField>
          <FormField label="Device" required><input id="job-device" className="field" placeholder="e.g. iPhone 14" value={form.device} onChange={(e) => set('device')(e.target.value)} /></FormField>
          <FormField label="IMEI"><input id="job-imei" className="field font-mono" inputMode="numeric" maxLength={15} placeholder="Optional" value={form.imei} onChange={(e) => set('imei')(e.target.value.replace(/\D/g, ''))} /></FormField>
          <FormField label="Problem" required className="sm:col-span-2"><input id="job-issue" className="field" placeholder="e.g. Cracked screen, touch working" value={form.issue} onChange={(e) => set('issue')(e.target.value)} /></FormField>
          <FormField label="Technician"><input id="job-tech" className="field" value={form.technician} onChange={(e) => set('technician')(e.target.value)} /></FormField>
          <FormField label="Promised by"><input id="job-promised" type="date" className="field" value={form.promised} onChange={(e) => set('promised')(e.target.value)} /></FormField>
          <FormField label="Estimate (₹)"><input id="job-estimate" type="number" min={0} className="field" value={form.estimate} onChange={(e) => set('estimate')(e.target.value)} /></FormField>
          <FormField label="Advance paid (₹)"><input id="job-advance" type="number" min={0} className="field" value={form.advance} onChange={(e) => set('advance')(e.target.value)} /></FormField>
        </div>
      </Modal>
    </>
  )
}
