import { useId, useState, type PointerEvent } from 'react'
import { cn } from '../../lib/utils'

export interface SeriesPoint {
  label: string
  value: number
  /** Same slot in the previous period, drawn as a dashed comparison line. */
  previous?: number
}

const W = 100
const H = 40

/** Smooth curve through the points (Catmull–Rom converted to cubic Béziers). */
function smooth(points: Array<[number, number]>) {
  if (points.length < 2) return ''
  let d = `M${points[0][0]},${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[Math.max(0, i - 1)]
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    const [x3, y3] = points[Math.min(points.length - 1, i + 2)]
    const c1x = x1 + (x2 - x0) / 6
    const c1y = y1 + (y2 - y0) / 6
    const c2x = x2 - (x3 - x1) / 6
    const c2y = y2 - (y3 - y1) / 6
    d += ` C${c1x.toFixed(2)},${Math.min(H, c1y).toFixed(2)} ${c2x.toFixed(2)},${Math.min(H, c2y).toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}`
  }
  return d
}

function niceMax(value: number) {
  const pow = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow * 4 >= value) ?? 10
  return step * pow * 4
}

/** Area chart with a dashed previous-period line, gridlines and a hover/tap readout. */
export function AreaChart({
  data,
  format,
  height = 'h-64',
  currentLabel = 'This period',
  previousLabel = 'Previous period',
}: {
  data: readonly SeriesPoint[]
  format: (value: number) => string
  height?: string
  currentLabel?: string
  previousLabel?: string
}) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const hasPrev = data.some((p) => p.previous !== undefined)
  const max = niceMax(Math.max(...data.map((p) => Math.max(p.value, p.previous ?? 0))))
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * W
  const y = (v: number) => H - (v / max) * H
  const cur = data.map((p, i) => [x(i), y(p.value)] as [number, number])
  const prev = data.map((p, i) => [x(i), y(p.previous ?? 0)] as [number, number])
  const line = smooth(cur)
  const ticks = [1, 0.75, 0.5, 0.25, 0]
  const every = Math.max(1, Math.ceil(data.length / 7))
  const at = hover ?? data.length - 1
  const point = data[at]

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((event.clientX - box.left) / box.width) * (data.length - 1)))))
  }

  return (
    <div>
      <div className="flex gap-3">
        <div className={cn('flex flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-text-subtle', height)}>
          {ticks.map((t) => <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">{format(max * t)}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative cursor-crosshair touch-pan-y" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)}>
            <div className={cn('relative', height, 'pb-6')}>
              <div className="relative h-full">
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="Sales over time">
                  <defs>
                    <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" className="[stop-color:rgb(var(--color-primary))]" stopOpacity="0.22" />
                      <stop offset="100%" className="[stop-color:rgb(var(--color-primary))]" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {ticks.map((t) => <line key={t} x1="0" x2={W} y1={H - H * t} y2={H - H * t} className={t === 0 ? 'stroke-border-strong' : 'stroke-border'} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
                  {hasPrev && <path d={smooth(prev)} fill="none" className="stroke-text-subtle/70" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
                  <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${id})`} />
                  <path d={line} fill="none" className="stroke-primary" strokeWidth="2.25" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                {hover !== null && <span className="pointer-events-none absolute inset-y-0 w-px bg-text/15" style={{ left: `${x(at)}%` }} />}
                {hasPrev && point.previous !== undefined && <span className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-text-subtle" style={{ left: `${x(at)}%`, top: `${(y(point.previous) / H) * 100}%` }} />}
                <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-surface bg-primary shadow-[0_0_0_4px_rgb(var(--color-primary)/0.15)]" style={{ left: `${x(at)}%`, top: `${(y(point.value) / H) * 100}%` }} />
                {hover !== null && <div
                  className="pointer-events-none absolute top-0 z-10 min-w-[150px] -translate-x-1/2 rounded-lg bg-chrome px-3 py-2 text-[12px] text-chrome-fg shadow-pop"
                  style={{ left: `clamp(80px, ${x(at)}%, calc(100% - 80px))` }}
                >
                  <p className="font-medium text-chrome-muted">{point.label}</p>
                  <p className="mt-1 flex items-center justify-between gap-4"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#a98bf0]" />{currentLabel}</span><span className="font-semibold tabular-nums">{format(point.value)}</span></p>
                  {hasPrev && point.previous !== undefined && (
                    <p className="mt-0.5 flex items-center justify-between gap-4 text-chrome-muted"><span className="flex items-center gap-1.5"><span className="h-0.5 w-2 bg-chrome-muted" />{previousLabel}</span><span className="tabular-nums">{format(point.previous)}</span></p>
                  )}
                </div>}
              </div>
              <div className="absolute inset-x-0 bottom-0 flex justify-between text-[11px] text-text-subtle">
                {data.map((p, i) => (i % every === 0 || i === data.length - 1 ? <span key={p.label} className={cn('tabular-nums', i === at && 'font-semibold text-text')}>{p.label}</span> : null))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Tiny trend line for KPI cards. */
export function Sparkline({ values, className, tone = 'primary' }: { values: number[]; className?: string; tone?: 'primary' | 'success' | 'warning' | 'error' }) {
  const id = useId()
  const max = Math.max(...values)
  const min = Math.min(...values)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 4 - ((v - min) / Math.max(1, max - min)) * (H - 8)] as [number, number])
  const d = smooth(pts)
  const stroke = { primary: 'stroke-primary', success: 'stroke-success', warning: 'stroke-warning', error: 'stroke-error' }[tone]
  const stop = { primary: '[stop-color:rgb(var(--color-primary))]', success: '[stop-color:rgb(var(--color-success))]', warning: '[stop-color:rgb(var(--color-warning))]', error: '[stop-color:rgb(var(--color-error))]' }[tone]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cn('h-10 w-full overflow-visible', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" className={stop} stopOpacity="0.18" />
          <stop offset="100%" className={stop} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${W},${H} L0,${H} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" className={stroke} strokeWidth="1.75" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
