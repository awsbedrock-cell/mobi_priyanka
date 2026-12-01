import { ArrowRight, KeyRound, Link2, ListChecks, Lock, Phone, PlugZap, Settings, ShieldCheck, Unlink, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/Misc'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../components/ui/Toast'
import { channelById, channels, REGISTERED_MOBILE_MASKED, type ChannelId } from '../../marketplace/channels'
import type { AccountStatus } from '../../marketplace/seed'
import { useMarketplace } from '../../marketplace/store'
import { InfoTip } from '../../marketplace/modules'
import { useStore } from '../../context/StoreContext'
import { accountTone, ChannelMark, DemoTag, dt, PortalButton, relTime } from '../../marketplace/ui'

const legend: Array<[AccountStatus, string]> = [
  ['Not Connected', 'No link between MOBI and this seller account.'],
  ['Demo Connected', 'Simulated link for this preview. Nothing real is connected.'],
  ['Authorization Pending', 'Waiting for the seller to approve access on the marketplace.'],
  ['Connected', 'Only after real, official authorisation — not used in this demo.'],
  ['Connection Error', 'Authorisation expired or was revoked — reconnect needed.'],
]

export default function MpAccounts() {
  const { accounts, products, logs, setAccountStatus } = useMarketplace()
  const { live } = useStore()
  const notify = useToast()
  const [connect, setConnect] = useState<ChannelId | null>(null)
  const [details, setDetails] = useState<ChannelId | null>(null)
  const [showOptional, setShowOptional] = useState(false)
  const list = channels.filter((c) => c.core || showOptional)

  return (
    <div className="space-y-4">
      <PageHeader title="Platforms & Connections" subtitle="Step 2 of the workflow: connect each seller account, then manage that platform's listings, prices, stock rules and settings from its card." actions={<>
        <DemoTag />
        <Link to="/ecommerce/prepare" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13.5px] font-semibold text-white hover:bg-primary/90"><Wand2 className="h-4 w-4" />Prepare a listing</Link>
      </>} />

      {live && (
        <Card className="flex flex-wrap items-center gap-3 border-success/30 bg-success-soft/40 p-4 text-[13px]">
          <PlugZap className="h-5 w-5 text-success" />
          <p className="min-w-0 flex-1"><b>MOBI backend is configured.</b> Real API connections (API keys, catalogue import, price and stock push) are managed on the live connection pages.</p>
          <Link to="/ecommerce/api" className="font-semibold text-primary hover:underline">Live API connections</Link>
        </Card>
      )}

      <Card className="flex flex-wrap items-center gap-4 p-4">
        <span className="grid grid-cols-1 h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary"><Phone className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-text-muted">Registered mobile (same for all four seller accounts)</p>
          <p className="text-[17px] font-semibold tracking-wide tabular-nums">{REGISTERED_MOBILE_MASKED}</p>
        </div>
        <div className="flex max-w-md items-start gap-2 rounded-lg bg-surface-muted p-3 text-[12.5px] text-text-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>MOBI never asks for, shows or saves seller passwords. Sign in on each marketplace's own page; real links use official authorisation (OAuth) after approval.</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {list.map((c) => {
          const a = accounts.find((x) => x.channel === c.id)!
          const counts = {
            live: products.filter((p) => p.listings[c.id]?.status === 'Demo Listed').length,
            review: products.filter((p) => p.listings[c.id]?.status === 'Ready for Review').length,
            draft: products.filter((p) => p.listings[c.id]?.status === 'Draft').length,
            rejected: products.filter((p) => p.listings[c.id]?.status === 'Rejected (Sample)').length,
          }
          const errors = logs.filter((l) => l.channel === c.id && l.status === 'Failed').length
          const connected = a.status === 'Demo Connected'
          return (
            <Card key={c.id} className="flex min-w-0 flex-col p-0">
              <div className="flex items-center gap-3 border-b border-border p-4">
                <ChannelMark id={c.id} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold">{c.portal}</p>
                  <p className="truncate text-[12.5px] text-text-muted">{c.name}{!c.core && ' · optional channel'}</p>
                </div>
                <Badge tone={accountTone[a.status]}>{a.status}</Badge>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 p-4 text-[13px]">
                <div><dt className="text-[11.5px] text-text-subtle">Registered mobile</dt><dd className="font-medium tabular-nums">{REGISTERED_MOBILE_MASKED}</dd></div>
                <div><dt className="text-[11.5px] text-text-subtle">Seller ID</dt><dd className="truncate font-mono text-[12px]">{a.sellerId}</dd></div>
                <div><dt className="text-[11.5px] text-text-subtle">Business name</dt><dd className="truncate font-medium">{a.sellerName}</dd></div>
                <div><dt className="text-[11.5px] text-text-subtle">GSTIN</dt><dd className="truncate font-mono text-[12px]">{a.gstin}</dd></div>
                <div><dt className="text-[11.5px] text-text-subtle">API integration</dt><dd className="font-medium">{connected ? 'Demo API connection' : 'Not configured'}</dd></div>
                <div><dt className="text-[11.5px] text-text-subtle">Last connection</dt><dd className="font-medium">{a.lastConnection ? relTime(a.lastConnection) : '—'}</dd></div>
                <div className="col-span-2"><dt className="text-[11.5px] text-text-subtle">Last event</dt><dd className="truncate">{a.lastEvent}</dd></div>
              </dl>
              {c.core && (
                <div className="mx-4 mb-4 rounded-xl border border-border p-3">
                  <p className="mb-2 flex items-center gap-1 text-[12px] font-semibold text-text-muted">{connected ? `Listings on ${c.name}` : `Sample listings — connect ${c.name} to publish`}<InfoTip text={connected ? 'Live = approved (demo). In review = waiting for marketplace approval. Rejected = needs fixing. Draft = prepared but not submitted.' : 'This account is not connected, so these are sample listings only. New listings can be prepared but cannot go live until the account is connected.'} /></p>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {([['Live', counts.live, 'text-success'], ['In review', counts.review, 'text-info'], ['Draft', counts.draft, 'text-text'], ['Rejected', counts.rejected, 'text-error']] as const).map(([k, v, t]) => (
                      <Link key={k} to={`/ecommerce/listings/${c.id}`} className="rounded-lg bg-surface-muted/70 px-1 py-1.5 hover:bg-surface-muted"><span className={`block text-[17px] font-semibold tabular-nums ${t}`}>{v}</span><span className="block text-[11px] text-text-muted">{k}</span></Link>
                    ))}
                  </div>
                  {errors > 0 && <Link to="/ecommerce/sync-logs" className="mt-2 block text-[12px] font-semibold text-error hover:underline">{errors} sync error{errors > 1 ? 's' : ''} to review →</Link>}
                </div>
              )}
              <div className="mt-auto flex flex-wrap gap-2 border-t border-border p-4">
                {a.status === 'Demo Connected' ? (
                  <Button size="sm" variant="outline" icon={<Unlink className="h-3.5 w-3.5" />} onClick={() => { setAccountStatus(c.id, 'Not Connected', `${c.name} demo connection removed.`); notify(`${c.name}: demo connection removed`) }}>Disconnect</Button>
                ) : (
                  <Button size="sm" icon={<Link2 className="h-3.5 w-3.5" />} onClick={() => setConnect(c.id)}>{a.status === 'Authorization Pending' ? 'Continue connection' : 'Connect Account'}</Button>
                )}
                <PortalButton id={c.id} />
                <Button size="sm" variant="ghost" icon={<KeyRound className="h-3.5 w-3.5" />} onClick={() => setDetails(c.id)}>Account details</Button>
                {c.core && <Link to={`/ecommerce/listings/${c.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-text-muted hover:bg-surface-muted hover:text-text"><ListChecks className="h-3.5 w-3.5" /> Listings</Link>}
                <Link to={`/ecommerce/settings/${c.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-text-muted hover:bg-surface-muted hover:text-text"><Settings className="h-3.5 w-3.5" /> Platform settings</Link>
              </div>
            </Card>
          )
        })}
      </div>
      <Button variant="ghost" size="sm" onClick={() => setShowOptional((v) => !v)}>{showOptional ? 'Hide optional channels (Myntra, Nykaa)' : 'Show optional channels (Myntra, Nykaa)'}</Button>

      <p className="flex items-center gap-1.5 text-[12.5px] text-text-muted">Want to see how these platforms are performing? <Link to="/marketplace" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">Open Marketplace Hub <ArrowRight className="h-3.5 w-3.5" /></Link></p>

      <Card className="p-4">
        <p className="mb-2 text-[13px] font-semibold">Connection statuses</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {legend.map(([s, text]) => <li key={s} className="flex items-start gap-2 text-[12.5px]"><Badge tone={accountTone[s]}>{s}</Badge><span className="text-text-muted">{text}</span></li>)}
        </ul>
      </Card>

      {connect && <ConnectModal id={connect} onClose={() => setConnect(null)} />}
      {details && <DetailsModal id={details} onClose={() => setDetails(null)} />}
    </div>
  )
}

