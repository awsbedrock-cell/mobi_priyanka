import { ArrowLeftRight, IndianRupee, Plus, Smartphone, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { FormField, SearchInput } from '../components/ui/Field'
import { PageHeader, StatCard, Toolbar } from '../components/ui/Misc'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { useToast } from '../components/ui/Toast'
import { useShopOps, type PhoneGrade, type UsedPhone } from '../context/ShopOpsContext'
import { isValidImei } from '../lib/gst'
import { cn, formatCurrency, formatDate } from '../lib/utils'

export const grades: PhoneGrade[] = ['Like new', 'Good', 'Fair']
export const gradeTone = { 'Like new': 'success', Good: 'info', Fair: 'warning' } as const

const blank = { model: '', storage: '', imei: '', grade: 'Good' as PhoneGrade, seller: '', sellerId: '', buyPrice: '', sellPrice: '' }

export default function UsedPhones() {
  const { usedPhones, addUsedPhone, sellUsedPhone } = useShopOps()
  const notify = useToast()
  const [view, setView] = useState<'In stock' | 'Sold'>('In stock')
  const [query, setQuery] = useState('')
  const [buying, setBuying] = useState(false)
  const [form, setForm] = useState(blank)
  const [selling, setSelling] = useState<UsedPhone | null>(null)
  const [price, setPrice] = useState('')
  const [buyer, setBuyer] = useState('')

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return usedPhones.filter((p) => p.status === view && (!term || [p.model, p.imei, p.seller].some((f) => f.toLowerCase().includes(term))))
  }, [usedPhones, view, query])

  const inStock = usedPhones.filter((p) => p.status === 'In stock')
  const month = new Date().toISOString().slice(0, 7)
  const soldThisMonth = usedPhones.filter((p) => p.status === 'Sold' && p.soldOn?.startsWith(month))
  const profit = soldThisMonth.reduce((sum, p) => sum + (p.soldPrice ?? 0) - p.buyPrice, 0)

  const set = (key: keyof typeof blank) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  const buy = () => {
    if (!form.model.trim()) return notify('Enter the phone model', 'error')
    if (!isValidImei(form.imei)) return notify('Enter the 15-digit IMEI (dial *#06# on the phone)', 'error')
    if (usedPhones.some((p) => p.imei === form.imei && p.status === 'In stock')) return notify('This IMEI is already in your used stock', 'error')
    if (!form.seller.trim() || !form.sellerId.trim()) return notify("Record the seller's name and ID proof before buying", 'error')
    const buyPrice = Math.round(Number(form.buyPrice))
    if (!buyPrice) return notify('Enter the price you are paying', 'error')
    const record = addUsedPhone({ model: form.model.trim(), storage: form.storage.trim(), imei: form.imei, grade: form.grade, source: 'Purchase', seller: form.seller.trim(), sellerId: form.sellerId.trim(), buyPrice, sellPrice: Math.round(Number(form.sellPrice)) || Math.round(buyPrice * 1.18) })
    notify(`${record.model} added to used stock`)
    setBuying(false)
    setForm(blank)
  }

  const sell = () => {
    const value = Math.round(Number(price))
    if (!selling || !value) return notify('Enter the selling price', 'error')
    sellUsedPhone(selling.id, value, buyer.trim() || 'Walk-in')
    notify(`${selling.model} sold for ${formatCurrency(value)}`)
    setSelling(null)
  }

  const columns: Column<UsedPhone>[] = [
    { key: 'model', header: 'Phone', mobile: 'title', render: (p) => (
      <span className="min-w-0">
        <span className="block font-semibold">{p.model} {p.storage && <span className="font-normal text-text-muted">· {p.storage}</span>}</span>
        <span className="block font-mono text-xs text-text-muted">IMEI {p.imei}</span>
      </span>
    ) },
    { key: 'grade', header: 'Condition', mobile: 'aside', render: (p) => <Badge tone={gradeTone[p.grade]}>{p.grade}</Badge> },
    { key: 'source', header: 'From', render: (p) => (
      <span className="min-w-0">
        <span className="block">{p.seller}</span>
        <span className="block text-xs text-text-muted">{p.source} · {formatDate(p.boughtOn)} · {p.sellerId}</span>
      </span>
    ) },
    { key: 'buy', header: 'Bought at', align: 'right', render: (p) => formatCurrency(p.buyPrice) },
    view === 'In stock'
      ? { key: 'sell', header: 'Selling price', align: 'right', render: (p) => <span className="font-bold">{formatCurrency(p.sellPrice)}</span> }
      : { key: 'sold', header: 'Sold at', align: 'right', render: (p) => <span className="font-bold">{formatCurrency(p.soldPrice ?? 0)}</span> },
    { key: 'margin', header: 'Margin', align: 'right', render: (p) => {
      const m = (view === 'Sold' ? p.soldPrice ?? 0 : p.sellPrice) - p.buyPrice
      return <span className={cn('font-semibold', m >= 0 ? 'text-success' : 'text-error')}>{m >= 0 ? '+' : '−'}{formatCurrency(Math.abs(m))}</span>
    } },
    ...(view === 'In stock'
      ? [{ key: 'action', header: '', align: 'right' as const, mobile: 'field' as const, render: (p: UsedPhone) => (
          <Button size="sm" variant="outline" onClick={() => { setPrice(String(p.sellPrice)); setBuyer(''); setSelling(p) }}>Sell</Button>
        ) }]
      : []),
  ]

  return (
    <>
      <PageHeader
        title="Exchange & Used Phones"
        subtitle="Phones taken in exchange at billing or bought from customers, with IMEI and seller ID on record."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setBuying(true)}>Buy Used Phone</Button>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Used phones in stock" value={inStock.length} icon={<Smartphone className="h-5 w-5" />} />
        <StatCard label="Money in used stock" value={formatCurrency(inStock.reduce((s, p) => s + p.buyPrice, 0))} icon={<IndianRupee className="h-5 w-5" />} tone="info" />
        <StatCard label="Taken in exchange" value={usedPhones.filter((p) => p.source === 'Exchange').length} icon={<ArrowLeftRight className="h-5 w-5" />} tone="warning" />
        <StatCard label="Profit this month" value={formatCurrency(profit)} icon={<TrendingUp className="h-5 w-5" />} tone="success" />
      </div>

      <Card>
        <Toolbar className="sm:justify-between">
          <Tabs items={(['In stock', 'Sold'] as const).map((v) => ({ value: v, label: `${v} (${usedPhones.filter((p) => p.status === v).length})` }))} value={view} onChange={setView} />
          <SearchInput className="sm:w-64" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Model, IMEI or seller…" aria-label="Search used phones" />
        </Toolbar>
        <DataTable columns={columns} rows={rows} rowKey={(p) => p.id} empty={view === 'In stock' ? 'No used phones in stock. Add an exchange at billing or buy one here.' : 'No used phones sold yet.'} />
      </Card>

      <Modal open={buying} onClose={() => { setBuying(false); setForm(blank) }} title="Buy Used Phone" size="md"
        footer={<><Button variant="outline" onClick={() => { setBuying(false); setForm(blank) }}>Cancel</Button><Button onClick={buy}>Add to stock</Button></>}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Model" required><input id="buy-model" className="field" placeholder="e.g. iPhone 13" value={form.model} onChange={(e) => set('model')(e.target.value)} /></FormField>
          <FormField label="Storage"><input id="buy-storage" className="field" placeholder="e.g. 128GB" value={form.storage} onChange={(e) => set('storage')(e.target.value)} /></FormField>
          <FormField label="IMEI" required className="sm:col-span-2"><input id="buy-imei" className="field font-mono" inputMode="numeric" maxLength={15} placeholder="15 digits, dial *#06#" value={form.imei} onChange={(e) => set('imei')(e.target.value.replace(/\D/g, ''))} /></FormField>
          <FormField label="Condition" className="sm:col-span-2"><Tabs items={grades.map((g) => ({ value: g, label: g }))} value={form.grade} onChange={(g) => set('grade')(g)} className="[&>button]:flex-1 [&>button]:justify-center" /></FormField>
          <FormField label="Seller name" required><input id="buy-seller" className="field" value={form.seller} onChange={(e) => set('seller')(e.target.value)} /></FormField>
          <FormField label="Seller ID proof" required><input id="buy-seller-id" className="field" placeholder="e.g. Aadhaar ••3412" value={form.sellerId} onChange={(e) => set('sellerId')(e.target.value)} /></FormField>
          <FormField label="Buying price (₹)" required><input id="buy-price" type="number" min={1} className="field" value={form.buyPrice} onChange={(e) => set('buyPrice')(e.target.value)} /></FormField>
          <FormField label="Selling price (₹)"><input id="buy-sell-price" type="number" min={1} className="field" placeholder="Default: buying price + 18%" value={form.sellPrice} onChange={(e) => set('sellPrice')(e.target.value)} /></FormField>
        </div>
      </Modal>

      <Modal open={selling !== null} onClose={() => setSelling(null)} title={selling ? `Sell ${selling.model}` : ''} size="md"
        footer={<><Button variant="outline" onClick={() => setSelling(null)}>Cancel</Button><Button onClick={sell}>Mark sold</Button></>}
      >
        {selling && (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">Bought at {formatCurrency(selling.buyPrice)} · IMEI {selling.imei}</p>
            <FormField label="Selling price (₹)" required><input id="sell-price" type="number" min={1} className="field" value={price} onChange={(e) => setPrice(e.target.value)} /></FormField>
            <FormField label="Buyer"><input id="sell-buyer" className="field" placeholder="Walk-in" value={buyer} onChange={(e) => setBuyer(e.target.value)} /></FormField>
          </div>
        )}
      </Modal>
    </>
  )
}
