import { FlaskConical, RotateCcw } from 'lucide-react'
import { DEMO, demoNote } from '../../demo/config'
import { resetSaved } from '../../lib/persist'

/** Thin strip under the top bar so every screen is clearly marked as a demo. */
export function DemoBanner() {
  if (!DEMO) return null
  return (
    <div className="border-b border-accent/25 bg-accent-soft">
      <div className="flex h-7 items-center gap-2 px-3 text-[12px] text-text sm:px-4">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-accent" />
        <span className="font-semibold">Demo / Preview</span>
        <span className="hidden min-w-0 truncate text-text-muted md:inline">· {demoNote.banner}</span>
        <span className="min-w-0 truncate text-text-muted md:hidden">· Sample data only</span>
        <button
          type="button"
          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-medium text-text-muted hover:bg-white/60 hover:text-text"
          onClick={() => {
            resetSaved()
            try { window.location.reload() } catch { /* reload blocked */ }
          }}
        >
          <RotateCcw className="h-3 w-3" /> Reset demo
        </button>
      </div>
    </div>
  )
}
