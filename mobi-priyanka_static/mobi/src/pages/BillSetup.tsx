import { AlertTriangle, Download, FileText, Hash, Printer, QrCode, RotateCcw, Save, Store as StoreIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../branding/BrandProvider'
import { TaxInvoice, type TaxInvoiceData } from '../components/pos/TaxInvoice'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { FormField, Toggle } from '../components/ui/Field'
import { PageHeader } from '../components/ui/Misc'
import { useToast } from '../components/ui/Toast'
import { useStore } from '../context/StoreContext'
import { buildBillPdf } from '../lib/billPdf'
import { billSizes, defaultBillSettings, invoiceNumber, saveBillSettings, useBillSettings, validateBillSettings, type BillSettings } from '../lib/billSettings'
import { cn, downloadFile, formatDate, localToday } from '../lib/utils'

/** Sample bill used only for the preview and the sample PDF on this page. */
const sampleBill = (id: string): TaxInvoiceData => ({
  id,
  date: formatDate(localToday()),
  customer: 'Rahul Verma',
  customerGstin: '',
  interstate: false,
  payment: 'UPI',
  lines: [
    { name: 'Samsung Galaxy S25+ (256GB)', hsn: '8517', qty: 1, amount: 99999, imeis: ['356789104562318'] },
    { name: 'Apple AirPods 4', hsn: '8518', qty: 1, amount: 12900, imeis: [] },
  ],
  discount: 0,
  total: 112899,
})

/** Bill Setup: numbering, paper size, what prints on the bill, UPI QR and terms. Every bill made after Save uses these. */
export default function BillSetup() {
  const { brand, store } = useBrand()
  const { nextInvoiceNo } = useStore()
  const notify = useToast()
  const saved = useBillSettings(store.id)
  const [draft, setDraft] = useState<BillSettings>(saved)
  const [startText, setStartText] = useState(String(saved.start))
  const [tried, setTried] = useState(false)
  useEffect(() => { setDraft(saved); setStartText(String(saved.start)) }, [saved])

  const set = <K extends keyof BillSettings>(k: K, v: BillSettings[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const errors = useMemo(() => validateBillSettings(draft), [draft])
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)
  const nextNo = Number(nextInvoiceNo.replace(/^.*?(\d+)$/, '$1')) || draft.start
  const previewId = invoiceNumber(draft, Math.max(nextNo, draft.start))
  const missing = [!store.address && 'shop address', !store.gstin && 'GSTIN', !store.phone && 'phone number'].filter(Boolean) as string[]

  const save = () => {
    setTried(true)
    if (Object.keys(errors).length) { notify('Please fix the highlighted fields', 'error'); return }
    saveBillSettings(store.id, { ...draft, upiId: draft.upiId.trim(), upiName: draft.upiName.trim(), prefix: draft.prefix.trim() })
    notify(`Bill setup saved. Next bill: ${previewId}`)
  }
  const reset = () => { setDraft(defaultBillSettings); setStartText(String(defaultBillSettings.start)) }
  const samplePdf = async () => {
    if (Object.keys(errors).length) { setTried(true); notify('Please fix the highlighted fields first', 'error'); return }
    try {
      const bytes = await buildBillPdf(sampleBill(previewId), { brand: brand.name, name: store.name, address: store.address, gstin: store.gstin, phone: store.phone, logo: brand.logo }, draft)
      const r = await downloadFile(`Sample-bill-${draft.size}.pdf`, new Blob([bytes], { type: 'application/pdf' }))
      if (r === 'failed') notify('The PDF could not be downloaded here', 'error')
    } catch {
      notify('The sample PDF could not be made', 'error')
    }
  }
  const err = (k: keyof BillSettings) => (tried || k === 'upiId' || k === 'prefix' || k === 'start') && errors[k] ? <p className="mt-1 text-xs font-medium text-error" role="alert">{errors[k]}</p> : null

  return (
    <>
      <PageHeader
        title="Bill Setup"
        subtitle="Set how your bills look and are numbered. Every new bill from SALE uses these settings."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={samplePdf}>Sample PDF</Button>
            <Button icon={<Save className="h-4 w-4" />} onClick={save} disabled={!dirty}>{dirty ? 'Save' : 'Saved'}</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><StoreIcon className="h-4 w-4 text-primary" />Shop details on the bill</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
              <div><dt className="text-text-muted">Shop</dt><dd className="font-semibold">{brand.name} · {store.name}</dd></div>
              <div><dt className="text-text-muted">GSTIN</dt><dd className="font-semibold">{store.gstin || <span className="text-warning">Not set</span>}</dd></div>
              <div className="sm:col-span-2"><dt className="text-text-muted">Address</dt><dd className="font-semibold">{store.address || <span className="text-warning">Not set</span>}</dd></div>
              <div><dt className="text-text-muted">Phone</dt><dd className="font-semibold">{store.phone || <span className="text-warning">Not set</span>}</dd></div>
            </dl>
            {missing.length > 0 && (
              <p className="mt-3 flex gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[12.5px] text-warning"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />Add the {missing.join(', ')} so it prints on every bill.</p>
            )}
            <p className="mt-3 text-[12.5px] text-text-muted">
              Change these in <Link to="/setup" className="font-semibold text-primary hover:underline">GST Setup</Link>. The logo comes from <Link to="/settings/brands" className="font-semibold text-primary hover:underline">Brand settings</Link>.
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Hash className="h-4 w-4 text-primary" />Bill number</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Prefix" required>
                <input className="field font-mono" value={draft.prefix} maxLength={16} onChange={(e) => set('prefix', e.target.value.replace(/\s/g, ''))} placeholder="INV- or MOB/25-26/" aria-invalid={!!errors.prefix} />
                {err('prefix')}
              </FormField>
              <FormField label="Start from number" required>
                <input className="field font-mono" inputMode="numeric" value={startText} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 9); setStartText(v); set('start', Number(v) || 0) }} aria-invalid={!!errors.start} />
                {err('start')}
              </FormField>
            </div>
            <p className="mt-3 rounded-lg bg-primary-soft px-3 py-2 text-[13px]">Next bill number: <b className="font-mono">{previewId}</b></p>
            <p className="mt-2 text-[12px] text-text-muted">GST rule: up to 16 characters, unique for the financial year. Numbers never go back below bills already made.</p>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Printer className="h-4 w-4 text-primary" />Bill size (printer)</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Bill size">
              {billSizes.map((s) => (
                <button key={s.value} type="button" role="radio" aria-checked={draft.size === s.value} onClick={() => set('size', s.value)}
                  className={cn('rounded-xl border-2 p-3 text-left transition-colors', draft.size === s.value ? 'border-primary bg-primary-soft' : 'border-border hover:border-primary/50')}>
                  <p className="text-[13.5px] font-semibold">{s.label}</p>
                  <p className="text-[12px] text-text-muted">{s.hint}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold"><FileText className="h-4 w-4 text-primary" />Show on the bill</h2>
            <div className="mt-2 divide-y divide-border">
              {([['showLogo', 'Shop logo'], ['showHsn', 'HSN codes (needed for GST)'], ['showImei', 'IMEI numbers of phones']] as const).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5 text-[13px]"><span>{label}</span><Toggle label={label} checked={draft[k]} onChange={(v) => set(k, v)} /></div>
              ))}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold"><QrCode className="h-4 w-4 text-primary" />UPI payment QR</h2>
              <Toggle label="Print UPI QR on bills" checked={draft.showUpiQr} onChange={(v) => set('showUpiQr', v)} />
            </div>
            <p className="mt-1 text-[12.5px] text-text-muted">The customer scans it and the bill amount is already filled in their UPI app. Not printed on card payments.</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Shop UPI ID" required={draft.showUpiQr}>
                <input className="field" value={draft.upiId} onChange={(e) => set('upiId', e.target.value.replace(/\s/g, ''))} placeholder="e.g. skymobiles@okaxis" aria-invalid={!!errors.upiId} />
                {err('upiId')}
              </FormField>
              <FormField label="Name shown in UPI app">
                <input className="field" value={draft.upiName} onChange={(e) => set('upiName', e.target.value)} placeholder={brand.name} />
              </FormField>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold">Terms, thank-you note and signature</h2>
            <div className="mt-3 space-y-3">
              <FormField label="Terms (one per line)">
                <textarea className="field min-h-[84px] py-2" value={draft.terms} onChange={(e) => set('terms', e.target.value)} />
              </FormField>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Thank-you note"><input className="field" value={draft.thanks} onChange={(e) => set('thanks', e.target.value)} /></FormField>
                <FormField label="Authorised signatory (A4 only)"><input className="field" value={draft.signatory} onChange={(e) => set('signatory', e.target.value)} placeholder="e.g. Nishu Saxena" /></FormField>
              </div>
            </div>
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            <Button icon={<Save className="h-4 w-4" />} onClick={save} disabled={!dirty}>{dirty ? 'Save bill setup' : 'Saved'}</Button>
            <Button variant="ghost" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>Reset to default</Button>
            {dirty && <span className="text-[12.5px] font-medium text-warning">Unsaved changes</span>}
          </div>
        </div>

        <div className="min-w-0">
          <Card className="p-4 sm:p-5 xl:sticky xl:top-20">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">Live preview</h2>
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[12px] font-medium text-text-muted">{billSizes.find((s) => s.value === draft.size)?.label} · sample bill</span>
            </div>
            <div className={cn('rounded-xl bg-surface-muted p-3 sm:p-4', draft.size === 'A4' && 'bg-surface')}>
              <TaxInvoice data={sampleBill(previewId)} settings={draft} />
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
