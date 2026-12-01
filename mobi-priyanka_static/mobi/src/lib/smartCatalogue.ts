/**
 * Smart catalogue builder (demo). Produces marketplace-ready content and upsell bundles from the
 * shop's own product data using templates. In the live app this is where a call to an AI model
 * (for example Google Gemini) goes, through the Mobi server so the API key is never in the browser.
 */
import type { PlatformId, Product } from '../data/types'

export interface CatalogueContent {
  productId: string
  channel: PlatformId
  title: string
  bullets: string[]
  description: string
  keywords: string[]
  attributes: Array<[string, string]>
  bundle: { productIds: string[]; discount: number }
  upgradeId?: string
  scoreBefore: number
  scoreAfter: number
  tone: Tone
  generatedAt: string
}

export type Tone = 'Premium' | 'Value for money' | 'Hinglish'

const titleLimit: Partial<Record<PlatformId, number>> = { amazon: 200, flipkart: 150 }

const features: Record<Product['category'], string[]> = {
  Smartphones: ['5G ready', 'Brand warranty', 'GST invoice', 'All-day battery', 'Fast charging'],
  Audio: ['Active noise cancelling', 'Bluetooth 5.x', 'Long battery life', 'Built-in mic'],
  Wearables: ['AMOLED display', 'SpO2 & heart rate', 'Bluetooth calling', 'Water resistant'],
  Accessories: ['Shock-proof', 'Precise cut-outs', 'Slim fit', 'Camera protection'],
  Chargers: ['BIS certified', 'Fast charging', 'Over-voltage protection', 'Travel friendly'],
}

const keywordBase: Record<Product['category'], string[]> = {
  Smartphones: ['5g mobile', 'smartphone', 'mobile phone', 'android phone', 'latest phone', 'phone under budget', 'dual sim'],
  Audio: ['wireless earbuds', 'bluetooth headphones', 'noise cancelling', 'tws', 'earphones with mic'],
  Wearables: ['smartwatch', 'fitness band', 'smart watch for men', 'smart watch for women', 'bluetooth calling watch'],
  Accessories: ['mobile cover', 'back case', 'phone case', 'screen guard', 'tempered glass'],
  Chargers: ['fast charger', 'usb c charger', 'mobile charger', 'power bank', 'type c cable'],
}

/** Listing quality, 0–100, from what a marketplace looks at. */
export function qualityScore(product: Product, content?: Pick<CatalogueContent, 'title' | 'bullets' | 'keywords' | 'attributes'>) {
  let score = 0
  score += product.image ? 18 : 0
  score += /^\d{8,14}$/.test(product.barcode) ? 10 : 0
  score += product.price > product.cost ? 8 : 0
  const title = content?.title ?? `${product.brand} ${product.name}`
  score += Math.min(18, Math.round((title.length / 120) * 18))
  const bullets = content?.bullets.length ?? (product.description ? 1 : 0)
  score += Math.min(20, bullets * 4)
  score += Math.min(14, (content?.keywords.length ?? 0) * 1.4)
  score += Math.min(12, (content?.attributes.length ?? 1) * 1.5)
  return Math.min(98, Math.round(score))
}

const pick = <T,>(list: T[], seed: number, n: number) => list.filter((_, i) => (i + seed) % 2 === 0 || i < n).slice(0, n)

