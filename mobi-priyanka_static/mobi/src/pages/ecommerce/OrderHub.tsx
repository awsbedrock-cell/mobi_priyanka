import { Inbox, IndianRupee, PackageX, RefreshCcw, Truck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { OrderDetailsModal, orderTones } from '../../components/ecommerce/OrderDetailsModal'
import { PlatformLogo, PlatformName } from '../../components/ecommerce/PlatformLogo'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Checkbox, SearchInput } from '../../components/ui/Field'
import { PageHeader, StatCard, Toolbar } from '../../components/ui/Misc'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { useStore } from '../../context/StoreContext'
import type { OrderStatus, PlatformId, PlatformOrder } from '../../data/types'
import { cn, formatCurrency, formatDate } from '../../lib/utils'

type View = 'To ship' | 'Shipped' | 'Delivered' | 'Cancelled' | 'All'
const views: View[] = ['To ship', 'Shipped', 'Delivered', 'Cancelled', 'All']
const statusOf: Record<Exclude<View, 'All'>, OrderStatus> = { 'To ship': 'Processing', Shipped: 'Shipped', Delivered: 'Delivered', Cancelled: 'Cancelled' }

/**
 * Order inbox for orders held in the shop store. Used as Online Store → Website Orders (lockChannel="store");
 * marketplace orders are tracked in Marketplace Hub → Order Tracking.
 */
