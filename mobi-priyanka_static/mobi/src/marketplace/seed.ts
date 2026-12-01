/**
 * Sample data for the Marketplace Manager (DEMO DATA). Nothing here comes from a real seller account.
 * Generated with a fixed seed so every reset produces the same story, dated relative to today.
 */
import { productPhotos } from '../data/photos'
import { productSpecs } from '../data/productSpecs'
import { channels, coreChannels, type ChannelId } from './channels'

export type MpCategory = 'Smartphones' | 'Tablets' | 'Smartwatches' | 'Earphones' | 'Headphones' | 'Chargers' | 'Accessories' | 'Covers & Glass' | 'Other Electronics'
export const mpCategories: MpCategory[] = ['Smartphones', 'Tablets', 'Smartwatches', 'Earphones', 'Headphones', 'Chargers', 'Accessories', 'Covers & Glass', 'Other Electronics']

export type ListingStatus = 'Draft' | 'Ready for Review' | 'Demo Listed' | 'Rejected (Sample)' | 'Inactive'
export const listingStatuses: ListingStatus[] = ['Draft', 'Ready for Review', 'Demo Listed', 'Rejected (Sample)', 'Inactive']

export interface Listing {
  status: ListingStatus
  price: number
  qty: number
  updatedAt: string
  category: string
  sellerSku: string
  note?: string
}

export interface MpProduct {
  id: string
  name: string
  brand: string
  model: string
  sku: string
  ean: string
  category: MpCategory
  description: string
  specs: Array<[string, string]>
  cost: number
  price: number
  mrp: number
  stock: number
  reserved: number
  reorder: number
  imeiTracked: boolean
  imeis: string[]
  image?: string
  listings: Partial<Record<ChannelId, Listing>>
  createdAt: string
}