export function generateContent(product: Product, channel: PlatformId, tone: Tone, all: Product[]): CatalogueContent {
  const seed = [...product.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  const f = features[product.category]
  const variant = product.name.match(/\(([^)]+)\)/)?.[1]
  const base = product.name.replace(/\s*\([^)]*\)/, '')
  const parts = [`${product.brand} ${base}`, variant, ...f.slice(0, 3)].filter(Boolean)
  let title = parts.join(' | ')
  const limit = titleLimit[channel] ?? 120
  if (title.length > limit) title = title.slice(0, limit - 1) + '…'

  const lead = tone === 'Hinglish' ? 'Dukaan se seedha, GST bill ke saath' : tone === 'Value for money' ? 'Best price with full brand warranty' : 'Premium experience, backed by full brand warranty'
  const bullets = [
    `${f[0].toUpperCase()}: ${product.description}`,
    `${f[1].toUpperCase()}: Built for daily use in India, tested by our store before dispatch.`,
    `TRUSTED SELLER: ${lead}. Sealed box, original accessories and a proper GST invoice.`,
    `EASY EMI & EXCHANGE: No-cost EMI on major cards and exchange value on your old phone (subject to offer terms).`,
    `SUPPORT: 7-day replacement for manufacturing defects and help from our store team on call or WhatsApp.`,
  ]
  if (tone === 'Hinglish') bullets.push('HINDI HELP: Setup, data transfer aur warranty mein madad, sirf ek call par.')

  const description = tone === 'Hinglish'
    ? `${product.brand} ${product.name} ab ${product.category === 'Smartphones' ? 'naye 5G' : 'best'} features ke saath. ${product.description} Original product, GST bill aur brand warranty ke saath, seedha hamare store se.`
    : `${product.brand} ${product.name}. ${product.description} Every unit is brand new and sealed, sold with a GST invoice and full manufacturer warranty by an authorised mobile retailer.`

  const keywords = [...new Set([
    `${product.brand} ${base}`.toLowerCase(),
    `${base}`.toLowerCase(),
    ...(variant ? [`${base} ${variant}`.toLowerCase()] : []),
    ...pick(keywordBase[product.category], seed, 6),
    `${product.brand.toLowerCase()} ${product.category.toLowerCase()}`,
  ])].slice(0, 10)

  const attributes: Array<[string, string]> = [
    ['Brand', product.brand],
    ['Model name', base],
    ...(variant ? [['Variant', variant] as [string, string]] : []),
    ['Category', product.category],
    ['Warranty', product.category === 'Accessories' ? '6 months' : '1 year brand warranty'],
    ['In the box', product.category === 'Smartphones' ? 'Handset, USB-C cable, SIM tool, documents' : 'Product, user guide'],
    ['Country of origin', 'India / as per brand'],
    ['EAN', product.barcode],
  ]

  // Upsell: accessories that sell with this product, in stock, highest margin first.
  const companions: Record<Product['category'], Product['category'][]> = {
    Smartphones: ['Accessories', 'Chargers', 'Audio'],
    Audio: ['Chargers', 'Accessories'],
    Wearables: ['Chargers', 'Accessories'],
    Accessories: ['Accessories', 'Chargers'],
    Chargers: ['Accessories', 'Chargers'],
  }
  const bundleIds = companions[product.category]
    .flatMap((cat) => all.filter((p) => p.category === cat && p.id !== product.id && p.stock - p.reserved > 0))
    .filter((p) => !(product.brand !== 'Apple' && p.name.includes('iPhone')))
    .sort((a, b) => (b.price - b.cost) / b.price - (a.price - a.cost) / a.price)
    .slice(0, 2)
    .map((p) => p.id)

  // Upgrade: same category, a step up in price (no more than ~60% more).
  const upgrade = all
    .filter((p) => p.category === product.category && p.id !== product.id && p.price > product.price && p.price <= product.price * 1.6 && p.stock > 0)
    .sort((a, b) => a.price - b.price)[0]

  const content = { title, bullets, keywords, attributes }
  return {
    productId: product.id,
    channel,
    ...content,
    description,
    bundle: { productIds: bundleIds, discount: 5 },
    upgradeId: upgrade?.id,
    scoreBefore: qualityScore(product),
    scoreAfter: qualityScore(product, content),
    tone,
    generatedAt: new Date().toISOString(),
  }
}

const KEY = 'mobi:demo:catalogue'
export function loadApplied(): Record<string, CatalogueContent> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
export function saveApplied(content: CatalogueContent) {
  const all = loadApplied()
  all[`${content.productId}:${content.channel}`] = content
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* storage blocked */ }
}
export const appliedFor = (productId: string, channel: PlatformId) => loadApplied()[`${productId}:${channel}`]