export default function OrderHub({ lockChannel }: { lockChannel?: PlatformId } = {}) {
  const { orders: allOrders, platforms, products, updateOrderStatus, syncPlatform, live } = useStore()
  const orders = useMemo(() => (lockChannel ? allOrders.filter((order) => order.platform === lockChannel) : allOrders), [allOrders, lockChannel])
  const notify = useToast()
  const [view, setView] = useState<View>('To ship')
  const [channel, setChannel] = useState<PlatformId | 'all'>(lockChannel ?? 'all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [open, setOpen] = useState<PlatformOrder | null>(null)

  const connected = platforms.filter((platform) => platform.connected)
  const toShip = orders.filter((order) => order.status === 'Processing')
  const revenue = orders.reduce((sum, order) => sum + (order.status === 'Cancelled' ? 0 : order.amount), 0)

  /** Can every line of this order be filled from the shared shop stock? */
  const shortOf = (order: PlatformOrder) =>
    order.lines.filter((line) => {
      const product = products.find((item) => item.id === line.productId)
      return !product || product.stock < line.qty
    })

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return orders.filter(
      (order) =>
        (view === 'All' || order.status === statusOf[view]) &&
        (channel === 'all' || order.platform === channel) &&
        (!term || [order.id, order.customer, ...order.lines.map((line) => line.name)].some((field) => field.toLowerCase().includes(term))),
    )
  }, [orders, view, channel, query])

  const countFor = (item: View) => orders.filter((order) => (item === 'All' || order.status === statusOf[item]) && (channel === 'all' || order.platform === channel)).length
  const shippable = rows.filter((order) => order.status === 'Processing')
  const picked = selected.filter((id) => shippable.some((order) => order.id === id))

  const shipSelected = () => {
    const blocked = picked.filter((id) => shortOf(orders.find((order) => order.id === id)!).length > 0)
    const ready = picked.filter((id) => !blocked.includes(id))
    if (ready.length) {
      updateOrderStatus(ready, 'Shipped')
      notify(`${ready.length} order${ready.length > 1 ? 's' : ''} marked packed and handed to courier`)
    }
    if (blocked.length) notify(`${blocked.length} order${blocked.length > 1 ? 's are' : ' is'} short on stock and stayed in To ship`, 'error')
    setSelected([])
  }

  const syncAll = () => {
    connected.forEach((platform) => syncPlatform(platform.id))
    if (!live) notify(`Demo: sample orders refreshed for ${connected.length} channel${connected.length === 1 ? '' : 's'}`)
  }

  const columns: Column<PlatformOrder>[] = [
    ...(view === 'To ship'
      ? [
          {
            key: 'select',
            header: <Checkbox label="Select all orders to ship" checked={shippable.length > 0 && picked.length === shippable.length} onChange={(on) => setSelected(on ? shippable.map((order) => order.id) : [])} />,
            mobile: 'hidden' as const,
            render: (order: PlatformOrder) => (
              <span onClick={(event) => event.stopPropagation()}>
                <Checkbox label={`Select ${order.id}`} checked={selected.includes(order.id)} onChange={(on) => setSelected((list) => (on ? [...list, order.id] : list.filter((id) => id !== order.id)))} />
              </span>
            ),
          },
        ]
      : []),
    { key: 'id', header: 'Order', mobile: 'title', render: (order) => <span className="font-semibold text-primary">#{order.id}</span> },
    { key: 'channel', header: 'Channel', render: (order) => <PlatformName id={order.platform} /> },
    { key: 'customer', header: 'Customer', render: (order) => order.customer },
    { key: 'items', header: 'Items', render: (order) => <span className="text-text-muted">{order.lines.map((line) => `${line.name}${line.qty > 1 ? ` ×${line.qty}` : ''}`).join(', ')}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (order) => <span className="font-bold">{formatCurrency(order.amount)}</span> },
    { key: 'date', header: 'Ordered', render: (order) => formatDate(order.date) },
    {
      key: 'stock',
      header: 'Stock',
      mobile: 'aside',
      render: (order) =>
        order.status !== 'Processing' ? (
          <Badge tone={orderTones[order.status]}>{order.status}</Badge>
        ) : shortOf(order).length ? (
          <Badge tone="error">Short</Badge>
        ) : (
          <Badge tone="success">Ready</Badge>
        ),
    },
  ]

  return (
    <>
      <PageHeader
        title={lockChannel ? 'Website Orders' : 'Order Hub'}
        subtitle={lockChannel ? 'Orders placed on your own Online Store website — pack, hand over and track them here. Marketplace orders are in Marketplace Hub.' : 'Orders from every channel in one inbox, filled from one shop stock.'}
        crumbs={lockChannel ? [{ label: 'Online Store', to: '/online-store' }, { label: 'Website Orders' }] : undefined}
        actions={lockChannel ? undefined : (
          <Button variant="outline" icon={<RefreshCcw className="h-4 w-4" />} onClick={syncAll}>
            Sync all channels
          </Button>
        )}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="To ship" value={toShip.length} icon={<Inbox className="h-5 w-5" />} tone="warning" />
        <StatCard label="Short on stock" value={toShip.filter((order) => shortOf(order).length).length} icon={<PackageX className="h-5 w-5" />} tone="error" />
        <StatCard label="In transit" value={orders.filter((order) => order.status === 'Shipped').length} icon={<Truck className="h-5 w-5" />} tone="info" />
        <StatCard label="Order value (excl. cancelled)" value={formatCurrency(revenue)} icon={<IndianRupee className="h-5 w-5" />} tone="success" />
      </div>

      <div className={cn('no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1', lockChannel && 'hidden')}>
        <button
          type="button"
          onClick={() => setChannel('all')}
          className={cn('flex shrink-0 items-center gap-2 rounded-card border px-3 py-2 text-left transition-colors', channel === 'all' ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:border-primary/60')}
        >
          <span className="text-sm font-bold">All channels</span>
          <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold">{toShip.length} to ship</span>
        </button>
        {orders.some((order) => order.platform === 'store') && (
          <button
            type="button"
            onClick={() => setChannel('store')}
            className={cn('flex shrink-0 items-center gap-2 rounded-card border px-3 py-2 text-left transition-colors', channel === 'store' ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:border-primary/60')}
          >
            <PlatformLogo id="store" />
            <span className="text-sm font-semibold">Own Store</span>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold">{toShip.filter((order) => order.platform === 'store').length} to ship</span>
          </button>
        )}
        {platforms.map((platform) => {
          const own = toShip.filter((order) => order.platform === platform.id).length
          return (
            <button
              key={platform.id}
              type="button"
              onClick={() => setChannel(platform.id)}
              className={cn('flex shrink-0 items-center gap-2 rounded-card border px-3 py-2 text-left transition-colors', channel === platform.id ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:border-primary/60', !platform.connected && 'opacity-60')}
            >
              <PlatformLogo id={platform.id} />
              <span className="text-sm font-semibold">{platform.name}</span>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold">{platform.connected ? `${own} to ship` : 'Off'}</span>
            </button>
          )
        })}
      </div>

      <Card>
        <Toolbar className="sm:justify-between">
          <Tabs items={views.map((item) => ({ value: item, label: `${item} (${countFor(item)})` }))} value={view} onChange={(next) => { setView(next); setSelected([]) }} />
          <SearchInput className="sm:w-64" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Order, customer or product…" aria-label="Search orders" />
        </Toolbar>
        {view === 'To ship' && (
          <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-text-muted">{picked.length ? `${picked.length} selected` : 'Select orders to pack and hand to the courier.'}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={shippable.length === 0} onClick={() => setSelected(picked.length === shippable.length ? [] : shippable.map((order) => order.id))}>
                {picked.length === shippable.length && shippable.length > 0 ? 'Clear' : 'Select all'}
              </Button>
              <Button size="sm" icon={<Truck className="h-4 w-4" />} disabled={picked.length === 0} onClick={shipSelected}>
                Mark packed & shipped
              </Button>
            </div>
          </div>
        )}
        <DataTable columns={columns} rows={rows} rowKey={(order) => order.id} onRowClick={setOpen} empty={view === 'To ship' ? 'Nothing waiting to ship.' : 'No orders here.'} />
      </Card>

      {open && <OrderDetailsModal order={open} onClose={() => setOpen(null)} />}
    </>
  )
}
