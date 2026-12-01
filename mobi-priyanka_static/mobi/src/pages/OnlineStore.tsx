import { ExternalLink, Globe, IndianRupee, ShoppingBag, Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useBrand } from '../branding/BrandProvider'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { FormField, Toggle } from '../components/ui/Field'
import { PageHeader, StatCard } from '../components/ui/Misc'
import { useStore } from '../context/StoreContext'
import { formatCurrency, formatDate } from '../lib/utils'
import { useStorefrontSettings } from '../storefront/settings'

export default function OnlineStore() {
  const { orders, products } = useStore()
  const { brand, store } = useBrand()
  const [settings, setSettings] = useStorefrontSettings()
  const own = orders.filter((order) => order.platform === 'store')
  const live = products.filter((product) => product.stock - product.reserved > 0)
  const set = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) => setSettings((current) => ({ ...current, [key]: value }))

  const toggles: Array<[keyof typeof settings, string, string]> = [
    ['pickup', 'Store pickup', 'Customer collects from the shop'],
    ['delivery', 'Home delivery', 'You deliver to the customer'],
    ['payAtStore', 'Pay at store', 'For pickup orders'],
    ['cod', 'Cash on delivery', 'Collect cash at the door'],
    ['upi', 'UPI on delivery', 'Customer scans your UPI QR'],
  ]

  return (
    <>
      <PageHeader
        title="Online Store"
        subtitle={`${brand.name} · ${store.name} online: customers browse your stock and order for pickup or delivery.`}
        actions={
          <Link to="/storefront">
            <Button icon={<ExternalLink className="h-4 w-4" />}>Open my store</Button>
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Store status" value={settings.open ? 'Open' : 'Closed'} icon={<Globe className="h-5 w-5" />} tone={settings.open ? 'success' : 'error'} />
        <StatCard label="Products showing" value={live.length} icon={<Store className="h-5 w-5" />} tone="info" />
        <StatCard label="Online orders" value={own.length} icon={<ShoppingBag className="h-5 w-5" />} tone="warning" />
        <StatCard label="Online sales" value={formatCurrency(own.reduce((sum, order) => sum + (order.status === 'Cancelled' ? 0 : order.amount), 0))} icon={<IndianRupee className="h-5 w-5" />} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader title="Store settings" subtitle="Products, prices and stock come from your shop. Changes show on the store right away." />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4 rounded-control bg-surface-muted p-3">
              <div>
                <p className="font-semibold">Accept online orders</p>
                <p className="text-xs text-text-muted">Turn off to show the store as closed.</p>
              </div>
              <Toggle label="Accept online orders" checked={settings.open} onChange={(value) => set('open', value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="WhatsApp number for orders">
                <input id="sf-whatsapp" className="field" inputMode="tel" value={settings.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
              </FormField>
              <FormField label="Opening hours">
                <input id="sf-hours" className="field" value={settings.hours} onChange={(e) => set('hours', e.target.value)} />
              </FormField>
              <FormField label="Delivery fee (₹)">
                <input id="sf-fee" type="number" min={0} className="field" value={settings.deliveryFee} onChange={(e) => set('deliveryFee', Math.max(0, Number(e.target.value) || 0))} />
              </FormField>
              <FormField label="Free delivery above (₹)">
                <input id="sf-free" type="number" min={0} className="field" value={settings.freeDeliveryAbove} onChange={(e) => set('freeDeliveryAbove', Math.max(0, Number(e.target.value) || 0))} />
              </FormField>
              <FormField label="Note for customers" className="sm:col-span-2">
                <input id="sf-note" className="field" value={settings.note} onChange={(e) => set('note', e.target.value)} />
              </FormField>
            </div>
            <ul className="divide-y divide-border rounded-control border border-border">
              {toggles.map(([key, title, hint]) => (
                <li key={key} className="flex items-center justify-between gap-4 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="text-xs text-text-muted">{hint}</p>
                  </div>
                  <Toggle label={title} checked={Boolean(settings[key])} onChange={(value) => set(key, value as never)} />
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="self-start">
          <CardHeader title="Recent online orders" subtitle="Pack and track them in Website Orders." action={<Link to="/online-store/orders" className="text-[12.5px] font-semibold text-primary hover:underline">Website Orders</Link>} />
          {own.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-text-muted">No online orders yet. Open your store and place a test order.</p>
          ) : (
            <ul className="divide-y divide-border">
              {own.slice(0, 8).map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <p className="font-semibold text-primary">#{order.id}</p>
                    <p className="truncate text-xs text-text-muted">{order.customer} · {order.delivery} · {formatDate(order.date)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(order.amount)}</p>
                    <Badge tone={order.status === 'Processing' ? 'warning' : order.status === 'Cancelled' ? 'error' : 'success'}>{order.status === 'Processing' ? 'New' : order.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
