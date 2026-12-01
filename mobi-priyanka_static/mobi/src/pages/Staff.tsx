import { Check, Crown, Minus, Plus, ReceiptText, UserCog, Users } from 'lucide-react'
import { useState } from 'react'
import { Badge, type Tone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { FormField, Select, Toggle } from '../components/ui/Field'
import { Avatar, PageHeader, StatCard } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { useBusiness } from '../context/BusinessContext'
import { permissions, roles, type StaffMember, type StaffRole } from '../data/business'
import { cn, formatCurrency, formatDate, localToday } from '../lib/utils'

const roleTone: Record<StaffRole, Tone> = { Owner: 'primary', Manager: 'info', Cashier: 'success', 'Sales Executive': 'warning', Technician: 'neutral' }
const blank = { name: '', phone: '', email: '', role: 'Cashier' as StaffRole }

export default function Staff() {
  const { staff, saveStaff } = useBusiness()
  const notify = useToast()
  const [tab, setTab] = useState<'Team' | 'Roles'>('Team')
  const [editing, setEditing] = useState<(typeof blank & { id?: string; active?: boolean }) | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const active = staff.filter((s) => s.active)
  const top = [...active].sort((a, b) => b.monthSales - a.monthSales)[0]
  const maxSales = Math.max(...staff.map((s) => s.monthSales), 1)

  const submit = () => {
    if (!editing) return
    const next: Record<string, string> = {}
    if (editing.name.trim().length < 2) next.name = 'Enter the full name'
    if (!/^(\+91[\s-]?)?[6-9]\d{4}\s?\d{5}$/.test(editing.phone.trim())) next.phone = 'Enter a 10-digit Indian mobile number'
    if (editing.email && !/^\S+@\S+\.\S+$/.test(editing.email)) next.email = 'This email looks incomplete'
    setErrors(next)
    if (Object.keys(next).length) return
    const existing = staff.find((s) => s.id === editing.id)
    const member: StaffMember = existing
      ? { ...existing, name: editing.name.trim(), phone: editing.phone.trim(), email: editing.email.trim(), role: editing.role, active: editing.active ?? true }
      : { id: `u${Date.now()}`, name: editing.name.trim(), phone: editing.phone.trim(), email: editing.email.trim(), role: editing.role, active: true, joined: localToday(), monthSales: 0, bills: 0, lastActive: new Date().toISOString() }
    saveStaff(member)
    notify(existing ? `${member.name} updated` : `${member.name} added. They can sign in with their mobile number.`)
    setEditing(null)
  }

  return (
    <>
      <PageHeader
        title="Staff & Roles"
        subtitle="Who works at the counter, what each role can do and how each person is selling."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing({ ...blank }); setErrors({}) }}>Add staff</Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 lg:grid-cols-3 sm:gap-4">
        <StatCard label="Active staff" value={`${active.length} of ${staff.length}`} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Bills this month" value={staff.reduce((n, s) => n + s.bills, 0)} icon={<ReceiptText className="h-5 w-5" />} tone="info" />
        <StatCard label="Top seller" value={top?.name.split(' ')[0] ?? '—'} icon={<Crown className="h-5 w-5" />} tone="warning" hint="" />
      </div>
      <Tabs className="mb-3" value={tab} onChange={setTab} items={[{ value: 'Team', label: 'Team' }, { value: 'Roles', label: 'Roles & permissions' }]} />

      {tab === 'Team' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {staff.map((s) => (
            <Card key={s.id} className={cn('flex flex-col gap-4 p-5', !s.active && 'opacity-70')}>
              <div className="flex items-start gap-3">
                <Avatar name={s.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone={roleTone[s.role]} dot={false}>{s.role}</Badge>{!s.active && <Badge tone="error">Inactive</Badge>}</div>
                  <p className="mt-1.5 text-xs text-text-muted"><span className="select-all">{s.phone}</span></p>
                </div>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-sm"><span className="text-text-muted">Sales this month</span><span className="font-semibold tabular-nums">{formatCurrency(s.monthSales)}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(s.monthSales / maxSales) * 100}%` }} /></div>
                <p className="mt-2 text-xs text-text-subtle">{s.bills} bills · joined {formatDate(s.joined)} · last active {formatDate(s.lastActive, true)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
                <Toggle checked={s.active} label="Can sign in" onChange={(on) => { if (s.role === 'Owner') return notify('The owner account cannot be turned off', 'error'); saveStaff({ ...s, active: on }); notify(`${s.name} ${on ? 'can sign in again' : 'can no longer sign in'}`) }} />
                <Button variant="ghost" size="sm" icon={<UserCog className="h-4 w-4" />} onClick={() => { setEditing({ id: s.id, name: s.name, phone: s.phone, email: s.email, role: s.role, active: s.active }); setErrors({}) }}>Edit</Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader title="What each role can do" subtitle="Applied when staff sign in on the counter app." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-border text-left text-xs text-text-muted"><th className="px-5 py-3 font-semibold">Permission</th>{roles.map((r) => <th key={r} className="px-3 py-3 text-center font-semibold">{r}</th>)}</tr></thead>
              <tbody>
                {permissions.map((p) => (
                  <tr key={p.key} className="border-b border-border last:border-0">
                    <td className="px-5 py-3 font-medium">{p.label}</td>
                    {roles.map((r) => <td key={r} className="px-3 py-3 text-center">{p.roles.includes(r) ? <Check className="mx-auto h-4 w-4 text-success" aria-label="Allowed" /> : <Minus className="mx-auto h-4 w-4 text-text-subtle" aria-label="Not allowed" />}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit staff' : 'Add staff'}
        size="md"
        footer={<div className="flex w-full justify-end gap-2"><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={submit}>Save</Button></div>}
      >
        {editing && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {([['name', 'Full name', true], ['phone', 'Mobile (used to sign in)', true], ['email', 'Email', false]] as const).map(([key, label, required]) => (
              <FormField key={key} label={label} required={required} className={key === 'email' ? 'sm:col-span-2' : ''}>
                <input className={cn('field', errors[key] && 'border-error')} value={editing[key]} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })} />
                {errors[key] && <p className="mt-1 text-xs text-error">{errors[key]}</p>}
              </FormField>
            ))}
            <FormField label="Role" className="sm:col-span-2">
              <Select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as StaffRole })} options={roles.filter((r) => r !== 'Owner' || editing.role === 'Owner')} />
              <p className="mt-1.5 text-xs text-text-muted">Can: {permissions.filter((p) => p.roles.includes(editing.role)).map((p) => p.label.toLowerCase()).join(', ')}.</p>
            </FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
