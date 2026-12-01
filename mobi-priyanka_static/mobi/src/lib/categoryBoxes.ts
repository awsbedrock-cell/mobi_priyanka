import { Headphones, LayoutGrid, PlugZap, ShieldCheck, Smartphone, SquareStack, Watch } from 'lucide-react'
import type { Product } from '../data/types'
import { itemTypeOf } from './itemTypes'

/** Shop-friendly category boxes on the Products page; the slug makes each one a bookmarkable page (#products--category--mobiles). */
export const categoryBoxes: Array<{ slug: string; label: string; hint: string; icon: typeof Smartphone; test: (p: Product) => boolean }> = [
  { slug: '', label: 'All products', hint: 'Everything in the shop', icon: LayoutGrid, test: () => true },
  { slug: 'mobiles', label: 'Mobiles', hint: 'Smartphones', icon: Smartphone, test: (p) => p.category === 'Smartphones' },
  { slug: 'earphones', label: 'Earphones', hint: 'Earbuds, headphones, speakers', icon: Headphones, test: (p) => p.category === 'Audio' },
  { slug: 'smartwatches', label: 'Smartwatches', hint: 'Watches & bands', icon: Watch, test: (p) => p.category === 'Wearables' },
  { slug: 'chargers', label: 'Chargers', hint: 'Adapters, cables, power banks', icon: PlugZap, test: (p) => p.category === 'Chargers' },
  { slug: 'covers', label: 'Covers', hint: 'Cases and back covers', icon: ShieldCheck, test: (p) => p.category === 'Accessories' && itemTypeOf(p) !== 'glass' },
  { slug: 'glass', label: 'Glass', hint: 'Tempered glass, screen guards', icon: SquareStack, test: (p) => itemTypeOf(p) === 'glass' },
]
