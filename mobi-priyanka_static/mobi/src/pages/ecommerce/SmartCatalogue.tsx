import { ArrowRight, CheckCircle2, Copy, Sparkles, Wand2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PlatformLogo } from '../../components/ecommerce/PlatformLogo'
import { ProductThumb } from '../../components/products/ProductThumb'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SearchInput } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/Misc'
import { useToast } from '../../components/ui/Toast'
import { useStore } from '../../context/StoreContext'
import { mapFields, marketplaceSchemas, type FieldStatus } from '../../data/marketplaceSchemas'
import type { PlatformId, Product } from '../../data/types'
import { appliedFor, generateContent, saveApplied, type CatalogueContent, type Tone } from '../../lib/smartCatalogue'
import { cn, formatCurrency } from '../../lib/utils'

const channels: PlatformId[] = ['amazon', 'flipkart', 'myntra', 'meesho', 'nykaa', 'blinkit']
type View = 'ai' | 'mapping' | 'mega' | 'json'

/** Mobi's own master attributes: one definition, mapped to every marketplace's field name. */
const master: Array<{ key: string; label: string; type: string }> = [
  { key: 'Title (AI)', label: 'title', type: 'text · AI' },
  { key: 'Brand', label: 'brand', type: 'text' },
  { key: 'Model', label: 'model_name', type: 'text' },
  { key: 'Specs · model no.', label: 'specs.model_number', type: 'text' },
  { key: 'SKU', label: 'sku', type: 'text' },
  { key: 'Barcode', label: 'barcode (EAN)', type: 'digits 8–14' },
  { key: 'Category', label: 'category', type: 'enum' },
  { key: 'Brand + category', label: 'brand + category', type: 'derived' },
  { key: 'Specs · colour', label: 'specs.color', type: 'text' },
  { key: 'Specs · storage', label: 'specs.storage', type: 'size' },
  { key: 'Specs · RAM', label: 'specs.ram', type: 'size' },
  { key: 'Specs · weight', label: 'specs.weight', type: 'grams' },
  { key: 'Key features (AI)', label: 'bullets[]', type: 'list · AI' },
  { key: 'Description (AI)', label: 'description', type: 'text · AI' },
  { key: 'Search keywords (AI)', label: 'keywords[]', type: 'list · AI' },
  { key: 'MRP', label: 'mrp', type: '₹' },
  { key: 'Price', label: 'price / channel price', type: '₹' },
  { key: 'Stock', label: 'stock − reserved', type: 'number' },
  { key: 'Dispatch time', label: 'dispatch_days', type: 'number' },
  { key: 'GST', label: 'gst_rate', type: '%' },
  { key: 'HSN', label: 'hsn', type: 'code' },
  { key: 'HSN + GST', label: 'hsn + gst_rate', type: 'derived' },
  { key: 'Specs · in the box', label: 'specs.in_the_box', type: 'text' },
  { key: 'Specs · warranty', label: 'specs.warranty', type: 'text' },
  { key: 'Origin', label: 'country_of_origin', type: 'enum' },
  { key: 'Photo', label: 'images[]', type: 'image' },
  { key: 'Seller account', label: 'seller account', type: 'from setup' },
  { key: 'Default', label: 'fixed default', type: 'constant' },
]

const statusTone: Record<FieldStatus, 'success' | 'primary' | 'error' | 'warning'> = {
  Mapped: 'success', 'AI-filled': 'primary', Missing: 'error', 'Too long': 'warning',
}

const steps = (name: string) => [
  'Reading product, stock, GST and photo data',
  `Loading the ${name} listing template`,
  'Writing title, bullets and keywords (Gemini · demo)',
  'Mapping values to marketplace field names',
  'Finding upsell bundle and upgrade',
]

