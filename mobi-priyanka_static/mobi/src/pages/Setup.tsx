import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CheckCircle2, FileCheck2, FlaskConical, Globe, Info, ReceiptText, ShieldCheck, Store, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlatformLogo } from '../components/ecommerce/PlatformLogo'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { FormField, Toggle } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { useBrand } from '../branding/BrandProvider'
import { useStore } from '../context/StoreContext'
import { sellerAccounts } from '../data/sellerAccounts'
import { checkGstin, gstStates, PAN_RE, sampleGstin } from '../lib/gstin'
import { cn, formatDate } from '../lib/utils'
import { readBillSettings, saveBillSettings, upiIdPattern } from '../lib/billSettings'
import { Link } from 'react-router-dom'
import { ShopMediaCard } from '../components/settings/ShopMedia'

const steps = [
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'gst', label: 'GST registration', icon: FileCheck2 },
  { id: 'billing', label: 'Billing & invoice', icon: ReceiptText },
  { id: 'channels', label: 'Sales channels', icon: Globe },
  { id: 'done', label: 'Review', icon: CheckCircle2 },
] as const
type Step = (typeof steps)[number]['id']

const businessTypes = ['Proprietorship', 'Partnership', 'LLP', 'Private Limited']
const sample = { shop: 'Mobi Mobiles', owner: 'Nishu Saxena', phone: '9899011223', email: 'owner@mobi-demo.in', type: 'Proprietorship', pan: 'ABCPS1234K', address: 'Shop 14, Gaffar Market, Karol Bagh', city: 'New Delhi', pin: '110005', stateCode: '07' }

