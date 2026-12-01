import { demoNote } from '../demo/config'
import { useBusiness } from '../context/BusinessContext'
import { WhatsAppButton } from '../components/share/WhatsAppButton'
import { ArrowLeftRight, Banknote, Download, Settings2, Barcode, CalendarRange, CheckCircle2, ChevronDown, Copy, CreditCard, Minus, NotebookPen, Percent, Plus, QrCode, ScanLine, Search, ShoppingCart, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ProductThumb } from '../components/products/ProductThumb'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Tabs } from '../components/ui/Tabs'
import { Checkbox, FormField } from '../components/ui/Field'
import { useShopOps, type PhoneGrade } from '../context/ShopOpsContext'
import { grades } from './UsedPhones'
import { TaxInvoice, invoiceText, type TaxInvoiceData } from '../components/pos/TaxInvoice'
import { useBrand } from '../branding/BrandProvider'
import { GST_RATE, hsnCodes, imeiCategories, isValidImei, sampleImei } from '../lib/gst'
import { useToast } from '../components/ui/Toast'
import { useStore } from '../context/StoreContext'
import { categories } from '../data/mock'
import { cn, downloadFile, formatCurrency } from '../lib/utils'
import { itemTypeOf, useItemTypes } from '../lib/itemTypes'
import { useBillSettings } from '../lib/billSettings'
import { buildBillPdf } from '../lib/billPdf'
import { Link } from 'react-router-dom'

const payments = ['Cash', 'UPI', 'Card', 'EMI', 'Udhaar'] as const
const emiPartners = ['Bajaj Finserv', 'HDFC Bank', 'ICICI Bank', 'Home Credit', 'TVS Credit', 'Other']
const tenures = [3, 6, 9, 12, 18, 24]

/** Monthly instalment for a loan at a yearly interest rate; 0% is a no-cost EMI. */
export function monthlyEmi(loan: number, yearlyRate: number, months: number) {
  if (loan <= 0 || months <= 0) return 0
  const r = yearlyRate / 1200
  if (r === 0) return Math.round(loan / months)
  return Math.round((loan * r * (1 + r) ** months) / ((1 + r) ** months - 1))
}

interface Exchange {
  model: string
  storage: string
  imei: string
  grade: PhoneGrade
  idProof: string
  value: number
}
const blankExchange = { model: '', storage: '', imei: '', grade: 'Good' as PhoneGrade, idProof: '', value: '' }

