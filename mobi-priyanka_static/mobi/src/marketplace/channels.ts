/**
 * Marketplace channels for the Marketplace Manager module (demo).
 * Brand colours are third-party identity, kept here as data rather than theme tokens.
 * Portal links open the marketplaces' own official seller sign-in pages; Mobi never signs in for the seller.
 */
export type ChannelId = 'amazon' | 'flipkart' | 'meesho' | 'blinkit' | 'myntra' | 'nykaa'

export interface Channel {
  id: ChannelId
  name: string
  portal: string
  portalUrl: string
  color: string
  fg: string
  mark: string
  core: boolean
  /** Sample marketplace fee used for margin maths in the demo (commission + fixed fees, approx.). */
  feePct: number
  /** How a real connection would be made after approval. */
  integration: string
  orderPrefix: string
  courier: string
}

export const channels: Channel[] = [
  {
    id: 'amazon', name: 'Amazon', portal: 'Amazon Seller Central', portalUrl: 'https://sellercentral.amazon.in/product-search?ref=sw_in_listing',
    color: '#232f3e', fg: '#ff9900', mark: 'a', core: true, feePct: 9, orderPrefix: '403', courier: 'Amazon Easy Ship',
    integration: 'Amazon Selling Partner API (SP-API) with seller authorisation (OAuth / Login with Amazon).',
  },
  {
    id: 'flipkart', name: 'Flipkart', portal: 'Flipkart Seller Hub', portalUrl: 'https://seller.flipkart.com/',
    color: '#2874f0', fg: '#ffe500', mark: 'f', core: true, feePct: 8, orderPrefix: 'OD', courier: 'Ekart Logistics',
    integration: 'Flipkart Marketplace Seller APIs (application approval + seller authorisation).',
  },
  {
    id: 'meesho', name: 'Meesho', portal: 'Meesho Supplier Panel', portalUrl: 'https://supplier.meesho.com/panel/v3/new/growth/mz4wl/home',
    color: '#570a57', fg: '#ffffff', mark: 'm', core: true, feePct: 3, orderPrefix: 'MSO', courier: 'Valmo',
    integration: 'Meesho supported methods (supplier panel bulk catalogue / partner integrations) — to be verified with Meesho.',
  },
  {
    id: 'blinkit', name: 'Blinkit', portal: 'Blinkit Seller Hub', portalUrl: 'https://seller.blinkit.com/',
    color: '#f8cb46', fg: '#0c831f', mark: 'b', core: true, feePct: 14, orderPrefix: 'BLK', courier: 'Blinkit dark store',
    integration: 'Blinkit Seller Hub (category-manager onboarding, purchase-order model) — API access to be verified with Blinkit.',
  },
  {
    id: 'myntra', name: 'Myntra', portal: 'Myntra Partner Portal', portalUrl: 'https://partners.myntra.com/',
    color: '#ff3f6c', fg: '#ffffff', mark: 'm', core: false, feePct: 18, orderPrefix: 'MYN', courier: 'Myntra Logistics',
    integration: 'Optional channel — Myntra partner integration (to be verified).',
  },
  {
    id: 'nykaa', name: 'Nykaa', portal: 'Nykaa Seller Portal', portalUrl: 'https://www.nykaa.com/',
    color: '#fc2779', fg: '#ffffff', mark: 'n', core: false, feePct: 15, orderPrefix: 'NYK', courier: 'Nykaa Logistics',
    integration: 'Optional channel — Nykaa seller integration (to be verified).',
  },
]

export const coreChannels = channels.filter((c) => c.core)
export const channelById = (id: ChannelId) => channels.find((c) => c.id === id)!
export const REGISTERED_MOBILE_MASKED = '+91 ••••• ••192'