export default function SmartCatalogue() {
  const { products, platforms } = useStore()
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [productId, setProductId] = useState(products[0]?.id)
  const [channel, setChannel] = useState<PlatformId>('amazon')
  const [tone, setTone] = useState<Tone>('Premium')
  const [view, setView] = useState<View>('ai')
  const [content, setContent] = useState<CatalogueContent | undefined>()
  const [running, setRunning] = useState(-1)

  const product = products.find((p) => p.id === productId) ?? products[0]
  const platform = platforms.find((p) => p.id === channel)
  const list = products.filter((p) => `${p.brand} ${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()))

  useEffect(() => { setContent(product ? appliedFor(product.id, channel) : undefined); setRunning(-1) }, [product?.id, channel])

  const fields = useMemo(() => (product ? mapFields(product, channel, content) : []), [product, channel, content])
  const counts = fields.reduce<Record<string, number>>((a, f) => ({ ...a, [f.status]: (a[f.status] ?? 0) + 1 }), {})

  function generate() {
    if (!product) return
    setRunning(0)
    const n = steps('').length
    for (let i = 1; i <= n; i++) {
      window.setTimeout(() => {
        if (i < n) setRunning(i)
        else { setRunning(-1); setContent(generateContent(product, channel, tone, products)) }
      }, i * 450)
    }
  }

  function apply() {
    if (!content) return
    saveApplied(content)
    notify(`Demo: AI content saved for ${product?.name} on ${platform?.name}. Open Listing Preview to see it.`)
  }

  if (!product) return null
  const byId = (id: string) => products.find((p) => p.id === id)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Content & Mapping"
        subtitle="Smart Catalogue: write each platform's title, description and bullet points, choose images and category, and map MOBI fields to each platform's listing template — with upsell."
        actions={<Badge tone="primary"><Sparkles className="mr-1 inline h-3.5 w-3.5" />AI demo</Badge>}
      />
      <div className="rounded-xl border border-primary/30 bg-primary-soft px-4 py-2.5 text-sm text-text">
        <b>Demo:</b> content is generated from templates in your browser. In the live app this calls Google Gemini through the Mobi server, so the API key never sits in the browser. Field names follow each marketplace's listing template (simplified).
      </div>

      <div className={cn('grid grid-cols-1 gap-4', view !== 'mega' && 'lg:grid-cols-[280px_minmax(0,1fr)]')}>
        <Card className={cn('min-w-0 p-3', view === 'mega' && 'hidden')}>
          <SearchInput placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="mt-2 flex max-h-[520px] gap-2 overflow-auto lg:flex-col">
            {list.map((p) => (
              <button
                key={p.id}
                onClick={() => setProductId(p.id)}
                className={cn('flex min-w-[200px] items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-sm transition lg:min-w-0',
                  p.id === product.id ? 'border-primary bg-primary-soft' : 'border-transparent hover:bg-surface-muted')}
              >
                <ProductThumb category={p.category} image={p.image} brand={p.brand} size="md" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block text-xs text-text-muted">{p.brand} · {formatCurrency(p.price)}</span>
                </span>
              </button>
            ))}
          </div>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="p-3">
            <div className="flex flex-wrap gap-1.5">
              {channels.map((id) => {
                const pf = platforms.find((p) => p.id === id)
                return (
                  <button key={id} onClick={() => setChannel(id)}
                    className={cn('flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium',
                      id === channel ? 'border-primary bg-primary-soft text-primary' : 'border-border hover:bg-surface-muted')}>
                    <PlatformLogo id={id} size="xs" />{pf?.name ?? id}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="flex max-w-full flex-wrap rounded-lg border border-border p-0.5 text-sm">
                {(['ai', 'mapping', 'mega', 'json'] as View[]).map((v) => (
                  <button key={v} onClick={() => setView(v)}
                    className={cn('rounded-md px-3 py-1.5', v === view ? 'bg-text text-surface' : 'text-text-muted')}>
                    {{ ai: 'AI listing', mapping: 'Field mapping', mega: 'Mega schema', json: 'Technical JSON' }[v]}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <select value={tone} onChange={(e) => setTone(e.target.value as Tone)}
                  className="h-9 rounded-lg border border-border bg-surface px-2 text-sm">
                  {(['Premium', 'Value for money', 'Hinglish'] as Tone[]).map((t) => <option key={t}>{t}</option>)}
                </select>
                <Button icon={<Wand2 className="h-4 w-4" />} onClick={generate} disabled={running >= 0}>
                  {running >= 0 ? 'Generating…' : content ? 'Regenerate' : 'Generate with AI'}
                </Button>
              </div>
            </div>
          </Card>

          {running >= 0 && (
            <Card className="p-4">
              <p className="mb-2 text-sm font-semibold">Gemini (demo) is working on {product.name} for {platform?.name}</p>
              <ol className="space-y-1.5 text-sm">
                {steps(platform?.name ?? '').map((s, i) => (
                  <li key={s} className={cn('flex items-center gap-2', i > running && 'text-text-subtle')}>
                    {i < running ? <CheckCircle2 className="h-4 w-4 text-success" /> : i === running ? <Sparkles className="h-4 w-4 animate-pulse text-primary" /> : <span className="h-4 w-4 rounded-full border border-border-strong" />}
                    {s}
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {view === 'ai' && <AiView product={product} content={content} channelName={platform?.name ?? channel} byId={byId} onApply={apply} onGenerate={generate} busy={running >= 0} />}

          {view === 'mapping' && (
            <Card className="min-w-0 p-0">
              <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
                <PlatformLogo id={channel} size="sm" />
                <div className="min-w-0">
                  <p className="font-semibold">{product.name} → {platform?.name} fields</p>
                  <p className="text-xs text-text-muted">{marketplaceSchemas[channel]?.template}</p>
                </div>
                <div className="ml-auto flex flex-wrap gap-1.5">
                  {(['Mapped', 'AI-filled', 'Missing', 'Too long'] as FieldStatus[]).filter((s) => counts[s]).map((s) => (
                    <Badge key={s} tone={statusTone[s]}>{counts[s]} {s}</Badge>
                  ))}
                </div>
              </div>
              {!content && <p className="border-b border-border bg-warning-soft px-4 py-2 text-xs text-warning">Bullets, keywords and title are empty until you click <b>Generate with AI</b>.</p>}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-surface-muted text-left text-xs uppercase tracking-wide text-text-muted">
                    <tr><th className="px-4 py-2">{platform?.name} field</th><th className="px-4 py-2">Mobi source</th><th className="px-4 py-2">Value sent</th><th className="px-4 py-2">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {fields.map((f) => (
                      <tr key={f.field}>
                        <td className="whitespace-nowrap px-4 py-2 font-mono text-[13px]">{f.field}{f.required && <span className="text-error"> *</span>}{f.limit && <span className="ml-1 text-xs text-text-subtle">≤{f.limit}</span>}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-text-muted">{f.from}</td>
                        <td className="max-w-[320px] truncate px-4 py-2" title={f.current}>{f.current ?? <span className="text-text-subtle">—</span>}</td>
                        <td className="px-4 py-2"><Badge tone={statusTone[f.status]}>{f.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="px-4 py-2 text-xs text-text-muted"><span className="text-error">*</span> required by {platform?.name}. ≤ = character limit.</p>
            </Card>
          )}

          {view === 'mega' && <MegaSchema platforms={platforms} />}
          {view === 'json' && <JsonView product={product} channel={channel} content={content} />}
        </div>
      </div>
    </div>
  )
}

function AiView({ product, content, channelName, byId, onApply, onGenerate, busy }: {
  product: Product; content?: CatalogueContent; channelName: string; byId: (id: string) => Product | undefined
  onApply: () => void; onGenerate: () => void; busy: boolean
}) {
  if (!content) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <Sparkles className="h-8 w-8 text-primary" />
        <p className="max-w-md text-sm text-text-muted">Click <b>Generate with AI</b> to write a {channelName}-ready title, bullets, description and keywords for <b>{product.name}</b>, and to suggest what to sell with it.</p>
        <Button icon={<Wand2 className="h-4 w-4" />} onClick={onGenerate} disabled={busy}>Generate with AI</Button>
      </Card>
    )
  }
  const bundle = content.bundle.productIds.map(byId).filter(Boolean) as Product[]
  const bundleTotal = product.price + bundle.reduce((s, p) => s + p.price, 0)
  const bundlePrice = Math.round(bundleTotal * (1 - content.bundle.discount / 100))
  const upgrade = content.upgradeId ? byId(content.upgradeId) : undefined
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <div className="flex items-center gap-3">
          <Score n={content.scoreBefore} label="Before" />
          <ArrowRight className="h-5 w-5 text-text-subtle" />
          <Score n={content.scoreAfter} label="After" good />
        </div>
        <p className="min-w-0 flex-1 text-sm text-text-muted">Listing quality for {channelName} · tone <b>{content.tone}</b>. Score counts photos, EAN, title length, bullets, keywords and attributes.</p>
        <Button onClick={onApply} icon={<CheckCircle2 className="h-4 w-4" />}>Apply to listing</Button>
      </Card>

      <Card className="p-4">
        <Label text="Title" extra={`${content.title.length} chars`} />
        <p className="font-medium">{content.title}</p>
        <Label text="Key features" className="mt-4" />
        <ul className="list-disc space-y-1 pl-5 text-sm">{content.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
        <Label text="Description" className="mt-4" />
        <p className="text-sm text-text">{content.description}</p>
        <Label text="Search keywords" className="mt-4" />
        <div className="flex flex-wrap gap-1.5">{content.keywords.map((k) => <span key={k} className="rounded-full bg-surface-muted px-2.5 py-1 text-xs">{k}</span>)}</div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <Card className="min-w-0 p-4">
          <Label text="Upsell · frequently bought together" />
          <div className="flex flex-wrap items-center gap-2">
            {[product, ...bundle].map((p, i) => (
              <div key={p.id} className="flex items-center gap-2">
                {i > 0 && <span className="text-lg text-text-subtle">+</span>}
                <div className="w-24 text-center">
                  <div className="mx-auto h-20 w-20"><ProductThumb category={p.category} image={p.image} brand={p.brand} size="xl" /></div>
                  <p className="mt-1 line-clamp-2 text-xs">{p.name}</p>
                  <p className="text-xs font-semibold">{formatCurrency(p.price)}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm">Bundle price <b>{formatCurrency(bundlePrice)}</b> <span className="text-text-subtle line-through">{formatCurrency(bundleTotal)}</span> <Badge tone="success">{content.bundle.discount}% off</Badge></p>
          <p className="mt-1 text-xs text-text-muted">Picked from in-stock accessories with the best margin.</p>
        </Card>
        <Card className="min-w-0 p-4">
          <Label text="Upgrade suggestion" />
          {upgrade ? (
            <div className="flex items-center gap-3">
              <ProductThumb category={upgrade.category} image={upgrade.image} brand={upgrade.brand} size="md" />
              <div className="min-w-0 text-sm">
                <p className="font-medium">{upgrade.name}</p>
                <p className="text-xs text-text-muted">+{formatCurrency(upgrade.price - product.price)} more · show as “Compare with similar”</p>
              </div>
            </div>
          ) : <p className="text-sm text-text-muted">No higher model in stock.</p>}
        </Card>
      </div>
    </div>
  )
}

function MegaSchema({ platforms }: { platforms: Array<{ id: PlatformId; name: string }> }) {
  const rows = master.filter((m) => channels.some((c) => marketplaceSchemas[c]?.fields.some((f) => f.from === m.key)))
  const covered = (c: PlatformId) => marketplaceSchemas[c]?.fields.length ?? 0
  return (
    <Card className="min-w-0 p-0">
      <div className="border-b border-border px-4 py-3">
        <p className="font-semibold">Mega schema · Mobi master attribute → marketplace field name</p>
        <p className="text-xs text-text-muted">Product data is stored once in Mobi's format. Each marketplace connector renames, converts and validates it into that marketplace's own field.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-[13px]">
          <thead className="bg-surface-muted text-left text-xs text-text-muted">
            <tr>
              <th className="sticky left-0 z-10 bg-surface-muted px-3 py-2">Mobi master attribute</th>
              <th className="px-3 py-2">Type</th>
              {channels.map((c) => (
                <th key={c} className="px-3 py-2">
                  <span className="flex items-center gap-1.5"><PlatformLogo id={c} size="xs" />{platforms.find((p) => p.id === c)?.name}</span>
                  <span className="font-normal">{covered(c)} fields</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((m) => (
              <tr key={m.key}>
                <td className="sticky left-0 z-10 whitespace-nowrap bg-surface px-3 py-2">
                  <span className="font-mono">{m.label}</span>
                  {m.type.includes('AI') && <Sparkles className="ml-1 inline h-3.5 w-3.5 text-primary" />}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text-muted">{m.type}</td>
                {channels.map((c) => {
                  const fs = marketplaceSchemas[c]?.fields.filter((f) => f.from === m.key) ?? []
                  return (
                    <td key={c} className="px-3 py-2 align-top">
                      {fs.length ? fs.map((f) => (
                        <span key={f.field} className="block whitespace-nowrap font-mono">
                          {f.field}{f.required && <span className="text-error">*</span>}{f.limit && <span className="text-text-subtle"> ≤{f.limit}</span>}
                        </span>
                      )) : <span className="text-text-subtle">—</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-4 py-2 text-xs text-text-muted"><span className="text-error">*</span> required · ≤ character limit · <Sparkles className="inline h-3 w-3 text-primary" /> written by AI · — not asked by that marketplace. Flipkart has no free-text title: it builds the title itself from Brand + Model Name + Color + Internal Storage. Simplified demo templates; live templates come from each marketplace API.</p>
    </Card>
  )
}

function JsonView({ product, channel, content }: { product: Product; channel: PlatformId; content?: CatalogueContent }) {
  const notify = useToast()
  const fields = mapFields(product, channel, content)
  const spec = {
    connector: `mobi-${channel}-connector (demo)`,
    template: marketplaceSchemas[channel]?.template,
    mapping: Object.fromEntries(fields.map((f) => [f.field, { from: master.find((m) => m.key === f.from)?.label ?? f.from, required: f.required, ...(f.limit ? { maxLength: f.limit } : {}) }])),
    payload: Object.fromEntries(fields.map((f) => [f.field, f.current ?? null])),
  }
  const text = JSON.stringify(spec, null, 2)
  return (
    <Card className="min-w-0 p-0">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <p className="min-w-0 flex-1 text-sm"><b>Technical mapping spec</b> · {product.sku} → {channel}. This is what the Mobi server would send.</p>
        <Button variant="secondary" size="sm" icon={<Copy className="h-4 w-4" />} onClick={() => {
          navigator.clipboard?.writeText(text).then(() => notify('JSON copied'), () => notify('Copy blocked here — select the text instead'))
        }}>Copy</Button>
      </div>
      <pre className="max-h-[560px] overflow-auto bg-[#0b1020] p-4 text-xs leading-relaxed text-emerald-200">{text}</pre>
    </Card>
  )
}

function Score({ n, label, good }: { n: number; label: string; good?: boolean }) {
  return (
    <div className="text-center">
      <div className={cn('grid grid-cols-1 h-14 w-14 place-items-center rounded-full border-4 text-lg font-bold',
        good ? 'border-success text-success' : n < 60 ? 'border-error text-error' : 'border-warning text-warning')}>{n}</div>
      <p className="mt-1 text-xs text-text-muted">{label}</p>
    </div>
  )
}

function Label({ text, extra, className }: { text: string; extra?: string; className?: string }) {
  return <p className={cn('mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-muted', className)}>{text}{extra && <span className="font-normal normal-case">{extra}</span>}</p>
}