function ConnectModal({ id, onClose }: { id: ChannelId; onClose: () => void }) {
  const { accounts, setAccountStatus } = useMarketplace()
  const notify = useToast()
  const c = channelById(id)
  const status = accounts.find((a) => a.channel === id)!.status
  const steps = [
    `Open ${c.portal} and sign in yourself with the registered mobile number.`,
    'Approve MOBI on the marketplace’s own consent screen (OAuth / app authorisation, where the marketplace supports it).',
    'The marketplace returns a secure token to the MOBI server — never to this browser.',
    'MOBI starts syncing listings, stock, prices and orders.',
  ]
  return (
    <Modal open onClose={onClose} title={`Connect ${c.name}`} size="md"
      footer={status === 'Authorization Pending' ? (
        <><Button variant="outline" onClick={() => { setAccountStatus(id, 'Not Connected', `${c.name} connection cancelled.`); onClose() }}>Cancel request</Button>
          <Button icon={<PlugZap className="h-4 w-4" />} onClick={() => { setAccountStatus(id, 'Demo Connected', `${c.name} demo connection added — simulated, no real authorisation.`); notify(`${c.name} is Demo Connected`); onClose() }}>Simulate approval (demo)</Button></>
      ) : (
        <><Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => { setAccountStatus(id, 'Authorization Pending', `${c.name} connection started — waiting for seller authorisation (demo).`); notify(`${c.name}: authorisation pending`) }}>Start connection (demo)</Button></>
      )}>
      <div className="space-y-4 text-[13.5px]">
        <div className="flex items-center gap-3"><ChannelMark id={id} size="md" /><div><p className="font-semibold">{c.portal}</p><p className="text-[12.5px] text-text-muted">{c.integration}</p></div></div>
        <ol className="space-y-2">
          {steps.map((s, i) => <li key={s} className="flex gap-2.5"><span className="grid grid-cols-1 h-5 w-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">{i + 1}</span><span>{s}</span></li>)}
        </ol>
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft p-3 text-[12.5px] text-warning"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />This is a static demo: no sign-in happens, no password is asked for and the status can only reach "Demo Connected", never "Connected".</div>
        <PortalButton id={id} size="md" label={`Open ${c.portal}`} />
      </div>
    </Modal>
  )
}

