/**
 * Mock marketplace seller accounts for the demo. Every value here is invented sample data:
 * the IDs start with DEMO- so they can never be mistaken for a real seller account, and nothing
 * here is sent to Amazon, Flipkart or any other marketplace.
 */
import type { PlatformId } from './types'

export interface SellerAccount {
  platform: PlatformId
  sellerId: string
  storeName: string
  legalName: string
  gstin: string
  pickupAddress: string
  fulfilment: string
  since: string
  rating: number
  ratingCount: number
  accountHealth: 'Healthy' | 'At risk' | 'Needs attention'
  /** Seller performance numbers as the marketplace would show them. */
  orderDefectRate: number
  lateDispatchRate: number
  cancellationRate: number
  returnRate: number
  payoutCycle: string
  lastPayout: { date: string; amount: number }
  nextPayout: { date: string; amount: number }
  approvedCategories: string[]
  commission: string
}

const shop = {
  legalName: 'Mobi Mobiles (sample business)',
  gstin: '07AAAAA0000A1Z5',
  pickupAddress: 'Shop 14, Gaffar Market, Karol Bagh, New Delhi 110005 (sample)',
}

export const sellerAccounts: Record<string, SellerAccount> = {
  amazon: { platform: 'amazon', sellerId: 'DEMO-AMZ-IN-0001', storeName: 'Mobi Main Store', ...shop, fulfilment: 'Easy Ship + FBA (2 SKUs)', since: '2023-02-14', rating: 4.6, ratingCount: 1284, accountHealth: 'Healthy', orderDefectRate: 0.4, lateDispatchRate: 1.8, cancellationRate: 0.9, returnRate: 4.2, payoutCycle: 'Every 7 days', lastPayout: { date: '2026-11-12', amount: 108420 }, nextPayout: { date: '2026-11-19', amount: 96350 }, approvedCategories: ['Mobiles', 'Wearables', 'Headphones', 'Mobile accessories'], commission: '5–8% + closing fee' },
  flipkart: { platform: 'flipkart', sellerId: 'DEMO-FK-0002', storeName: 'Mobi Main Store', ...shop, fulfilment: 'Seller fulfilled (Flipkart logistics)', since: '2023-06-01', rating: 4.4, ratingCount: 902, accountHealth: 'Healthy', orderDefectRate: 0.7, lateDispatchRate: 2.4, cancellationRate: 1.3, returnRate: 5.1, payoutCycle: 'Every 7–10 days', lastPayout: { date: '2026-11-10', amount: 84210 }, nextPayout: { date: '2026-11-20', amount: 79860 }, approvedCategories: ['Mobiles', 'Smart wearables', 'Audio', 'Accessories'], commission: '4–9% + fixed fee' },
  myntra: { platform: 'myntra', sellerId: 'DEMO-MYN-0003', storeName: 'Mobi Accessories', ...shop, fulfilment: 'Seller fulfilled', since: '2024-03-20', rating: 4.3, ratingCount: 211, accountHealth: 'At risk', orderDefectRate: 1.6, lateDispatchRate: 3.9, cancellationRate: 2.1, returnRate: 9.4, payoutCycle: 'Every 15 days', lastPayout: { date: '2026-11-01', amount: 31240 }, nextPayout: { date: '2026-11-16', amount: 28900 }, approvedCategories: ['Wearables', 'Headphones'], commission: '12–18%' },
  nykaa: { platform: 'nykaa', sellerId: 'DEMO-NYK-0004', storeName: 'Mobi Accessories', ...shop, fulfilment: 'Seller fulfilled', since: '2024-08-05', rating: 4.2, ratingCount: 96, accountHealth: 'Healthy', orderDefectRate: 0.9, lateDispatchRate: 2.2, cancellationRate: 1.0, returnRate: 6.0, payoutCycle: 'Every 15 days', lastPayout: { date: '2026-11-05', amount: 18760 }, nextPayout: { date: '2026-11-20', amount: 15400 }, approvedCategories: ['Wearables', 'Audio'], commission: '15–20%' },
  meesho: { platform: 'meesho', sellerId: 'DEMO-MSH-0005', storeName: 'Mobi Deals', ...shop, fulfilment: 'Meesho pickup', since: '2024-01-11', rating: 4.1, ratingCount: 640, accountHealth: 'Needs attention', orderDefectRate: 2.3, lateDispatchRate: 4.6, cancellationRate: 3.2, returnRate: 11.8, payoutCycle: 'Every 7 days', lastPayout: { date: '2026-11-11', amount: 22180 }, nextPayout: { date: '2026-11-18', amount: 19740 }, approvedCategories: ['Mobile accessories', 'Chargers', 'Cases'], commission: '0% commission' },
  blinkit: { platform: 'blinkit', sellerId: 'DEMO-BLK-0006', storeName: 'Mobi Quick', ...shop, fulfilment: 'Dark store replenishment', since: '2025-04-02', rating: 4.5, ratingCount: 58, accountHealth: 'Healthy', orderDefectRate: 0.5, lateDispatchRate: 1.1, cancellationRate: 0.6, returnRate: 2.4, payoutCycle: 'Every 7 days', lastPayout: { date: '2026-11-13', amount: 9620 }, nextPayout: { date: '2026-11-20', amount: 11280 }, approvedCategories: ['Chargers', 'Cables', 'Power banks'], commission: '10–15%' },
}
