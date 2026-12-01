export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })

export const formatCurrency = (value: number) => inr.format(value)
export const formatCompact = (value: number) => compact.format(value)
export const formatNumber = (value: number) => value.toLocaleString('en-IN')

/** Today's date as YYYY-MM-DD in the viewer's own time zone (toISOString would give the UTC date). */
export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatDate(iso: string, withTime = false) {
  // A plain YYYY-MM-DD is a calendar day: read it as local midnight, not UTC, so it never shifts a day.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso)
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

type DownloadsApi = { save: (req: { filename: string; data: string | Blob }) => Promise<unknown> }
let downloadsApi: Promise<DownloadsApi | null> | null = null
/** The hosted artifact blocks plain download links, so files go through its `downloads` capability when present. */
function getDownloads(): Promise<DownloadsApi | null> {
  if (!downloadsApi) {
    const host = (window as unknown as { claude?: { use?: (name: string) => Promise<DownloadsApi | null> } }).claude
    downloadsApi = host?.use ? host.use('downloads').catch(() => null) : Promise.resolve(null)
  }
  return downloadsApi
}
// Start resolving early so an Export click does not wait for it.
if (typeof window !== 'undefined') setTimeout(() => void getDownloads(), 0)

function saveWithLink(filename: string, csv: string | Blob) {
  const url = URL.createObjectURL(typeof csv === 'string' ? new Blob([csv], { type: 'text/csv' }) : csv)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Offer any generated file to the viewer. Inside the hosted artifact this goes through the
 * downloads capability (the viewer confirms); elsewhere a normal browser download.
 * Resolves 'saved', 'declined' or 'failed'.
 */
export async function downloadFile(filename: string, data: Blob): Promise<'saved' | 'declined' | 'failed'> {
  const downloads = await getDownloads()
  if (!downloads) {
    try { saveWithLink(filename, data); return 'saved' } catch { return 'failed' }
  }
  try {
    await downloads.save({ filename, data })
    return 'saved'
  } catch (error) {
    const code = (error as { code?: string })?.code
    if (code === 'declined') return 'declined'
    return 'failed'
  }
}

export function downloadCsv(filename: string, rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) return
  const headers = Object.keys(rows[0])
  const escape = (value: string | number) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csv = [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))].join('\n')
  void getDownloads().then(async (downloads) => {
    if (!downloads) return saveWithLink(filename, csv)
    try {
      await downloads.save({ filename, data: csv })
    } catch (error) {
      const code = (error as { code?: string })?.code
      if (code !== 'declined' && code !== 'rate_limited') saveWithLink(filename, csv)
    }
  })
}

export const dateRanges = ['All Time', 'Today', 'Last 7 Days', 'Last 30 Days'] as const
export type DateRange = (typeof dateRanges)[number]

/** True when an ISO date falls inside the chosen range, counted back from now. */
export function inDateRange(iso: string, range: DateRange): boolean {
  if (range === 'All Time') return true
  const days = range === 'Today' ? 1 : range === 'Last 7 Days' ? 7 : 30
  return Date.now() - new Date(iso).getTime() <= days * 86_400_000
}