function DetailsModal({ id, onClose }: { id: ChannelId; onClose: () => void }) {
  const { accounts, logs } = useMarketplace()
  const c = channelById(id)
  const a = accounts.find((x) => x.channel === id)!
  const rows: Array<[string, string]> = [
    ['Portal', c.portal], ['Portal link', c.portalUrl], ['Registered mobile', REGISTERED_MOBILE_MASKED], ['Password', 'Not stored in MOBI — entered only on the marketplace’s own page'],
    ['Seller ID', a.sellerId], ['Business name', a.sellerName], ['GSTIN', a.gstin], ['Pickup address', a.pickup], ['Status', a.status], ['API integration', a.status === 'Demo Connected' ? 'Demo API connection (simulated)' : 'Not configured'],
    ['Last connection', a.lastConnection ? dt(a.lastConnection) : '—'], ['Future integration', c.integration],
  ]
  return (
    <Modal open onClose={onClose} title={`${c.name} account`} size="lg" footer={<><span className="mr-auto"><DemoTag /></span><PortalButton id={id} size="md" /><Button variant="outline" onClick={onClose}>Close</Button></>}>
      <dl className="divide-y divide-border text-[13px]">
        {rows.map(([k, v]) => <div key={k} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-[170px_minmax(0,1fr)]"><dt className="text-text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
      </dl>
      <p className="mb-2 mt-4 text-[13px] font-semibold">Recent account activity</p>
      <ul className="space-y-1.5 text-[12.5px]">
        {logs.filter((l) => l.channel === id).slice(0, 5).map((l) => <li key={l.id} className="flex justify-between gap-3"><span className="min-w-0 truncate">{l.activity} — <span className="text-text-muted">{l.description}</span></span><span className="shrink-0 text-text-subtle">{relTime(l.at)}</span></li>)}
      </ul>
    </Modal>
  )
}
