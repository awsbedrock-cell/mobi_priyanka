import { Info, Lock, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField, Toggle } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { cn } from '../../lib/utils'
import { channelById, channels, REGISTERED_MOBILE_MASKED, type ChannelId } from '../../marketplace/channels'
import { mpCategories, type ChannelSettings } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { accountTone, ChannelMark, DemoTag, dt, PortalButton, relTime, syncTone } from '../../marketplace/ui'

type Section = 'general' | 'account' | 'api' | 'pricing' | 'inventory' | 'categories' | 'sync' | 'logs'
const sections: Array<{ value: Section; label: string }> = [
  { value: 'general', label: 'General' }, { value: 'account', label: 'Account Information' }, { value: 'api', label: 'API Settings' }, { value: 'pricing', label: 'Pricing Rules' },
  { value: 'inventory', label: 'Inventory Rules' }, { value: 'categories', label: 'Category Mapping' }, { value: 'sync', label: 'Sync & Automation' }, { value: 'logs', label: 'Activity Logs' },
]

export default function MpSettings() {
  const { id = 'amazon' } = useParams()
  const ch = (channels.some((c) => c.id === id) ? id : 'amazon') as ChannelId
  const navigate = useNavigate()
  const notify = useToast()
  const { settings, saveSettings, accounts, logs, products } = useMarketplace()
  const [section, setSection] = useState<Section>('general')
  const [d, setD] = useState<ChannelSettings>(settings[ch])
  useEffect(() => setD(settings[ch]), [ch, settings])
  const c = channelById(ch)
  const a = accounts.find((x) => x.channel === ch)!
  const set = <K extends keyof ChannelSettings>(k: K, v: ChannelSettings[K]) => setD((x) => ({ ...x, [k]: v }))
  const dirty = JSON.stringify(d) !== JSON.stringify(settings[ch])
  const num = (k: keyof ChannelSettings, label: string, hint?: string, step = 1) => (
    <FormField label={label}>
      <input type="number" step={step} className="field" value={Number(d[k])} onChange={(e) => set(k, Number(e.target.value) as never)} />
      {hint && <span className="mt-1 block text-[12px] text-text-muted">{hint}</span>}
    </FormField>
  )
  const sample = products.find((p) => p.listings[ch]) ?? products[0]
  const rulePrice = (() => { let v = Math.round(sample.price * (1 + d.markupPct / 100)); if (d.roundTo9) v = Math.ceil(v / 10) * 10 - 1; return Math.min(v, sample.mrp) })()

  return (
    <div className="space-y-4">
      <PageHeader title="Platform Settings" subtitle="Rules MOBI follows for each platform: pricing, stock, categories, content and automation." actions={<DemoTag />} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Card className="no-scrollbar flex gap-1 overflow-x-auto p-2 lg:flex-col">
          {channels.map((x) => (
            <button key={x.id} type="button" onClick={() => navigate(`/ecommerce/settings/${x.id}`)} className={cn('flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium', x.id === ch ? 'bg-primary-soft text-primary' : 'text-text-muted hover:bg-surface-muted hover:text-text')}>
              <ChannelMark id={x.id} size="xs" /><span>{x.name}</span>{!x.core && <span className="text-[10.5px] text-text-subtle">optional</span>}
            </button>
          ))}
        </Card>

        <Card className="min-w-0 p-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
            <ChannelMark id={ch} size="md" />
            <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">{c.portal}</p><p className="text-[12.5px] text-text-muted">{a.sellerName} · {a.lastConnection ? `last sync ${relTime(a.lastConnection)}` : 'never synced'}</p></div>
            <Badge tone={accountTone[a.status]}>{a.status}</Badge>
          </div>
          <div className="border-b border-border px-3"><Tabs items={sections} value={section} onChange={setSection} /></div>

          <div className="p-5">
            {section === 'general' && (
              <div className="grid grid-cols-1 max-w-2xl gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Toggle checked={d.enabled} onChange={(v) => set('enabled', v)} label={`Sell on ${c.name} through MOBI`} /></div>
                <FormField label="Store display name"><input className="field" value={d.displayName} onChange={(e) => set('displayName', e.target.value)} /></FormField>
                {num('handlingDays', 'Handling time (days)', 'Days to pack and hand over an order.')}
                <div className="sm:col-span-2"><Toggle checked={d.importOrders} onChange={(v) => set('importOrders', v)} label="Import new orders into the MOBI Order Hub" /></div>
              </div>
            )}

            {section === 'account' && (
              <div className="max-w-2xl space-y-4">
                <dl className="divide-y divide-border rounded-xl border border-border text-[13px]">
                  {([['Portal', c.portal], ['Registered mobile', REGISTERED_MOBILE_MASKED], ['Password', 'Not stored in MOBI'], ['Seller ID', a.sellerId], ['Business name', a.sellerName], ['GSTIN', a.gstin], ['Pickup address', a.pickup], ['Status', a.status]] as Array<[string, string]>).map(([k, v]) => <div key={k} className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-[170px_minmax(0,1fr)]"><dt className="text-text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
                </dl>
                <div className="flex flex-wrap gap-2"><PortalButton id={ch} size="md" /><Link to="/ecommerce" className="inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium text-primary hover:bg-primary-soft">Manage connection</Link></div>
              </div>
            )}

            {section === 'api' && (
              <div className="max-w-2xl space-y-4">
                <div className="flex items-center gap-2"><span className="text-[13px] text-text-muted">API connection:</span><Badge tone={a.status === 'Demo Connected' ? 'success' : 'neutral'}>{a.status === 'Demo Connected' ? 'Demo API Connection' : 'Not Configured'}</Badge></div>
                <div className="rounded-xl border border-border p-4 text-[13px]">
                  <p className="font-semibold">How {c.name} will connect</p>
                  <p className="mt-1 text-text-muted">{c.integration}</p>
                  <ul className="mt-3 space-y-1.5">
                    {['Seller signs in on the marketplace and approves MOBI.', 'Access tokens are stored encrypted on the MOBI server (FastAPI + PostgreSQL), never in the browser.', 'Background jobs sync listings, stock, prices and orders, with retries and logs.', 'Eligibility, permissions and approval are confirmed with the marketplace before go-live.'].map((t) => <li key={t} className="flex gap-2"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />{t}</li>)}
                  </ul>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {['Client / application ID', 'Refresh token'].map((f) => <FormField key={f} label={f}><input className="field" disabled value="" placeholder="Set on the MOBI server after approval" /></FormField>)}
                </div>
                <p className="flex items-start gap-2 text-[12.5px] text-text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0" />No API keys exist in this demo, and none can be entered here.</p>
              </div>
            )}

            {section === 'pricing' && (
              <div className="grid grid-cols-1 max-w-2xl gap-4 sm:grid-cols-2">
                {num('markupPct', 'Price adjustment vs base (%)', 'e.g. +2 to cover higher fees, −1 to stay competitive.', 0.5)}
                {num('minMarginPct', 'Minimum margin after fees (%)', 'Price changes below this are blocked.', 0.5)}
                <div className="sm:col-span-2"><Toggle checked={d.roundTo9} onChange={(v) => set('roundTo9', v)} label="Round prices to end in 9 (₹1,299 instead of ₹1,302)" /></div>
                <div className="rounded-xl bg-surface-muted p-3 text-[13px] sm:col-span-2">Example: <b>{sample.name}</b> base ₹{sample.price.toLocaleString('en-IN')} → <b>₹{rulePrice.toLocaleString('en-IN')}</b> on {c.name} (never above MRP ₹{sample.mrp.toLocaleString('en-IN')}).</div>
              </div>
            )}

            {section === 'inventory' && (
              <div className="grid grid-cols-1 max-w-2xl gap-4 sm:grid-cols-2">
                {num('bufferStock', 'Safety buffer (units held back)', 'Protects against overselling between syncs.')}
                {num('maxQty', 'Maximum quantity shown', 'Caps the quantity sent to the marketplace.')}
                <div className="sm:col-span-2"><Toggle checked={d.autoSyncStock} onChange={(v) => set('autoSyncStock', v)} label="Pause the listing automatically when MOBI stock reaches zero" /></div>
              </div>
            )}

            {section === 'categories' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead className="text-left text-[11.5px] uppercase tracking-wide text-text-muted"><tr><th className="py-2">MOBI category</th><th className="py-2">{c.name} category</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {mpCategories.map((cat) => (
                      <tr key={cat}><td className="py-2 font-medium">{cat}</td><td className="py-2"><input className="field h-8" placeholder="Not sold here" value={d.categoryMap[cat] ?? ''} onChange={(e) => set('categoryMap', { ...d.categoryMap, [cat]: e.target.value || undefined })} /></td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-[12px] text-text-muted">Sample category paths. In the live app these are picked from {c.name}'s category tree via its API.</p>
              </div>
            )}

            {section === 'sync' && (
              <div className="grid grid-cols-1 max-w-2xl gap-4 sm:grid-cols-2">
                <FormField label="Sync every"><select className="field" value={d.syncMinutes} onChange={(e) => set('syncMinutes', Number(e.target.value))}>{[5, 15, 30, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></FormField>
                <div />
                <div className="sm:col-span-2 space-y-3">
                  <Toggle checked={d.autoSyncStock} onChange={(v) => set('autoSyncStock', v)} label="Push stock changes automatically" />
                  <Toggle checked={d.autoSyncPrice} onChange={(v) => set('autoSyncPrice', v)} label="Push price changes automatically" />
                  <Toggle checked={d.importOrders} onChange={(v) => set('importOrders', v)} label="Import new orders" />
                </div>
                <p className="text-[12.5px] text-text-muted sm:col-span-2">In this demo, sync only runs when you press "Run demo sync" on Inventory & Sync.</p>
              </div>
            )}

            {section === 'logs' && (
              <ul className="divide-y divide-border">
                {logs.filter((l) => l.channel === ch).slice(0, 20).map((l) => (
                  <li key={l.id} className="flex items-start gap-3 py-2.5 text-[13px]"><Badge tone={syncTone[l.status]}>{l.status}</Badge><span className="min-w-0 flex-1"><span className="font-medium">{l.activity}</span><span className="block text-[12px] text-text-muted">{l.description}</span></span><span className="shrink-0 text-[11.5px] text-text-subtle">{dt(l.at)}</span></li>
                ))}
                {!logs.some((l) => l.channel === ch) && <li className="py-6 text-center text-text-muted">No activity for {c.name} yet.</li>}
              </ul>
            )}
          </div>
          {!['account', 'api', 'logs'].includes(section) && (
            <div className="flex justify-end gap-2 border-t border-border p-4">
              <Button variant="outline" disabled={!dirty} onClick={() => setD(settings[ch])}>Discard</Button>
              <Button icon={<Save className="h-4 w-4" />} disabled={!dirty} onClick={() => { saveSettings(ch, d); notify(`${c.name} settings saved (demo)`) }}>Save settings</Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