export default function POS() {
  const { products, customers, cart, addToCart, setCartQty, clearCart, completeSale, salesToday, nextInvoiceNo } = useStore()
  const { recordSale } = useBusiness()
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [brandFilter, setBrandFilter] = useState('All')
  const [customerId, setCustomerId] = useState('')
  const [discount, setDiscount] = useState(0)
  const [payment, setPayment] = useState<(typeof payments)[number]>('UPI')
  const [receipt, setReceipt] = useState<TaxInvoiceData | null>(null)
  const [imeis, setImeis] = useState<Record<string, string[]>>({})
  const [interstate, setInterstate] = useState(false)
  const [customerGstin, setCustomerGstin] = useState('')
  const { brand, store } = useBrand()
  const bill = useBillSettings(store.id)
  const [cartOpen, setCartOpen] = useState(false)
  const { addUsedPhone, addLedger, dueFor } = useShopOps()
  const [exchange, setExchange] = useState<Exchange | null>(null)
  const [exchangeOpen, setExchangeOpen] = useState(false)
  const [exForm, setExForm] = useState(blankExchange)
  const [emi, setEmi] = useState({ partner: emiPartners[0], down: '', tenure: 6, rate: '0', loanId: '' })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)
      if (event.key === '/' && !typing) {
        event.preventDefault()
        document.getElementById('pos-search')?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const itemTypes = useItemTypes()
  const typeOf = (product: (typeof products)[number]) => itemTypeOf(product, itemTypes) ?? 'other'
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((product) => (category === 'All' || itemTypeOf(product, itemTypes) === category) && (!term || [product.name, product.brand, product.sku, product.barcode].some((field) => field.toLowerCase().includes(term))))
  }, [products, query, category, itemTypes])

  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    return product ? [{ product, qty: line.qty }] : []
  })
  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0)
  const gross = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0)
  const appliedDiscount = Math.min(discount, gross)
  const total = gross - appliedDiscount
  const tax = Math.round(total - total / (1 + GST_RATE))
  const exchangeValue = Math.min(exchange?.value ?? 0, total)
  const payable = total - exchangeValue
  const customerDue = customerId ? dueFor(customerId) : 0
  const emiDown = Math.min(Math.max(0, Math.round(Number(emi.down) || 0)), payable)
  const emiLoan = payable - emiDown
  const emiRate = Math.max(0, Number(emi.rate) || 0)
  const emiMonthly = monthlyEmi(emiLoan, emiRate, emi.tenure)

  const saveExchange = () => {
    if (!exForm.model.trim()) return notify('Enter the old phone model', 'error')
    if (!isValidImei(exForm.imei)) return notify('Enter the old phone IMEI (dial *#06# on it)', 'error')
    if (!exForm.idProof.trim()) return notify("Record the customer's ID proof for the old phone", 'error')
    const value = Math.round(Number(exForm.value))
    if (!value || value <= 0) return notify('Enter the exchange value', 'error')
    setExchange({ model: exForm.model.trim(), storage: exForm.storage.trim(), imei: exForm.imei, grade: exForm.grade, idProof: exForm.idProof.trim(), value })
    setExchangeOpen(false)
  }

  const add = (productId: string) => {
    const product = products.find((item) => item.id === productId)
    const inCart = cart.find((line) => line.productId === productId)?.qty ?? 0
    if (!product || product.stock <= inCart) {
      notify(product && product.stock > 0 ? `Only ${product.stock} in stock` : 'Out of stock', 'error')
      return
    }
    addToCart(productId)
  }

  const scan = () => {
    const match = products.find((product) => product.barcode === query.trim() || product.sku.toLowerCase() === query.trim().toLowerCase())
    if (match) {
      add(match.id)
      setQuery('')
    } else {
      notify('Type or scan a barcode / SKU in the search box first', 'info')
    }
  }

  const needsImei = (product: { category: string }) => imeiCategories.includes(product.category as never)
  const imeiAt = (productId: string, index: number) => imeis[productId]?.[index] ?? ''
  const setImei = (productId: string, index: number, value: string) =>
    setImeis((current) => {
      const list = [...(current[productId] ?? [])]
      list[index] = value.replace(/\D/g, '').slice(0, 15)
      return { ...current, [productId]: list }
    })

  const checkout = () => {
    if (lines.length === 0) return
    const entered = lines.flatMap(({ product, qty }) => (needsImei(product) ? Array.from({ length: qty }, (_, index) => imeiAt(product.id, index)) : []))
    if (entered.some((imei) => !isValidImei(imei))) {
      notify('Enter a valid 15-digit IMEI for every phone on the bill', 'error')
      return
    }
    if (new Set(entered).size !== entered.length) {
      notify('The same IMEI is entered twice', 'error')
      return
    }
    const gstin = customerGstin.trim().toUpperCase()
    if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gstin)) {
      notify('Customer GSTIN should be 15 characters, like 27ABCDE1234F1Z5', 'error')
      return
    }
    if (payment === 'EMI' && !customerId) {
      notify('Choose the customer for the EMI bill', 'error')
      return
    }
    if (payment === 'EMI' && emiLoan <= 0) {
      notify('Down payment covers the whole bill. Choose Cash or UPI instead.', 'error')
      return
    }
    if (payment === 'Udhaar' && !customerId) {
      notify('Choose the customer before giving udhaar', 'error')
      return
    }
    const buyer = customers.find((customer) => customer.id === customerId)
    const sale = completeSale(customerId || null, total, payment)
    recordSale({ id: sale.id, customer: buyer?.name ?? 'Walk-in customer', phone: buyer?.phone ?? '', payment, discount: appliedDiscount, lines: lines.map(({ product, qty }) => ({ productId: product.id, qty, price: product.price })) })
    if (exchange) {
      addUsedPhone({ model: exchange.model, storage: exchange.storage, imei: exchange.imei, grade: exchange.grade, source: 'Exchange', seller: buyer?.name ?? 'Walk-in', sellerId: exchange.idProof, buyPrice: exchangeValue, sellPrice: Math.round(exchangeValue * 1.18) })
    }
    if (payment === 'Udhaar' && buyer && payable > 0) {
      addLedger({ customerId: buyer.id, customerName: buyer.name, phone: buyer.phone, kind: 'Credit sale', amount: payable, note: `Bill ${sale.id}` })
    }
    setReceipt({
      id: sale.id,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      customer: customers.find((customer) => customer.id === customerId)?.name ?? 'Walk-in customer',
      customerGstin: gstin,
      interstate,
      payment,
      discount: appliedDiscount,
      total,
      customerPhone: customers.find((customer) => customer.id === customerId)?.phone ?? '',
      emi: payment === 'EMI' ? { partner: emi.partner, down: emiDown, loan: emiLoan, tenure: emi.tenure, rate: emiRate, monthly: emiMonthly, loanId: emi.loanId.trim() } : undefined,
      exchange: exchange ? { model: `${exchange.model}${exchange.storage ? ` ${exchange.storage}` : ''}`, imei: exchange.imei, value: exchangeValue } : undefined,
      lines: lines.map(({ product, qty }) => ({
        name: product.name,
        hsn: hsnCodes[product.category],
        qty,
        amount: product.price * qty,
        imeis: needsImei(product) ? Array.from({ length: qty }, (_, index) => imeiAt(product.id, index)) : [],
      })),
    })
    setImeis({})
    setExchange(null)
    setExForm(blankExchange)
    setEmi({ partner: emiPartners[0], down: '', tenure: 6, rate: '0', loanId: '' })
    setDiscount(0)
    setCustomerGstin('')
    setInterstate(false)
    setCartOpen(false)
  }

  const billPdf = async () => {
    if (!receipt) return
    try {
      const bytes = await buildBillPdf(receipt, { brand: brand.name, name: store.name, address: store.address, gstin: store.gstin, phone: store.phone, logo: brand.logo }, bill)
      const r = await downloadFile(`Bill-${receipt.id.replace(/[^A-Za-z0-9-]+/g, '-')}.pdf`, new Blob([bytes], { type: 'application/pdf' }))
      if (r === 'saved') notify('Bill PDF downloaded')
      else if (r === 'failed') notify('The PDF could not be downloaded here', 'error')
    } catch {
      notify('The bill PDF could not be made', 'error')
    }
  }

  const copyInvoice = async () => {
    if (!receipt) return
    try {
      await navigator.clipboard.writeText(invoiceText(receipt, { brand: brand.name, name: store.name, address: store.address, gstin: store.gstin, phone: store.phone }, bill))
      notify('Invoice copied. Paste it into WhatsApp or email.')
    } catch {
      notify('Copying is blocked here. Select the invoice text instead.', 'error')
    }
  }

  const buyer = customers.find((customer) => customer.id === customerId)
  const brandsHere = ['All', ...[...new Set(products.filter((p) => category === 'All' || typeOf(p) === category).map((p) => p.brand))].sort()]
  const typeCounts = itemTypes.map((t) => ({ ...t, n: products.filter((p) => typeOf(p) === t.slug).length })).filter((t) => t.n > 0 || t.slug === category)
  const visible = filtered.filter((p) => brandFilter === 'All' || p.brand === brandFilter)
  const payIcons = { Cash: Banknote, UPI: QrCode, Card: CreditCard, EMI: CalendarRange, Udhaar: NotebookPen } as const
  const chargeLabel = payment === 'Udhaar' ? 'Give on udhaar' : payment === 'EMI' ? 'Complete EMI sale' : `Charge via ${payment}`

  const cartPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.01em]">Current bill</p>
          <p className="font-mono text-[11.5px] text-text-subtle">{nextInvoiceNo} · {store.name}</p>
        </div>
        {lines.length > 0 && (
          <button type="button" className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-text-muted hover:bg-error-soft hover:text-error" onClick={clearCart}>
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <div className="border-b border-border px-4 py-3">
        <label htmlFor="pos-customer" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted px-3 py-2 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
          <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold', buyer ? 'bg-primary text-white' : 'bg-bg-subtle text-text-muted')}>
            {buyer ? buyer.name.split(' ').map((w) => w[0]).join('').slice(0, 2) : <UserRound className="h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium uppercase tracking-[0.1em] text-text-subtle">Customer</span>
            <select id="pos-customer" className="-ml-0.5 w-full cursor-pointer truncate bg-transparent text-[13px] font-semibold text-text focus:outline-none" value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
              <option value="">Walk-in customer</option>
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}
            </select>
          </span>
          {customerDue > 0 && <span className="rounded-md bg-error-soft px-1.5 py-0.5 text-[11px] font-semibold text-error">Owes {formatCurrency(customerDue)}</span>}
        </label>
      </div>

      <div className="scroll-thin min-h-[10rem] flex-1 overflow-y-auto px-4">
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary"><ScanLine className="h-7 w-7" /></span>
            <div>
              <p className="text-[14px] font-semibold">Scan or tap a product</p>
              <p className="mt-1 text-[12.5px] text-text-muted">Items you add appear here. Phones ask for their IMEI.</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {lines.map(({ product, qty }) => (
              <li key={product.id} className="group py-3">
                <div className="flex gap-3">
                  <span className="h-16 w-[52px] shrink-0 overflow-hidden rounded-lg border border-border bg-[#f4f3f7]">
                    {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <ProductThumb category={product.category} size="xl" className="!rounded-lg !border-0" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-[13px] font-medium leading-snug">{product.name}</p>
                      <button type="button" aria-label={`Remove ${product.name}`} className="-mr-1 -mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-text-subtle opacity-60 hover:bg-error-soft hover:text-error group-hover:opacity-100" onClick={() => setCartQty(product.id, 0)}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex h-7 items-center rounded-lg border border-border bg-surface shadow-[0_1px_0_rgb(22_17_34/0.04)]">
                        <button type="button" aria-label="Decrease quantity" className="inline-flex h-full w-7 items-center justify-center text-text-muted hover:text-primary" onClick={() => setCartQty(product.id, qty - 1)}><Minus className="h-3 w-3" /></button>
                        <span className="w-6 text-center text-[13px] font-semibold tabular-nums">{qty}</span>
                        <button type="button" aria-label="Increase quantity" className="inline-flex h-full w-7 items-center justify-center text-text-muted hover:text-primary" onClick={() => add(product.id)}><Plus className="h-3 w-3" /></button>
                      </div>
                      <span className="text-right">
                        <span className="block text-[13px] font-semibold tabular-nums">{formatCurrency(product.price * qty)}</span>
                        {qty > 1 && <span className="block text-[11px] text-text-subtle tabular-nums">{formatCurrency(product.price)} each</span>}
                      </span>
                    </div>
                  </div>
                </div>
                {needsImei(product) && (
                  <div className="mt-2.5 space-y-1.5 pl-[64px]">
                    {Array.from({ length: qty }, (_, index) => {
                      const value = imeiAt(product.id, index)
                      const valid = isValidImei(value)
                      return (
                        <div key={index} className="relative flex items-center">
                          <span className="pointer-events-none absolute left-2.5 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">IMEI{qty > 1 ? ` ${index + 1}` : ''}</span>
                          <input
                            id={`imei-${product.id}-${index}`}
                            className={cn('field h-8 min-w-0 flex-1 pl-14 pr-16 font-mono text-[12px] tracking-wider', value && !valid && 'border-error focus:border-error focus:ring-error/20', valid && 'border-success/40')}
                            inputMode="numeric"
                            placeholder="15 digits"
                            aria-label={`IMEI for ${product.name}, unit ${index + 1}`}
                            value={value}
                            onChange={(event) => setImei(product.id, index, event.target.value)}
                          />
                          <span className="absolute right-2">
                            {valid ? <CheckCircle2 className="h-4 w-4 text-success" aria-label="Valid IMEI" /> : (
                              <button type="button" className="rounded px-1 text-[11px] font-semibold text-primary hover:bg-primary-soft" onClick={() => setImei(product.id, index, sampleImei())}>Sample</button>
                            )}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-border bg-surface-muted/70">
        <div className="space-y-2 px-4 pt-3">
          <div className="flex gap-2">
            {exchange ? (
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-soft px-2.5 py-1.5 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-2"><ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="truncate">{exchange.model} · {exchange.grade}</span></span>
                <button type="button" aria-label="Remove exchange" className="text-text-muted hover:text-error" onClick={() => setExchange(null)}><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <Button variant="outline" size="sm" className="flex-1" icon={<ArrowLeftRight className="h-3.5 w-3.5" />} disabled={lines.length === 0} onClick={() => setExchangeOpen(true)}>Exchange old phone</Button>
            )}
            <label className="relative w-32 shrink-0">
              <Percent className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
              <input id="pos-discount" type="number" min={0} className="field h-8 pl-8 text-right text-[12.5px]" value={discount || ''} placeholder="Discount ₹" aria-label="Discount in rupees" onChange={(event) => setDiscount(Math.max(0, Number(event.target.value) || 0))} />
            </label>
          </div>
          <details className="group rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[12.5px] [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between text-text-muted">
              <span>GST: {interstate ? 'IGST (other state)' : 'CGST + SGST'}{customerGstin ? ` · ${customerGstin.toUpperCase()}` : ''}</span>
              <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
            </summary>
            <div className="mt-2 space-y-2 pb-1">
              <label className="flex items-center gap-2">
                <Checkbox checked={interstate} onChange={setInterstate} label="Customer is from another state" />
                <span>Customer is from another state (IGST)</span>
              </label>
              <input id="pos-gstin" className="field h-8 text-[12.5px] uppercase" placeholder="Customer GSTIN (business bills)" aria-label="Customer GSTIN" maxLength={15} value={customerGstin} onChange={(event) => setCustomerGstin(event.target.value)} />
            </div>
          </details>
        </div>

        <dl className="space-y-1 px-4 pt-3 text-[12.5px]">
          <div className="flex justify-between"><dt className="text-text-muted">Subtotal · {itemCount} item{itemCount === 1 ? '' : 's'}</dt><dd className="tabular-nums">{formatCurrency(gross)}</dd></div>
          {appliedDiscount > 0 && <div className="flex justify-between"><dt className="text-text-muted">Discount</dt><dd className="tabular-nums text-success">−{formatCurrency(appliedDiscount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-text-muted">{interstate ? 'IGST 18% (incl.)' : 'CGST 9% + SGST 9% (incl.)'}</dt><dd className="tabular-nums">{formatCurrency(tax)}</dd></div>
          {exchangeValue > 0 && <div className="flex justify-between"><dt className="text-text-muted">Old phone exchange</dt><dd className="tabular-nums text-success">−{formatCurrency(exchangeValue)}</dd></div>}
        </dl>

        {payment === 'EMI' && (
          <div className="mx-4 mt-3 grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-3 text-[12.5px]">
            <label className="col-span-2 space-y-1"><span className="text-[11.5px] text-text-muted">Finance partner</span>
              <select id="emi-partner" className="field h-8" value={emi.partner} onChange={(e) => setEmi({ ...emi, partner: e.target.value })}>{emiPartners.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label className="space-y-1"><span className="text-[11.5px] text-text-muted">Down payment ₹</span><input id="emi-down" type="number" min={0} className="field h-8" placeholder="0" value={emi.down} onChange={(e) => setEmi({ ...emi, down: e.target.value })} /></label>
            <label className="space-y-1"><span className="text-[11.5px] text-text-muted">Tenure</span>
              <select id="emi-tenure" className="field h-8" value={emi.tenure} onChange={(e) => setEmi({ ...emi, tenure: Number(e.target.value) })}>{tenures.map((m) => <option key={m} value={m}>{m} months</option>)}</select>
            </label>
            <label className="space-y-1"><span className="text-[11.5px] text-text-muted">Interest % / year</span><input id="emi-rate" type="number" min={0} step="0.5" className="field h-8" value={emi.rate} onChange={(e) => setEmi({ ...emi, rate: e.target.value })} /></label>
            <label className="space-y-1"><span className="text-[11.5px] text-text-muted">Loan ID</span><input id="emi-loan-id" className="field h-8" value={emi.loanId} onChange={(e) => setEmi({ ...emi, loanId: e.target.value })} /></label>
            <div className="col-span-2 flex items-baseline justify-between rounded-lg bg-primary-soft px-3 py-2">
              <span className="text-[11.5px] text-text-muted">Loan {formatCurrency(emiLoan)} · {emiRate === 0 ? 'no-cost EMI' : `${emiRate}% p.a.`}</span>
              <span className="font-semibold text-primary tabular-nums">{formatCurrency(emiMonthly)}/mo</span>
            </div>
          </div>
        )}

        <div className="px-4 pb-4 pt-3">
          <div className="flex items-end justify-between">
            <span className="text-[13px] font-medium text-text-muted">{payment === 'Udhaar' ? 'On udhaar' : 'Total payable'}</span>
            <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{formatCurrency(payable)}</span>
          </div>
          <div role="tablist" aria-label="Payment method" className="mt-3 grid grid-cols-5 gap-1.5">
            {payments.map((value) => {
              const Icon = payIcons[value]
              return (
                <button key={value} type="button" role="tab" aria-selected={payment === value} onClick={() => setPayment(value)} className={cn('flex h-14 flex-col items-center justify-center gap-1 rounded-lg border text-[11.5px] font-medium transition', payment === value ? 'border-primary bg-primary-soft text-primary shadow-[inset_0_0_0_1px_rgb(var(--color-primary))]' : 'border-border bg-surface text-text-muted hover:border-border-strong hover:text-text')}>
                  <Icon className="h-[18px] w-[18px]" />
                  {value}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-center text-[11px] text-text-subtle">{demoNote.payment}</p>
          <Button block size="lg" className="mt-2 h-12 justify-between px-4" disabled={lines.length === 0} onClick={checkout}>
            <span>{chargeLabel}</span>
            <span className="tabular-nums">{formatCurrency(payment === 'EMI' ? emiDown : payable)}</span>
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_420px] lg:gap-3">
        <div className="min-w-0 px-3 pb-6 pt-4 sm:px-5 lg:pl-3 lg:pr-0 lg:pt-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2 text-[18px] font-bold"><span aria-hidden className="h-4 w-1 rounded-full bg-primary" />Point of sale</h1>
              <p className="mt-0.5 flex items-center gap-2 text-[12.5px] text-text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-success" />Register 1 open</span>
                <span className="text-text-subtle">·</span>{store.name}
                <span className="text-text-subtle">·</span>Today {formatCurrency(salesToday.total)}
              </p>
            </div>
            <div className="hidden items-center gap-1.5 text-[11.5px] text-text-subtle xl:flex">
              <kbd className="kbd">/</kbd> search <span className="mx-1">·</span><kbd className="kbd">↵</kbd> add scanned code
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-text-subtle" />
              <input
                id="pos-search"
                type="search"
                className="field h-11 rounded-xl pl-11 text-[14px] shadow-card"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && scan()}
                placeholder="Search by name, brand, SKU or scan a barcode…"
                aria-label="Search products"
              />
            </div>
            <Button className="h-11 rounded-xl px-4" variant="outline" icon={<Barcode className="h-[18px] w-[18px]" />} onClick={scan} aria-label="Add scanned barcode">
              <span className="hidden sm:inline">Scan</span>
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select aria-label="Category" className="field h-9 w-auto min-w-[10rem] pr-8" value={category} onChange={(e) => { setCategory(e.target.value); setBrandFilter('All') }}>
              <option value="All">All categories ({products.length})</option>
              {typeCounts.map((t) => <option key={t.slug} value={t.slug}>{t.label} ({t.n})</option>)}
            </select>
            <select aria-label="Brand" className="field h-9 w-auto min-w-[9rem] pr-8" value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
              {brandsHere.map((value) => <option key={value} value={value}>{value === 'All' ? 'All brands' : value}</option>)}
            </select>
            <span className="ml-auto text-[12.5px] text-text-muted tabular-nums">{visible.length} product{visible.length === 1 ? '' : 's'}</span>
          </div>

          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            {itemTypes.concat([{ slug: 'other', label: 'Other', base: 'Accessories' }]).map((t) => {
              const group = visible.filter((p) => typeOf(p) === t.slug)
              if (!group.length) return null
              return (
                <section key={t.slug} aria-label={t.label}>
                  <h3 className="flex items-center justify-between border-b border-border bg-surface-muted px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                    <span>{t.label}</span><span className="tabular-nums text-text-subtle">{group.length}</span>
                  </h3>
                  <ul className="grid grid-cols-1 min-[1700px]:grid-cols-2 min-[1700px]:divide-x min-[1700px]:divide-border">
                    {group.map((product) => {
                      const inCart = cart.find((line) => line.productId === product.id)?.qty ?? 0
                      const soldOut = product.stock === 0
                      const low = !soldOut && product.stock <= product.reorderLevel
                      return (
                        <li key={product.id} className="border-b border-border">
                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={() => add(product.id)}
                            aria-label={`Add ${product.name}`}
                            className={cn('group flex w-full items-center gap-3 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55', inCart > 0 ? 'bg-primary-soft/60' : 'hover:bg-surface-muted')}
                          >
                            <span className={cn('h-8 w-1 shrink-0 rounded-full', inCart > 0 ? 'bg-primary' : 'bg-transparent')} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium">{product.name}</span>
                              <span className="block truncate text-[11.5px] text-text-muted">{product.brand} · <span className="font-mono">{product.sku}</span>{product.category === 'Smartphones' ? ' · IMEI' : ''}</span>
                            </span>
                            <span className={cn('hidden shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums sm:inline', soldOut ? 'bg-error-soft text-error' : low ? 'bg-warning-soft text-warning' : 'bg-bg-subtle text-text-muted')}>
                              {soldOut ? 'Sold out' : low ? `${product.stock} left` : `${product.stock} in stock`}
                            </span>
                            <span className="w-[5.5rem] shrink-0 text-right text-[13.5px] font-semibold tabular-nums">{formatCurrency(product.price)}</span>
                            {inCart > 0 ? (
                              <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-primary px-2 text-[12px] font-semibold text-primary-fg">{inCart}</span>
                            ) : (
                              <span className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-text-muted transition', soldOut ? 'border-border' : 'border-border-strong group-hover:border-primary group-hover:bg-primary group-hover:text-primary-fg')}><Plus className="h-3.5 w-3.5" /></span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
          {visible.length === 0 && <Card className="mt-3 p-10 text-center text-sm text-text-muted">No products match “{query}”.</Card>}
        </div>

        <aside className="sticky top-[calc(var(--header-h)+12px)] hidden h-[calc(100dvh-var(--header-h)-24px)] overflow-hidden rounded-xl border border-border bg-surface shadow-card lg:block">{cartPanel}</aside>
      </div>

      {/* Phone and tablet: sticky bill bar that opens the cart as a sheet. */}
      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-border bg-surface/95 p-3 backdrop-blur md:bottom-0 lg:hidden">
        <Button block size="lg" className="justify-between" onClick={() => setCartOpen(true)} icon={<ShoppingCart className="h-5 w-5" />}>
          <span className="flex-1 text-left">{itemCount > 0 ? `View bill · ${itemCount} item${itemCount > 1 ? 's' : ''}` : 'View bill'}</span>
          <span className="tabular-nums">{formatCurrency(payable)}</span>
        </Button>
      </div>
      <div className="h-20 lg:hidden" />

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div className="absolute inset-0 bg-overlay/40 backdrop-blur-[2px]" onClick={() => setCartOpen(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Current bill" className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-pop">
            <button type="button" aria-label="Close bill" className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" onClick={() => setCartOpen(false)} />
            <div className="min-h-0 flex-1">{cartPanel}</div>
          </div>
        </div>
      )}
      <Modal
        open={receipt !== null}
        onClose={() => setReceipt(null)}
        title="Sale complete (demo)"
        size="lg"
        footer={
          <>
            <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={billPdf}>
              Download PDF
            </Button>
            <Button variant="outline" icon={<Copy className="h-4 w-4" />} onClick={copyInvoice}>
              Copy Invoice
            </Button>
            {receipt && <WhatsAppButton phone={receipt.customerPhone} text={invoiceText(receipt, { brand: brand.name, name: store.name, address: store.address, gstin: store.gstin, phone: store.phone }, bill)} />}
            <Button onClick={() => setReceipt(null)}>New Sale</Button>
          </>
        }
      >
        {receipt && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-card bg-success-soft p-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-success" />
              <p className="text-sm font-semibold">
                {receipt.emi ? `Down payment ${formatCurrency(receipt.emi.down)} received. ${receipt.emi.partner} EMI ${formatCurrency(receipt.emi.monthly)} × ${receipt.emi.tenure} months.` : receipt.payment === 'Udhaar' ? `${formatCurrency(receipt.total - (receipt.exchange?.value ?? 0))} added to ${receipt.customer}'s udhaar.` : `Paid ${formatCurrency(receipt.total - (receipt.exchange?.value ?? 0))} by ${receipt.payment}.`}
                {receipt.exchange ? ' Old phone added to used stock.' : ''} Stock and today's sales are updated in the demo data. No payment was collected.
              </p>
            </div>
            <TaxInvoice data={receipt} />
            <p className="flex items-center justify-end gap-1.5 text-[12px] text-text-muted"><Settings2 className="h-3.5 w-3.5" />Bill size, UPI QR, terms: <Link to="/settings/bill" onClick={() => setReceipt(null)} className="font-semibold text-primary hover:underline">Bill Setup</Link></p>
          </div>
        )}
      </Modal>
      <Modal open={exchangeOpen} onClose={() => setExchangeOpen(false)} title="Old phone in exchange" size="md"
        footer={<><Button variant="outline" onClick={() => setExchangeOpen(false)}>Cancel</Button><Button onClick={saveExchange}>Add to bill</Button></>}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Model" required><input id="ex-model" className="field" placeholder="e.g. iPhone 12" value={exForm.model} onChange={(e) => setExForm({ ...exForm, model: e.target.value })} /></FormField>
          <FormField label="Storage"><input id="ex-storage" className="field" placeholder="e.g. 64GB" value={exForm.storage} onChange={(e) => setExForm({ ...exForm, storage: e.target.value })} /></FormField>
          <FormField label="IMEI" required className="sm:col-span-2">
            <div className="flex gap-2">
              <input id="ex-imei" className="field flex-1 font-mono" inputMode="numeric" maxLength={15} placeholder="15 digits, dial *#06#" value={exForm.imei} onChange={(e) => setExForm({ ...exForm, imei: e.target.value.replace(/\D/g, '') })} />
              <Button variant="outline" onClick={() => setExForm({ ...exForm, imei: sampleImei() })}>Sample</Button>
            </div>
          </FormField>
          <FormField label="Condition" className="sm:col-span-2"><Tabs items={grades.map((g) => ({ value: g, label: g }))} value={exForm.grade} onChange={(g) => setExForm({ ...exForm, grade: g })} className="[&>button]:flex-1 [&>button]:justify-center" /></FormField>
          <FormField label="Customer ID proof" required><input id="ex-id" className="field" placeholder="e.g. Aadhaar ••3412" value={exForm.idProof} onChange={(e) => setExForm({ ...exForm, idProof: e.target.value })} /></FormField>
          <FormField label="Exchange value (₹)" required><input id="ex-value" type="number" min={1} className="field" value={exForm.value} onChange={(e) => setExForm({ ...exForm, value: e.target.value })} /></FormField>
        </div>
      </Modal>
    </>
  )
}