export type OrderStatus = 'New' | 'Pending' | 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned'
export const orderStatuses: OrderStatus[] = ['New', 'Pending', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Returned']
export type PaymentStatus = 'Paid' | 'COD — due' | 'Refunded' | 'Refund pending'

export interface MpOrder {
  id: string
  channel: ChannelId
  customer: string
  city: string
  pincode: string
  address: string
  productId: string
  product: string
  sku: string
  qty: number
  amount: number
  date: string
  payment: PaymentStatus
  status: OrderStatus
  courier: string
  awb: string
  history: Array<{ status: OrderStatus; at: string }>
}

export type SyncStatus = 'Success' | 'Failed' | 'Pending' | 'Info'
export interface ActivityLog {
  id: string
  at: string
  channel: ChannelId | 'mobi'
  activity: string
  status: SyncStatus
  description: string
  ref?: string
}

export interface StockMove {
  id: string
  at: string
  productId: string
  change: number
  reason: string
  by: string
  balance: number
}

export type AccountStatus = 'Not Connected' | 'Demo Connected' | 'Authorization Pending' | 'Connected' | 'Connection Error'
export interface SellerAccount {
  channel: ChannelId
  status: AccountStatus
  sellerName: string
  sellerId: string
  gstin: string
  pickup: string
  lastConnection?: string
  lastEvent: string
}

export interface ChannelSettings {
  enabled: boolean
  displayName: string
  handlingDays: number
  markupPct: number
  roundTo9: boolean
  minMarginPct: number
  bufferStock: number
  maxQty: number
  autoSyncStock: boolean
  autoSyncPrice: boolean
  syncMinutes: number
  importOrders: boolean
  categoryMap: Partial<Record<MpCategory, string>>
}

/* ---------- deterministic helpers ---------- */
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const daysAgo = (now: number, d: number, hour = 11, min = 0) => {
  const x = new Date(now - d * 86400000)
  x.setHours(hour, min, 0, 0)
  // Times "today" that are still in the future are moved into the last few hours.
  if (x.getTime() > now) return new Date(now - (((hour * 60 + min) % 300) + 4) * 60000).toISOString()
  return x.toISOString()
}

/* ---------- products ---------- */
type Base = Omit<MpProduct, 'listings' | 'imeis' | 'specs' | 'createdAt' | 'mrp' | 'imeiTracked'> & { mrp?: number; specs?: Array<[string, string]>; specSrc?: string }

const base: Base[] = [
  { id: 'p1', name: 'iPhone 16 (128GB)', brand: 'Apple', model: 'iPhone 16', sku: 'IP16-128', ean: '8901234560011', category: 'Smartphones', cost: 72500, price: 79900, mrp: 79900, stock: 24, reserved: 2, reorder: 8, image: productPhotos.p1, specSrc: 'p1', description: 'A18 chip, 6.1-inch Super Retina XDR display, 48MP Fusion camera.' },
  { id: 'p2', name: 'Samsung Galaxy S25+ (256GB)', brand: 'Samsung', model: 'Galaxy S25+', sku: 'S25P-256', ean: '8901234560028', category: 'Smartphones', cost: 90500, price: 99999, mrp: 109999, stock: 16, reserved: 1, reorder: 6, image: productPhotos.p2, specSrc: 'p2', description: 'Snapdragon 8 Elite, 6.7-inch QHD+ Dynamic AMOLED 2X, Galaxy AI.' },
  { id: 'p3', name: 'OnePlus 13 (256GB)', brand: 'OnePlus', model: 'OnePlus 13', sku: 'OP13-256', ean: '8901234560035', category: 'Smartphones', cost: 62800, price: 69999, mrp: 72999, stock: 5, reserved: 0, reorder: 6, image: productPhotos.p3, specSrc: 'p3', description: 'Hasselblad camera system, 6000mAh battery, 100W SUPERVOOC.' },
  { id: 'p4', name: 'Nothing Phone (3a) Pro', brand: 'Nothing', model: 'Phone (3a) Pro', sku: 'NP3AP-256', ean: '8901234560042', category: 'Smartphones', cost: 25900, price: 29999, mrp: 31999, stock: 12, reserved: 1, reorder: 5, image: productPhotos.p4, specSrc: 'p4', description: 'Periscope telephoto, Glyph interface, 50W fast charging.' },
  { id: 'p5', name: 'Redmi Note 14 Pro (128GB)', brand: 'Xiaomi', model: 'Redmi Note 14 Pro', sku: 'RN14P-128', ean: '8901234560059', category: 'Smartphones', cost: 20100, price: 23999, mrp: 26999, stock: 0, reserved: 0, reorder: 6, image: productPhotos.p5, specSrc: 'p5', description: '200MP camera, 1.5K curved AMOLED, IP68.' },
  { id: 't1', name: 'Apple iPad (10th Gen, Wi-Fi, 64GB)', brand: 'Apple', model: 'iPad 10th Gen', sku: 'IPAD10-64', ean: '8901234560301', category: 'Tablets', cost: 30200, price: 34900, mrp: 34900, stock: 8, reserved: 1, reorder: 4, description: '10.9-inch Liquid Retina display, A14 Bionic, USB-C.', specs: [['Display', '10.9 inch'], ['Storage', '64 GB'], ['Connectivity', 'Wi-Fi 6'], ['Colour', 'Blue'], ['Warranty', '1 year manufacturer warranty']] },
  { id: 't2', name: 'Samsung Galaxy Tab S9 FE (Wi-Fi, 128GB)', brand: 'Samsung', model: 'Galaxy Tab S9 FE', sku: 'TABS9FE-128', ean: '8901234560318', category: 'Tablets', cost: 31800, price: 36999, mrp: 44999, stock: 6, reserved: 0, reorder: 3, description: '10.9-inch display, S Pen in the box, IP68.', specs: [['Display', '10.9 inch'], ['RAM', '6 GB'], ['Storage', '128 GB'], ['Colour', 'Mint'], ['Warranty', '1 year manufacturer warranty']] },
  { id: 't3', name: 'Xiaomi Pad 6 (8GB/256GB)', brand: 'Xiaomi', model: 'Pad 6', sku: 'XPAD6-256', ean: '8901234560325', category: 'Tablets', cost: 23400, price: 26999, mrp: 29999, stock: 3, reserved: 0, reorder: 4, description: '11-inch 144Hz WQHD+ display, Snapdragon 870.', specs: [['Display', '11 inch, 144Hz'], ['RAM', '8 GB'], ['Storage', '256 GB'], ['Colour', 'Graphite Grey'], ['Warranty', '1 year manufacturer warranty']] },
  { id: 'p9', name: 'Galaxy Watch 7 (44mm)', brand: 'Samsung', model: 'Galaxy Watch 7', sku: 'GW7-44', ean: '8901234560097', category: 'Smartwatches', cost: 26200, price: 29999, mrp: 32999, stock: 7, reserved: 0, reorder: 4, image: productPhotos.p9, specSrc: 'p9', description: 'BioActive sensor, sleep coaching, Wear OS.' },
  { id: 'p8', name: 'Huawei Watch Fit 2', brand: 'Huawei', model: 'Watch Fit 2', sku: 'HWF2', ean: '8901234560080', category: 'Smartwatches', cost: 8100, price: 9999, mrp: 12999, stock: 34, reserved: 3, reorder: 10, image: productPhotos.p8, specSrc: 'p8', description: '1.74-inch AMOLED, Bluetooth calling, 10-day battery.' },
  { id: 'w3', name: 'Noise ColorFit Pro 6', brand: 'Noise', model: 'ColorFit Pro 6', sku: 'NCFP6', ean: '8901234560332', category: 'Smartwatches', cost: 3900, price: 5499, mrp: 7999, stock: 46, reserved: 2, reorder: 12, description: '1.96-inch AMOLED, AI watch faces, Bluetooth calling.', specs: [['Display', '1.96 inch AMOLED'], ['Battery', 'Up to 7 days'], ['Connectivity', 'Bluetooth 5.3'], ['Colour', 'Jet Black'], ['Warranty', '1 year']] },
  { id: 'p7', name: 'Apple AirPods 4', brand: 'Apple', model: 'AirPods 4', sku: 'APD-4', ean: '8901234560073', category: 'Earphones', cost: 11200, price: 12900, mrp: 12900, stock: 88, reserved: 6, reorder: 20, image: productPhotos.p7, specSrc: 'p7', description: 'Personalised Spatial Audio, USB-C charging case.' },
  { id: 'e2', name: 'OnePlus Nord Buds 3', brand: 'OnePlus', model: 'Nord Buds 3', sku: 'OPNB3', ean: '8901234560349', category: 'Earphones', cost: 1950, price: 2299, mrp: 2999, stock: 64, reserved: 3, reorder: 20, description: '32dB ANC, 43-hour battery, fast charging.', specs: [['Battery', 'Up to 43 hours'], ['ANC', '32 dB'], ['Connectivity', 'Bluetooth 5.4'], ['Colour', 'Harmonic Gray'], ['Warranty', '1 year']] },
  { id: 'e3', name: 'boAt Airdopes 141', brand: 'boAt', model: 'Airdopes 141', sku: 'BOAT-141', ean: '8901234560356', category: 'Earphones', cost: 820, price: 1199, mrp: 4490, stock: 120, reserved: 9, reorder: 30, description: '42-hour playback, ENx noise cancellation, BEAST mode.', specs: [['Battery', 'Up to 42 hours'], ['Connectivity', 'Bluetooth 5.1'], ['Colour', 'Bold Black'], ['Warranty', '1 year']] },
  { id: 'p6', name: 'Sony WH-1000XM3 Headphones', brand: 'Sony', model: 'WH-1000XM3', sku: 'WH-1000XM3', ean: '8901234560066', category: 'Headphones', cost: 16800, price: 19990, mrp: 29990, stock: 22, reserved: 4, reorder: 15, image: productPhotos.p6, specSrc: 'p6', description: 'Industry-leading noise cancelling, 30-hour battery.' },
  { id: 'h2', name: 'JBL Tune 770NC Headphones', brand: 'JBL', model: 'Tune 770NC', sku: 'JBL-770NC', ean: '8901234560363', category: 'Headphones', cost: 4600, price: 5999, mrp: 7999, stock: 18, reserved: 1, reorder: 8, description: 'Adaptive noise cancelling, 70-hour battery, multipoint.', specs: [['Battery', 'Up to 70 hours'], ['Connectivity', 'Bluetooth 5.3'], ['Colour', 'Black'], ['Warranty', '1 year']] },
  { id: 'p13', name: 'Anker PowerPort 40W 5-Port', brand: 'Anker', model: 'PowerPort 5', sku: 'ANK-40W', ean: '8901234560134', category: 'Chargers', cost: 1480, price: 2199, mrp: 2999, stock: 9, reserved: 1, reorder: 12, image: productPhotos.p13, specSrc: 'p13', description: '5 USB ports, PowerIQ fast charging, 40W total.' },
  { id: 'p14', name: 'Anker PowerCore Fusion 5000', brand: 'Anker', model: 'PowerCore Fusion', sku: 'PB-5K', ean: '8901234560141', category: 'Chargers', cost: 1120, price: 1899, mrp: 2499, stock: 41, reserved: 2, reorder: 10, image: productPhotos.p14, specSrc: 'p14', description: '2-in-1 wall charger and 5000mAh power bank.' },
  { id: 'p15', name: 'Amazon Basics USB-C to Lightning Cable', brand: 'Amazon Basics', model: 'USB-C to Lightning 1m', sku: 'CBL-CL1', ean: '8901234560158', category: 'Chargers', cost: 210, price: 699, mrp: 999, stock: 3, reserved: 0, reorder: 15, image: productPhotos.p15, specSrc: 'p15', description: 'MFi certified, 1 metre, fast-charge compatible.' },
  { id: 'c4', name: 'Samsung 25W USB-C Travel Adapter', brand: 'Samsung', model: 'EP-T2510', sku: 'SAM-25W', ean: '8901234560370', category: 'Chargers', cost: 950, price: 1299, mrp: 1999, stock: 58, reserved: 4, reorder: 15, description: 'Super Fast Charging, PD 3.0, cable not included.', specs: [['Output', '25W USB-C'], ['Colour', 'White'], ['Warranty', '1 year']] },
  { id: 'p10', name: 'iPhone 17 Silicone Case (Black)', brand: 'Apple', model: 'Silicone Case', sku: 'CASE-001', ean: '8901234560103', category: 'Covers & Glass', cost: 3600, price: 4900, mrp: 4900, stock: 140, reserved: 8, reorder: 30, image: productPhotos.p10, specSrc: 'p10', description: 'MagSafe compatible, soft-touch silicone.' },
  { id: 'p11', name: 'Printed Phone Cases (Assorted)', brand: 'MOBI', model: 'Printed case', sku: 'CASE-455', ean: '8901234560110', category: 'Covers & Glass', cost: 90, price: 349, mrp: 699, stock: 54, reserved: 4, reorder: 20, image: productPhotos.p11, specSrc: 'p11', description: 'Hard-back printed cases, popular models.' },
  { id: 'p12', name: 'Privacy Screen Guard', brand: 'MOBI', model: 'Privacy tempered glass', sku: 'SG-100', ean: '8901234560127', category: 'Covers & Glass', cost: 90, price: 490, mrp: 999, stock: 210, reserved: 12, reorder: 40, image: productPhotos.p12, specSrc: 'p12', description: '9H tempered glass with anti-spy filter.' },
  { id: 'a1', name: 'SanDisk Ultra microSD 128GB', brand: 'SanDisk', model: 'Ultra microSDXC', sku: 'SD-128', ean: '8901234560387', category: 'Accessories', cost: 720, price: 999, mrp: 1999, stock: 75, reserved: 3, reorder: 20, description: 'Up to 140MB/s, Class 10, A1 rated.', specs: [['Capacity', '128 GB'], ['Speed', 'Up to 140 MB/s'], ['Warranty', '10 years']] },
  { id: 'a2', name: 'Spigen Magnetic Car Mount', brand: 'Spigen', model: 'OneTap Pro', sku: 'SPG-CAR', ean: '8901234560394', category: 'Accessories', cost: 1100, price: 1599, mrp: 2499, stock: 2, reserved: 0, reorder: 6, description: 'MagSafe compatible vent mount, one-hand use.', specs: [['Mount', 'Air vent'], ['Colour', 'Black'], ['Warranty', '6 months']] },
  { id: 'p16', name: 'JBL Go 2 Bluetooth Speaker', brand: 'JBL', model: 'Go 2', sku: 'JBL-GO2', ean: '8901234560165', category: 'Other Electronics', cost: 2150, price: 2999, mrp: 3499, stock: 26, reserved: 0, reorder: 10, image: productPhotos.p16, specSrc: 'p16', description: 'Waterproof portable speaker, 5-hour playtime.' },
  { id: 'o2', name: 'Xiaomi 360° Home Security Camera 2K', brand: 'Xiaomi', model: 'C400', sku: 'MI-CAM2K', ean: '8901234560400', category: 'Other Electronics', cost: 2600, price: 3299, mrp: 4999, stock: 14, reserved: 1, reorder: 5, description: '2K resolution, 360° view, AI human detection.', specs: [['Resolution', '2K'], ['Connectivity', 'Wi-Fi 2.4/5 GHz'], ['Warranty', '1 year']] },
]

const specLabels: Array<[keyof (typeof productSpecs)[string], string]> = [['ram', 'RAM'], ['storage', 'Storage'], ['screen', 'Display'], ['battery', 'Battery'], ['connectivity', 'Connectivity'], ['color', 'Colour'], ['modelNumber', 'Model number'], ['weight', 'Weight'], ['inTheBox', 'In the box'], ['warranty', 'Warranty']]

/** Where each Mobi category goes on each marketplace (sample mapping, editable in Settings). */
export const defaultCategoryMap: Record<ChannelId, Partial<Record<MpCategory, string>>> = {
  amazon: { Smartphones: 'Electronics › Mobiles › Smartphones', Tablets: 'Computers › Tablets', Smartwatches: 'Electronics › Wearables › Smartwatches', Earphones: 'Electronics › Headphones › In-Ear', Headphones: 'Electronics › Headphones › Over-Ear', Chargers: 'Electronics › Mobile Accessories › Chargers', Accessories: 'Electronics › Mobile Accessories', 'Covers & Glass': 'Electronics › Mobile Accessories › Cases & Covers', 'Other Electronics': 'Electronics › Home Audio & Security' },
  flipkart: { Smartphones: 'Mobiles & Accessories › Mobiles', Tablets: 'Computers › Tablets', Smartwatches: 'Wearable Smart Devices › Smart Watches', Earphones: 'Audio › True Wireless', Headphones: 'Audio › Headphones', Chargers: 'Mobile Accessories › Chargers', Accessories: 'Mobile Accessories › Other', 'Covers & Glass': 'Mobile Accessories › Cases & Covers', 'Other Electronics': 'Electronics › Smart Home' },
  meesho: { Earphones: 'Electronics › Earphones', Headphones: 'Electronics › Headphones', Smartwatches: 'Electronics › Smart Watches', Chargers: 'Mobile Accessories › Chargers', Accessories: 'Mobile Accessories', 'Covers & Glass': 'Mobile Accessories › Mobile Covers', 'Other Electronics': 'Electronics › Speakers' },
  blinkit: { Earphones: 'Electronics › Audio', Chargers: 'Electronics › Mobile Chargers & Cables', Accessories: 'Electronics › Mobile Accessories', 'Covers & Glass': 'Electronics › Screen Guards & Covers', 'Other Electronics': 'Electronics › Speakers', Smartwatches: 'Electronics › Smart Wearables' },
  myntra: { Smartwatches: 'Accessories › Smart Wearables', Earphones: 'Accessories › Headphones', Headphones: 'Accessories › Headphones' },
  nykaa: { Smartwatches: 'Wellness › Smart Wearables', Earphones: 'Gadgets › Audio' },
}

const channelPrice = (p: { price: number; mrp: number }, ch: ChannelId) => {
  const factor = { amazon: 1, flipkart: 0.99, meesho: 0.97, blinkit: 1.02, myntra: 1.01, nykaa: 1.01 }[ch]
  const raw = Math.round((p.price * factor) / 10) * 10 - 1
  return Math.min(Math.max(raw, 99), p.mrp)
}

export function buildProducts(now: number): MpProduct[] {
  const r = rng(7)
  return base.map((b, i) => {
    const specs = b.specs ?? specLabels.flatMap(([k, label]) => {
      const v = b.specSrc ? productSpecs[b.specSrc]?.[k] : undefined
      return v ? [[label, v] as [string, string]] : []
    })
    const imeiTracked = b.category === 'Smartphones' || (b.category === 'Tablets' && b.id === 't2')
    const imeis = imeiTracked ? Array.from({ length: Math.min(3, b.stock) }, (_, k) => `35${String(9e12 + i * 1e9 + k * 7919 * 1e4 + Math.floor(r() * 1e9)).slice(0, 13)}`) : []
    const listings: MpProduct['listings'] = {}
    for (const ch of coreChannels) {
      const cat = defaultCategoryMap[ch.id][b.category]
      if (!cat) continue
      const roll = r()
      let status: ListingStatus = roll < 0.62 ? 'Demo Listed' : roll < 0.74 ? 'Ready for Review' : roll < 0.84 ? 'Draft' : roll < 0.92 ? 'Inactive' : 'Rejected (Sample)'
      if (b.stock === 0 && status === 'Demo Listed') status = 'Inactive'
      listings[ch.id] = {
        status,
        price: channelPrice({ price: b.price, mrp: b.mrp ?? b.price }, ch.id),
        qty: 0,
        updatedAt: daysAgo(now, Math.floor(r() * 12), 9 + Math.floor(r() * 9), Math.floor(r() * 60)),
        category: cat,
        sellerSku: `${b.sku}-${ch.id.slice(0, 2).toUpperCase()}`,
        note: status === 'Rejected (Sample)' ? (ch.id === 'meesho' ? 'Sample reason: brand authorisation letter required for this brand.' : ch.id === 'blinkit' ? 'Sample reason: SKU not approved by category manager for your city.' : 'Sample reason: main image must have a pure white background.') : undefined,
      }
    }
    const product: MpProduct = { ...b, mrp: b.mrp ?? b.price, specs, imeiTracked, imeis, listings, createdAt: daysAgo(now, 60 + i * 3) }
    delete (product as Partial<Base>).specSrc
    return allocate(product)
  })
}

/** Splits available stock between the channels where the product is listed (simple share rule for the demo). */
export function allocate(p: MpProduct, buffer: Partial<Record<ChannelId, number>> = {}): MpProduct {
  const available = Math.max(0, p.stock - p.reserved)
  const live = (Object.keys(p.listings) as ChannelId[]).filter((c) => p.listings[c]!.status === 'Demo Listed')
  const share: Record<ChannelId, number> = { amazon: 0.4, flipkart: 0.3, meesho: 0.15, blinkit: 0.15, myntra: 0.1, nykaa: 0.1 }
  const total = live.reduce((s, c) => s + share[c], 0) || 1
  const listings = { ...p.listings }
  for (const c of Object.keys(listings) as ChannelId[]) {
    const l = listings[c]!
    const qty = live.includes(c) ? Math.max(0, Math.floor((available * share[c]) / total) - (buffer[c] ?? 0)) : 0
    listings[c] = { ...l, qty }
  }
  return { ...p, listings }
}

/* ---------- orders ---------- */
const customers = ['Aarav Sharma', 'Priya Nair', 'Rohit Verma', 'Sneha Iyer', 'Vikram Singh', 'Ananya Gupta', 'Karan Mehta', 'Pooja Reddy', 'Arjun Das', 'Neha Joshi', 'Rahul Khanna', 'Divya Menon', 'Siddharth Rao', 'Kavya Pillai', 'Manish Agarwal', 'Ritu Saxena', 'Imran Qureshi', 'Meera Kulkarni', 'Harpreet Kaur', 'Tanvi Bhatt']
const cities: Array<[string, string]> = [['New Delhi', '110024'], ['Gurugram', '122002'], ['Noida', '201301'], ['Mumbai', '400053'], ['Pune', '411014'], ['Bengaluru', '560034'], ['Hyderabad', '500081'], ['Chennai', '600040'], ['Jaipur', '302017'], ['Lucknow', '226010'], ['Kolkata', '700091'], ['Ahmedabad', '380015']]
const streets = ['Sector 18, Block C', 'MG Road, Flat 302', 'Lajpat Nagar II', 'Andheri West, Lokhandwala', 'Koramangala 5th Block', 'Hitech City, Madhapur', 'Anna Nagar East', 'Malviya Nagar', 'Gomti Nagar', 'Salt Lake Sector V', 'Satellite Road', 'Baner Road']

function orderId(ch: ChannelId, r: () => number) {
  const n = (len: number) => String(Math.floor(r() * 10 ** len)).padStart(len, '0')
  if (ch === 'amazon') return `403-${n(7)}-${n(7)}`
  if (ch === 'flipkart') return `OD${n(9)}${n(9)}`
  if (ch === 'meesho') return `MSO${n(10)}`
  if (ch === 'blinkit') return `BLK-${n(8)}`
  return `${ch.slice(0, 3).toUpperCase()}-${n(8)}`
}

const flow: OrderStatus[] = ['New', 'Processing', 'Packed', 'Shipped', 'Delivered']

export function buildOrders(now: number, products: MpProduct[]): MpOrder[] {
  const r = rng(21)
  const orders: MpOrder[] = []
  const weights: Array<[ChannelId, number]> = [['amazon', 0.38], ['flipkart', 0.3], ['meesho', 0.18], ['blinkit', 0.14]]
  for (let i = 0; i < 168; i++) {
    const age = Math.floor((r() ** 1.35) * 182)
    let x = r()
    const ch = weights.find(([, w]) => (x -= w) < 0)?.[0] ?? 'amazon'
    const pool = products.filter((p) => p.listings[ch] && (ch !== 'blinkit' || p.price < 6000) && (ch !== 'meesho' || p.price < 25000))
    const p = pool[Math.floor(r() * pool.length)] ?? products[0]
    const qty = p.price < 1500 && r() < 0.35 ? 2 : 1
    const unit = p.listings[ch]?.price ?? p.price
    const [city, pin] = cities[Math.floor(r() * cities.length)]
    const date = daysAgo(now, age, 8 + Math.floor(r() * 13), Math.floor(r() * 60))
    let status: OrderStatus
    if (age <= 0) status = r() < 0.6 ? 'New' : 'Pending'
    else if (age <= 1) status = (['New', 'Processing', 'Packed'] as OrderStatus[])[Math.floor(r() * 3)]
    else if (age <= 4) status = (['Packed', 'Shipped', 'Shipped', 'Processing'] as OrderStatus[])[Math.floor(r() * 4)]
    else {
      const roll = r()
      status = roll < 0.07 ? 'Cancelled' : roll < 0.12 ? 'Returned' : 'Delivered'
    }
    if (ch === 'blinkit' && age > 0 && status !== 'Cancelled' && status !== 'Returned') status = 'Delivered'
    const cod = ch === 'meesho' ? r() < 0.7 : r() < 0.25
    const payment: PaymentStatus = status === 'Cancelled' ? (cod ? 'COD — due' : 'Refunded') : status === 'Returned' ? (r() < 0.5 ? 'Refunded' : 'Refund pending') : cod && status !== 'Delivered' ? 'COD — due' : 'Paid'
    const history = buildHistory(status, date, r)
    orders.push({
      id: orderId(ch, r), channel: ch, customer: customers[Math.floor(r() * customers.length)], city, pincode: pin,
      address: `${streets[Math.floor(r() * streets.length)]}, ${city} ${pin}`,
      productId: p.id, product: p.name, sku: p.listings[ch]?.sellerSku ?? p.sku, qty, amount: unit * qty, date, payment, status,
      courier: channels.find((c) => c.id === ch)!.courier, awb: ch === 'blinkit' ? `Rider #${100 + Math.floor(r() * 800)}` : `${ch === 'flipkart' ? 'FMPP' : ch === 'meesho' ? 'VL' : 'AMZ'}${Math.floor(r() * 1e10)}`,
      history,
    })
  }
  return orders.sort((a, b) => b.date.localeCompare(a.date))
}

export function buildHistory(status: OrderStatus, date: string, r: () => number = Math.random) {
  const t0 = new Date(date).getTime()
  const at = (h: number) => new Date(t0 + h * 3600000).toISOString()
  if (status === 'Pending') return [{ status: 'New' as OrderStatus, at: at(0) }, { status: 'Pending' as OrderStatus, at: at(0.2) }]
  if (status === 'Cancelled') return [{ status: 'New' as OrderStatus, at: at(0) }, { status: 'Cancelled' as OrderStatus, at: at(2 + r() * 10) }]
  const upto = status === 'Returned' ? flow.length : flow.indexOf(status) + 1
  const steps = flow.slice(0, upto).map((s, k) => ({ status: s, at: at(k === 0 ? 0 : [0, 1.5, 6, 20, 70][k] + r()) }))
  if (status === 'Returned') steps.push({ status: 'Returned', at: at(150 + r() * 40) })
  return steps
}

/* ---------- activity + stock history ---------- */
export function buildLogs(now: number): ActivityLog[] {
  const t = (d: number, h: number, m: number) => daysAgo(now, d, h, m)
  const rows: Array<Omit<ActivityLog, 'id'>> = [
    { at: t(0, 9, 42), channel: 'amazon', activity: 'Sample Order Received', status: 'Info', description: '1 × Apple AirPods 4 — order imported into the Order Hub (demo).', ref: 'Order' },
    { at: t(0, 9, 30), channel: 'mobi', activity: 'Inventory Updated', status: 'Success', description: 'Stock count saved for 3 products after the morning count.', ref: 'Stock' },
    { at: t(0, 9, 31), channel: 'amazon', activity: 'Demo Stock Sync Completed', status: 'Success', description: '3 SKUs validated and accepted by the demo sync queue.', ref: 'Sync' },
    { at: t(0, 9, 31), channel: 'flipkart', activity: 'Demo Stock Sync Completed', status: 'Success', description: '3 SKUs validated and accepted by the demo sync queue.', ref: 'Sync' },
    { at: t(0, 9, 32), channel: 'meesho', activity: 'Demo Stock Sync Failed', status: 'Failed', description: 'PB-5K: sample error — catalogue still under Meesho QC, stock update rejected.', ref: 'Sync' },
    { at: t(0, 8, 15), channel: 'blinkit', activity: 'Marketplace Connection Pending', status: 'Pending', description: 'Seller Hub onboarding not linked yet. Connect from Seller Accounts after approval.', ref: 'Account' },
    { at: t(1, 18, 5), channel: 'flipkart', activity: 'Price Updated', status: 'Success', description: 'OnePlus 13 (256GB): ₹69,999 → ₹69,299 (demo price push).', ref: 'Price' },
    { at: t(1, 16, 40), channel: 'mobi', activity: 'Product Added', status: 'Success', description: 'Xiaomi 360° Home Security Camera 2K added to the central catalogue.', ref: 'Product' },
    { at: t(1, 16, 52), channel: 'amazon', activity: 'Listing Prepared', status: 'Success', description: 'Xiaomi 360° Home Security Camera 2K — Amazon fields mapped, ready for review.', ref: 'Listing' },
    { at: t(1, 16, 53), channel: 'flipkart', activity: 'Listing Prepared', status: 'Success', description: 'Xiaomi 360° Home Security Camera 2K — Flipkart fields mapped, ready for review.', ref: 'Listing' },
    { at: t(2, 12, 10), channel: 'amazon', activity: 'Listing Rejected (Sample)', status: 'Failed', description: 'Sample reason: main image must have a pure white background.', ref: 'Listing' },
    { at: t(2, 11, 0), channel: 'flipkart', activity: 'Sample Order Received', status: 'Info', description: '1 × Samsung Galaxy S25+ (256GB) imported (demo).', ref: 'Order' },
    { at: t(3, 19, 20), channel: 'mobi', activity: 'Inventory Updated', status: 'Success', description: 'Purchase received: +10 Samsung 25W USB-C Travel Adapter.', ref: 'Stock' },
    { at: t(3, 19, 22), channel: 'blinkit', activity: 'Demo Stock Sync Failed', status: 'Failed', description: 'SAM-25W: sample error — SKU not mapped to any Blinkit dark store.', ref: 'Sync' },
    { at: t(4, 10, 5), channel: 'meesho', activity: 'Price Updated', status: 'Success', description: 'Printed Phone Cases: ₹349 → ₹339 (demo price push).', ref: 'Price' },
    { at: t(5, 15, 45), channel: 'amazon', activity: 'Account Check', status: 'Info', description: 'Demo connection check passed. No real authorisation is stored.', ref: 'Account' },
  ]
  return rows.map((row, i) => ({ ...row, id: `log-${i + 1}` })).sort((a, b) => b.at.localeCompare(a.at))
}

export function buildMoves(now: number, products: MpProduct[]): StockMove[] {
  const r = rng(33)
  const reasons = ['Purchase received', 'Marketplace order', 'Counter sale', 'Return restocked', 'Damaged — written off', 'Stock count correction']
  const out: StockMove[] = []
  for (let i = 0; i < 26; i++) {
    const p = products[Math.floor(r() * products.length)]
    const reason = reasons[Math.floor(r() * reasons.length)]
    const change = reason === 'Purchase received' ? 5 + Math.floor(r() * 20) : reason === 'Return restocked' ? 1 : reason === 'Stock count correction' ? (r() < 0.5 ? -1 : 1) : -(1 + Math.floor(r() * 2))
    out.push({ id: `mv-${i}`, at: daysAgo(now, Math.floor(r() * 21), 9 + Math.floor(r() * 10), Math.floor(r() * 60)), productId: p.id, change, reason, by: r() < 0.5 ? 'Nishu Saxena' : 'Ravi (Staff)', balance: p.stock })
  }
  return out.sort((a, b) => b.at.localeCompare(a.at))
}

export function buildAccounts(now: number): SellerAccount[] {
  return [
    { channel: 'amazon', status: 'Demo Connected', sellerName: 'Mobi Mobiles (Demo)', sellerId: 'DEMO-AMZ-IN-0001', gstin: '07ABCDE1234F1Z5', pickup: 'Lajpat Nagar, New Delhi 110024', lastConnection: daysAgo(now, 0, 9, 31), lastEvent: 'Demo stock sync completed' },
    { channel: 'flipkart', status: 'Demo Connected', sellerName: 'Mobi Mobiles (Demo)', sellerId: 'DEMO-FK-0002', gstin: '07ABCDE1234F1Z5', pickup: 'Lajpat Nagar, New Delhi 110024', lastConnection: daysAgo(now, 0, 9, 31), lastEvent: 'Demo stock sync completed' },
    { channel: 'meesho', status: 'Not Connected', sellerName: 'Mobi Mobiles', sellerId: '—', gstin: '07ABCDE1234F1Z5', pickup: 'Lajpat Nagar, New Delhi 110024', lastEvent: 'Not linked yet' },
    { channel: 'blinkit', status: 'Not Connected', sellerName: 'Mobi Mobiles', sellerId: '—', gstin: '07ABCDE1234F1Z5', pickup: 'Lajpat Nagar, New Delhi 110024', lastEvent: 'Seller Hub onboarding pending' },
    { channel: 'myntra', status: 'Not Connected', sellerName: 'Mobi Mobiles', sellerId: '—', gstin: '07ABCDE1234F1Z5', pickup: '—', lastEvent: 'Optional channel' },
    { channel: 'nykaa', status: 'Not Connected', sellerName: 'Mobi Mobiles', sellerId: '—', gstin: '07ABCDE1234F1Z5', pickup: '—', lastEvent: 'Optional channel' },
  ]
}

export function buildSettings(): Record<ChannelId, ChannelSettings> {
  const s = (id: ChannelId, over: Partial<ChannelSettings>): ChannelSettings => ({
    enabled: true, displayName: 'Mobi Mobiles', handlingDays: 1, markupPct: 0, roundTo9: true, minMarginPct: 5, bufferStock: 1, maxQty: 50,
    autoSyncStock: true, autoSyncPrice: false, syncMinutes: 15, importOrders: true, categoryMap: { ...defaultCategoryMap[id] }, ...over,
  })
  return {
    amazon: s('amazon', {}), flipkart: s('flipkart', { markupPct: -1 }), meesho: s('meesho', { markupPct: -3, handlingDays: 2 }), blinkit: s('blinkit', { markupPct: 2, bufferStock: 2, maxQty: 10, syncMinutes: 5 }),
    myntra: s('myntra', { enabled: false }), nykaa: s('nykaa', { enabled: false }),
  }
}
