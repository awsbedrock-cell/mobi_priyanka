import { BadgeCheck, CalendarClock, FlaskConical, IndianRupee, MapPin, Star, Store } from 'lucide-react'
import { sellerAccounts, type SellerAccount } from '../../data/sellerAccounts'
import type { Platform } from '../../data/types'
import { cn, formatCurrency, formatDate } from '../../lib/utils'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'

const healthTone = { Healthy: 'success', 'At risk': 'warning', 'Needs attention': 'error' } as const

/** Targets the marketplaces publish for sellers; above these the metric turns amber. */
const limits = { orderDefectRate: 1, lateDispatchRate: 4, cancellationRate: 2.5, returnRate: 10 }

function Metric({ label, value, limit }: { label: string; value: number; limit: number }) {
  const bad = value > limit
  return (
    <div className="rounded-lg border border-border p-2.5">
      <p className="text-[11.5px] text-text-muted">{label}</p>
      <p className={cn('mt-0.5 text-[16px] font-semibold tabular-nums', bad ? 'text-warning' : 'text-text')}>{value.toFixed(1)}%</p>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-bg-subtle"><div className={cn('h-full rounded-full', bad ? 'bg-warning' : 'bg-success')} style={{ width: `${Math.min(100, (value / (limit * 1.5)) * 100)}%` }} /></div>
      <p className="mt-1 text-[10.5px] text-text-subtle">Target under {limit}%</p>
    </div>
  )
}

export const sellerAccountFor = (platform: Pick<Platform, 'id'>): SellerAccount | undefined => sellerAccounts[platform.id]

/** The demo seller account for one marketplace: identity, health and payouts. */
export function SellerAccountCard({ platform, compact }: { platform: Platform; compact?: boolean }) {
  const account = sellerAccountFor(platform)
  if (!account) return null
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] font-semibold"><Store className="h-4 w-4 text-primary" />{account.storeName} on {platform.name}</p>
          <p className="mt-0.5 font-mono text-[12px] text-text-muted">Seller ID {account.sellerId}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="warning" dot={false}><FlaskConical className="h-3 w-3" />Mock seller account</Badge>
          <Badge tone={platform.connected ? healthTone[account.accountHealth] : 'neutral'}>{platform.connected ? `Account ${account.accountHealth.toLowerCase()}` : 'Not linked'}</Badge>
        </div>
      </div>

      <div className={cn('grid grid-cols-1 gap-4 p-4 sm:p-5', !compact && 'lg:grid-cols-[1fr_1.2fr]')}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[12.5px]">
          <dt className="text-text-muted">Business</dt><dd className="font-medium">{account.legalName}</dd>
          <dt className="text-text-muted">GSTIN</dt><dd className="font-mono">{account.gstin} <span className="font-sans text-text-subtle">(sample)</span></dd>
          <dt className="text-text-muted">Pickup</dt><dd className="flex gap-1"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-subtle" />{account.pickupAddress}</dd>
          <dt className="text-text-muted">Fulfilment</dt><dd>{account.fulfilment}</dd>
          <dt className="text-text-muted">Seller since</dt><dd>{formatDate(account.since)}</dd>
          <dt className="text-text-muted">Rating</dt><dd className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-accent text-accent" />{account.rating.toFixed(1)} <span className="text-text-subtle">({account.ratingCount.toLocaleString('en-IN')} ratings)</span></dd>
          <dt className="text-text-muted">Commission</dt><dd>{account.commission}</dd>
          <dt className="text-text-muted">Approved for</dt>
          <dd className="flex flex-wrap gap-1">{account.approvedCategories.map((c) => <span key={c} className="inline-flex items-center gap-1 rounded-md bg-bg-subtle px-1.5 py-0.5 text-[11.5px]"><BadgeCheck className="h-3 w-3 text-success" />{c}</span>)}</dd>
        </dl>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="Order defects" value={account.orderDefectRate} limit={limits.orderDefectRate} />
            <Metric label="Late dispatch" value={account.lateDispatchRate} limit={limits.lateDispatchRate} />
            <Metric label="Cancellations" value={account.cancellationRate} limit={limits.cancellationRate} />
            <Metric label="Returns" value={account.returnRate} limit={limits.returnRate} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg bg-surface-muted p-3">
              <IndianRupee className="h-4 w-4 shrink-0 text-success" />
              <div className="text-[12.5px]"><p className="text-text-muted">Last payout · {formatDate(account.lastPayout.date)}</p><p className="text-[15px] font-semibold tabular-nums">{formatCurrency(account.lastPayout.amount)}</p></div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-primary-soft p-3">
              <CalendarClock className="h-4 w-4 shrink-0 text-primary" />
              <div className="text-[12.5px]"><p className="text-text-muted">Next payout · {formatDate(account.nextPayout.date)} · {account.payoutCycle.toLowerCase()}</p><p className="text-[15px] font-semibold tabular-nums">{formatCurrency(account.nextPayout.amount)}</p></div>
            </div>
          </div>
          <p className="text-[11.5px] text-text-subtle">Sample seller account for the demo. Seller ID, GSTIN, ratings and payouts are invented; nothing is linked to a real {platform.name} account.</p>
        </div>
      </div>
    </Card>
  )
}