/** Guided shop setup for the demo, including GST registration. Nothing is sent to the GST portal. */
export default function Setup() {
  const navigate = useNavigate()
  const notify = useToast()
  const { store, updateStore } = useBrand()
  const { platforms, togglePlatform } = useStore()
  const [step, setStep] = useState<Step>('business')
  const [f, setF] = useState({ shop: store.name, owner: '', phone: store.phone.replace(/\D/g, '').slice(-10), email: '', type: 'Proprietorship', pan: '', address: store.address, city: '', pin: '', stateCode: '07' })
  const [hasGst, setHasGst] = useState(true)
  const [gstin, setGstin] = useState(store.gstin)
  const [scheme, setScheme] = useState<'Regular' | 'Composition'>('Regular')
  const [verified, setVerified] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [invoice, setInvoice] = useState(() => { const b = readBillSettings(store.id); return { prefix: b.prefix, start: String(b.start), hsn: b.showHsn, upi: b.showUpiQr, upiId: b.upiId, terms: b.terms } })
  const index = steps.findIndex((s) => s.id === step)
  const gst = checkGstin(gstin, f.pan)
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (step === 'business') {
      if (f.shop.trim().length < 2) e.shop = 'Enter the shop name'
      if (f.owner.trim().length < 2) e.owner = 'Enter the owner name'
      if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a 10-digit mobile number'
      if (!PAN_RE.test(f.pan.toUpperCase())) e.pan = 'PAN looks like ABCPS1234K (5 letters, 4 digits, 1 letter)'
      if (!/^\d{6}$/.test(f.pin)) e.pin = 'Enter the 6-digit PIN code'
    }
    if (step === 'gst' && hasGst) {
      if (!gst.ok) e.gstin = gst.error
      else if (!verified) e.gstin = 'Click Verify GSTIN to continue'
    }
    if (step === 'billing' && !invoice.prefix.trim()) e.prefix = 'Enter an invoice prefix'
    if (step === 'billing' && `${invoice.prefix.trim()}${invoice.start}`.length > 16) e.prefix = 'Prefix + number must be 16 characters or fewer (GST rule)'
    if (step === 'billing' && invoice.upi && !upiIdPattern.test(invoice.upiId.trim())) e.upiId = 'Enter the shop UPI ID, e.g. skymobiles@okaxis'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => validate() && setStep(steps[Math.min(index + 1, steps.length - 1)].id)
  const back = () => setStep(steps[Math.max(index - 1, 0)].id)
  const finish = () => {
    updateStore(store.id, { name: f.shop.trim(), phone: `+91 ${f.phone.slice(0, 5)} ${f.phone.slice(5)}`, gstin: hasGst ? gstin.toUpperCase() : '', address: `${f.address}, ${f.city} ${f.pin}` })
    const b = readBillSettings(store.id)
    saveBillSettings(store.id, { ...b, prefix: invoice.prefix.trim(), start: Number(invoice.start) || b.start, showHsn: invoice.hsn, showUpiQr: invoice.upi, upiId: invoice.upiId.trim(), terms: invoice.terms })
    notify('Demo: shop setup saved to the sample store')
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 flex flex-col gap-2.5 rounded-xl bg-surface px-3.5 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-bold leading-tight sm:text-[18px]"><span aria-hidden className="h-4 w-1 rounded-full bg-primary" />Set up your shop</h1>
          <p className="mt-0.5 text-[12.5px] text-text-muted">Business details, GST registration, invoices and sales channels, in five short steps.</p>
        </div>
        <Button variant="outline" icon={<Wand2 className="h-4 w-4" />} onClick={() => { setF(sample); setGstin(sampleGstin(sample.pan, sample.stateCode)); setVerified(false); setErrors({}); notify('Sample shop details filled in', 'info') }}>Fill sample details</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_1fr]">
        {/* Steps */}
        <Card className="min-w-0 self-start p-2">
          <ol className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
            {steps.map((s, i) => {
              const done = i < index
              const on = s.id === step
              return (
                <li key={s.id} className="shrink-0">
                  <button type="button" disabled={i > index} onClick={() => setStep(s.id)} className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition', on ? 'bg-primary-soft text-primary' : done ? 'text-text hover:bg-surface-muted' : 'text-text-subtle')}>
                    <span className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold', on ? 'bg-primary text-white' : done ? 'bg-success text-white' : 'bg-bg-subtle')}>{done ? '✓' : i + 1}</span>
                    {s.label}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="mt-2 hidden items-start gap-1.5 rounded-lg bg-accent-soft p-2.5 text-[11.5px] text-text-muted lg:flex"><FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />Demo: GSTIN is checked offline for format and check digit only, not with the GST portal.</p>
        </Card>

        <Card className="min-w-0 p-4 sm:p-6">
          {step === 'business' && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold"><Building2 className="h-5 w-5 text-primary" />Business details</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([['shop', 'Shop name'], ['owner', 'Owner name'], ['phone', 'Mobile number'], ['email', 'Email (optional)']] as const).map(([k, label]) => (
                  <FormField key={k} label={label} required={k !== 'email'}>
                    <input id={`setup-${k}`} className={cn('field', errors[k] && 'border-error')} value={f[k]} inputMode={k === 'phone' ? 'numeric' : undefined} maxLength={k === 'phone' ? 10 : undefined} onChange={(e) => set(k, k === 'phone' ? e.target.value.replace(/\D/g, '') : e.target.value)} />
                    {errors[k] && <p className="mt-1 text-xs text-error">{errors[k]}</p>}
                  </FormField>
                ))}
                <FormField label="Business type" required>
                  <select className="field" value={f.type} onChange={(e) => set('type', e.target.value)}>{businessTypes.map((t) => <option key={t}>{t}</option>)}</select>
                </FormField>
                <FormField label="PAN of the business" required>
                  <input id="setup-pan" className={cn('field font-mono uppercase', errors.pan && 'border-error')} maxLength={10} value={f.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} placeholder="ABCPS1234K" />
                  {errors.pan && <p className="mt-1 text-xs text-error">{errors.pan}</p>}
                </FormField>
                <FormField label="Shop address" className="sm:col-span-2"><input className="field" value={f.address} onChange={(e) => set('address', e.target.value)} /></FormField>
                <FormField label="City"><input className="field" value={f.city} onChange={(e) => set('city', e.target.value)} /></FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="PIN code" required>
                    <input id="setup-pin" className={cn('field', errors.pin && 'border-error')} inputMode="numeric" maxLength={6} value={f.pin} onChange={(e) => set('pin', e.target.value.replace(/\D/g, ''))} />
                    {errors.pin && <p className="mt-1 text-xs text-error">{errors.pin}</p>}
                  </FormField>
                  <FormField label="State">
                    <select className="field" value={f.stateCode} onChange={(e) => set('stateCode', e.target.value)}>{Object.entries(gstStates).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
                  </FormField>
                </div>
              </div>
              <ShopMediaCard className="mt-4 !shadow-none border border-border" />
            </div>
          )}

          {step === 'gst' && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold"><FileCheck2 className="h-5 w-5 text-primary" />GST registration</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[[true, 'I have a GSTIN', 'Enter it and we will check it'], [false, 'I don’t have GST yet', 'See what you need to register']].map(([v, t, d]) => (
                  <button key={String(v)} type="button" onClick={() => { setHasGst(v as boolean); setErrors({}) }} className={cn('rounded-xl border p-3 text-left transition', hasGst === v ? 'border-primary bg-primary-soft/60 shadow-[inset_0_0_0_1px_rgb(var(--color-primary))]' : 'border-border hover:border-border-strong')}>
                    <span className="block text-[13.5px] font-semibold">{t as string}</span><span className="block text-[12px] text-text-muted">{d as string}</span>
                  </button>
                ))}
              </div>

              {hasGst ? (
                <>
                  <FormField label="GSTIN" required>
                    <div className="flex gap-2">
                      <input id="setup-gstin" className={cn('field flex-1 font-mono uppercase tracking-wider', errors.gstin && 'border-error', verified && 'border-success')} maxLength={15} value={gstin} onChange={(e) => { setGstin(e.target.value.toUpperCase()); setVerified(false) }} placeholder="07ABCPS1234K1Z?" />
                      <Button onClick={() => { if (gst.ok) { setVerified(true); setErrors({}) } else setErrors({ gstin: gst.error }) }} icon={<ShieldCheck className="h-4 w-4" />}>Verify GSTIN</Button>
                    </div>
                    {errors.gstin && <p className="mt-1 text-xs text-error">{errors.gstin}</p>}
                    <button type="button" className="mt-1.5 text-[12px] font-medium text-primary hover:underline" onClick={() => { if (!PAN_RE.test(f.pan)) return setErrors({ gstin: 'Enter a PAN in step 1 first' }); setGstin(sampleGstin(f.pan, f.stateCode)); setVerified(false); setErrors({}) }}>Use a sample GSTIN for this PAN</button>
                  </FormField>
                  {gstin.length >= 2 && <p className="text-[12.5px] text-text-muted">State from GSTIN: <span className="font-medium text-text">{gstStates[gstin.slice(0, 2)] ?? '—'}</span>{gstin.length >= 12 && <> · PAN inside GSTIN: <span className="font-mono text-text">{gstin.slice(2, 12)}</span></>}</p>}
                  {verified && gst.ok && (
                    <div className="rounded-xl border border-success/30 bg-success-soft/50 p-4">
                      <div className="flex flex-wrap items-center gap-2"><BadgeCheck className="h-5 w-5 text-success" /><p className="font-semibold">GSTIN format verified</p><Badge tone="warning" dot={false}><FlaskConical className="h-3 w-3" />Demo check</Badge></div>
                      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[12.5px] sm:grid-cols-2">
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">Legal name</dt><dd className="font-medium">{f.owner || f.shop} (as entered)</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">Trade name</dt><dd className="font-medium">{f.shop}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">State</dt><dd className="font-medium">{gst.state}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">PAN</dt><dd className="font-mono">{gst.pan}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">Business type</dt><dd className="font-medium">{f.type}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-text-muted">Checked on</dt><dd className="font-medium">{formatDate(new Date().toISOString())}</dd></div>
                      </dl>
                      <p className="mt-3 text-[11.5px] text-text-muted">Checked offline: 15-character format, state code, PAN match and check digit. The live app will confirm name and status with the GST portal through a GST data provider.</p>
                    </div>
                  )}
                  <FormField label="GST scheme">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(['Regular', 'Composition'] as const).map((s) => (
                        <button key={s} type="button" onClick={() => setScheme(s)} className={cn('rounded-xl border p-3 text-left', scheme === s ? 'border-primary bg-primary-soft/60' : 'border-border')}>
                          <span className="block text-[13px] font-semibold">{s}</span>
                          <span className="block text-[11.5px] text-text-muted">{s === 'Regular' ? 'Charge GST on bills and claim input tax credit. The usual choice for marketplace sellers.' : 'Lower flat tax and a bill of supply instead of a tax invoice; limits apply (check with your CA).'}</span>
                        </button>
                      ))}
                    </div>
                  </FormField>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-2 rounded-xl bg-primary-soft p-3 text-[12.5px]"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>You can bill without GST for now; Mobi will issue a bill of supply. Selling on Amazon or Flipkart generally needs a GSTIN, and GST registration is required once your turnover crosses the limit for your state. Check current rules on gst.gov.in or with your CA.</p></div>
                  <p className="text-[13px] font-semibold">Keep these ready for registration on gst.gov.in</p>
                  <ul className="grid grid-cols-1 gap-1.5 text-[12.5px] sm:grid-cols-2">
                    {['PAN of the business / owner', 'Aadhaar of the owner (for e-KYC)', 'Owner photo', 'Shop address proof (rent agreement or electricity bill)', 'Bank account proof (cancelled cheque or statement)', 'Partnership deed or incorporation certificate, if any'].map((d) => <li key={d} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />{d}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {step === 'billing' && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold"><ReceiptText className="h-5 w-5 text-primary" />Billing & invoice</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Invoice number prefix" required>
                  <input id="setup-prefix" className={cn('field font-mono', errors.prefix && 'border-error')} value={invoice.prefix} onChange={(e) => setInvoice({ ...invoice, prefix: e.target.value })} />
                  {errors.prefix && <p className="mt-1 text-xs text-error">{errors.prefix}</p>}
                </FormField>
                <FormField label="Start from number"><input className="field font-mono" inputMode="numeric" value={invoice.start} onChange={(e) => setInvoice({ ...invoice, start: e.target.value.replace(/\D/g, '') })} /></FormField>
                <FormField label="Default GST on phones & accessories"><input className="field" value="18% (HSN 8517 / 8518 / 8504)" readOnly /></FormField>
                <FormField label="Bill type"><input className="field" value={hasGst ? (scheme === 'Regular' ? 'Tax invoice (CGST + SGST / IGST)' : 'Bill of supply (composition)') : 'Bill of supply (no GST)'} readOnly /></FormField>
                <FormField label="Terms printed on the bill (one per line)" className="sm:col-span-2"><textarea className="field min-h-[64px] py-2" value={invoice.terms} onChange={(e) => setInvoice({ ...invoice, terms: e.target.value })} /></FormField>
              </div>
              <div className="divide-y divide-border rounded-xl border border-border px-3">
                <div className="flex items-center justify-between py-2.5 text-[13px]"><span>Show HSN codes on every bill</span><Toggle label="Show HSN codes" checked={invoice.hsn} onChange={(v) => setInvoice({ ...invoice, hsn: v })} /></div>
                <div className="flex items-center justify-between py-2.5 text-[13px]"><span>Print UPI QR on bills</span><Toggle label="Print UPI QR" checked={invoice.upi} onChange={(v) => setInvoice({ ...invoice, upi: v })} /></div>
                {invoice.upi && (
                  <div className="py-2.5">
                    <FormField label="Shop UPI ID" required>
                      <input className={cn('field', errors.upiId && 'border-error')} value={invoice.upiId} onChange={(e) => setInvoice({ ...invoice, upiId: e.target.value.replace(/\s/g, '') })} placeholder="e.g. skymobiles@okaxis" />
                      {errors.upiId && <p className="mt-1 text-xs text-error">{errors.upiId}</p>}
                    </FormField>
                  </div>
                )}
              </div>
              <p className="text-[12.5px] text-text-muted">Bill size (A4 / thermal 80 mm / 58 mm), logo, IMEI and signature are in <Link to="/settings/bill" className="font-semibold text-primary hover:underline">Bill Setup</Link>. Everything here is saved there when you finish.</p>
              <div className="rounded-xl border border-dashed border-border-strong bg-surface-muted p-4 text-[12.5px]">
                <p className="eyebrow">Bill preview</p>
                <div className="mt-2 flex justify-between gap-3"><div><p className="font-semibold">{f.shop}</p><p className="text-text-muted">{f.address}{f.city ? `, ${f.city}` : ''} {f.pin}</p>{hasGst && <p className="font-mono">GSTIN {gstin}</p>}</div><div className="text-right"><p className="font-semibold">{hasGst && scheme === 'Regular' ? 'TAX INVOICE' : 'BILL OF SUPPLY'}</p><p className="font-mono">{invoice.prefix}{invoice.start}</p></div></div>
              </div>
            </div>
          )}

          {step === 'channels' && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold"><Globe className="h-5 w-5 text-primary" />Sales channels</h2>
              <p className="text-[13px] text-text-muted">Turn on the marketplaces to show in the demo. Each one uses a mock seller account; real accounts are linked after integration.</p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                <li className="flex items-center gap-3 px-3 py-3"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white"><Store className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="text-[13px] font-semibold">Mobi online store</p><p className="text-[11.5px] text-text-muted">Your own catalogue link, works in the demo</p></div><Badge tone="success">On</Badge></li>
                {platforms.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-3">
                    <PlatformLogo id={p.id} size="sm" />
                    <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold">{p.name}</p><p className="truncate font-mono text-[11px] text-text-muted">{sellerAccounts[p.id]?.sellerId ?? '—'} · mock account</p></div>
                    <Toggle label={`${p.name} demo channel`} checked={p.connected} onChange={() => togglePlatform(p.id)} />
                  </li>
                ))}
              </ul>
              {hasGst === false && <p className="rounded-lg bg-warning-soft px-3 py-2 text-[12.5px] text-warning">Without a GSTIN, marketplaces will usually not approve the seller account.</p>}
            </div>
          )}

          {step === 'done' && (
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold"><CheckCircle2 className="h-5 w-5 text-success" />Review and finish</h2>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-xl border border-border p-4 text-[13px] sm:grid-cols-2">
                {[['Shop', f.shop], ['Owner', f.owner], ['Mobile', `+91 ${f.phone}`], ['Business type', f.type], ['PAN', f.pan], ['State', gstStates[f.stateCode]], ['GST', hasGst ? `${gstin} · ${scheme}` : 'Not registered yet'], ['Invoice series', `${invoice.prefix}${invoice.start}`], ['Channels on', `${platforms.filter((p) => p.connected).length + 1} (incl. online store)`]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-border pb-2 last:border-0 sm:[&:nth-last-child(2)]:border-0"><dt className="text-text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
                ))}
              </dl>
              <p className="flex gap-2 rounded-lg bg-accent-soft px-3 py-2 text-[12px] text-text-muted"><FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />Demo: details are saved only to the sample store in this browser.</p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-2 border-t border-border pt-4">
            <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} disabled={index === 0} onClick={back}>Back</Button>
            {step === 'done' ? <Button icon={<CheckCircle2 className="h-4 w-4" />} onClick={finish}>Finish setup</Button> : <Button iconRight={<ArrowRight className="h-4 w-4" />} onClick={next}>Continue</Button>}
          </div>
        </Card>
      </div>
    </div>
  )
}
