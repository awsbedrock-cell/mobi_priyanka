/** Load a Google font family once (used for page-specific display type). Fails silently offline. */
export function loadGoogleFont(id: string, query: string) {
  if (typeof document === 'undefined' || document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`
  document.head.appendChild(link)
}

/** Outfit: a rounded, friendly geometric face for the Customers pages. */
export const CUSTOMER_FONT = `'Outfit', 'Poppins', system-ui, sans-serif`
export const loadCustomerFont = () => loadGoogleFont('page-font-outfit', 'family=Outfit:wght@400;500;600;700;800')
