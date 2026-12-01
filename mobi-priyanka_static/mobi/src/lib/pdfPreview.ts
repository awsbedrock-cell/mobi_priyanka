/**
 * Renders PDF bytes to canvases with pdf.js, so the preview shows the actual PDF file
 * (browser PDF viewers do not run inside the sandboxed artifact frame).
 * A module Worker cannot start from a blob: URL in the sandboxed frame, so pdf.js runs its
 * worker code on the main thread (its supported "fake worker" mode) — fine for a one-to-few page PO.
 */
import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs'
import { getDocument } from 'pdfjs-dist/build/pdf.min.mjs'

function ensureWorker() {
  const g = globalThis as unknown as { pdfjsWorker?: unknown }
  if (!g.pdfjsWorker) g.pdfjsWorker = pdfjsWorker
}

/** Draw every page into `host` (cleared first), scaled to the host's width. */
export async function renderPdfInto(host: HTMLElement, bytes: Uint8Array) {
  ensureWorker()
  const pdf = await getDocument({ data: bytes.slice() }).promise
  host.innerHTML = ''
  const cssWidth = Math.max(280, host.clientWidth || 600)
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: (cssWidth / base.width) * ratio })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    canvas.style.width = '100%'
    canvas.style.height = 'auto'
    canvas.style.display = 'block'
    canvas.className = 'rounded-md bg-white shadow-sm ring-1 ring-black/10'
    canvas.setAttribute('aria-label', `Purchase order PDF, page ${n} of ${pdf.numPages}`)
    host.appendChild(canvas)
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    await page.render({ canvasContext: ctx, viewport, canvas }).promise
  }
  return pdf.numPages
}
