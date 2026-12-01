/**
 * Demo / Preview mode for management reviews.
 * Everything runs on the sample data in src/data (mock.ts, business.ts, photos.ts) and is kept
 * in this browser under its own storage prefix. No marketplace API, payment gateway or backend is called.
 * Set DEMO to false when the real platform integration is wired in.
 */
export const DEMO = true

export const DEMO_STORAGE_PREFIX = 'mobi:demo:v1:'

/** How a marketplace's link state is described while the app runs on sample data. */
export const channelState = (connected: boolean) => (connected ? 'Demo channel' : 'Off')

export const demoNote = {
  banner: 'Demo preview with sample data. Marketplace connections are simulated and no real payments are processed.',
  payment: 'Demo: no money is collected. The bill is saved as sample data only.',
  channel: 'Simulated with sample data. Real API connection comes with platform integration.',
}
