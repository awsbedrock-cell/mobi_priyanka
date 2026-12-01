import { useLang } from '../../i18n'
import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn, initials } from '../../lib/utils'
import type { Tone } from './Badge'
import { Card } from './Card'

const iconTones: Record<Tone, string> = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-error-soft text-error',
  info: 'bg-info-soft text-info',
  neutral: 'bg-surface-muted text-text-muted',
}

export function IconTile({ tone = 'primary', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconTones[tone], className)}>{children}</span>
}

interface StatCardProps {
  label: string
  value: ReactNode
  icon: ReactNode
  tone?: Tone
  delta?: number
  hint?: string
}

/** Pastel stat rows in the reference style: icon on the left, bold value, small label. */
const statTones: Record<Tone, { row: string; icon: string }> = {
  primary: { row: 'bg-[#efeefe] dark:bg-[#26253d]', icon: 'text-[#5b54d6]' },
  success: { row: 'bg-[#e3f5e9] dark:bg-[#1c3326]', icon: 'text-[#1f9d55]' },
  warning: { row: 'bg-[#fff4dc] dark:bg-[#3a2f17]', icon: 'text-[#e08a00]' },
  error: { row: 'bg-[#fde2e4] dark:bg-[#3d1f24]', icon: 'text-[#d6344d]' },
  info: { row: 'bg-[#e3f0fd] dark:bg-[#1b2c40]', icon: 'text-[#2f7bd8]' },
  neutral: { row: 'bg-[#f3ece4] dark:bg-[#33291f]', icon: 'text-[#8a5a2b]' },
}

export function StatCard({ label, value, icon, tone = 'primary', delta, hint }: StatCardProps) {
  const { tx } = useLang()
  const c = statTones[tone]
  return (
    <div className="min-w-0 rounded-xl bg-surface p-1.5 shadow-card">
      <div className={cn('flex h-full min-w-0 items-center gap-3 rounded-lg px-3 py-2.5', c.row)}>
        <span className={cn('shrink-0 [&>svg]:h-5 [&>svg]:w-5', c.icon)}>{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
            <p className="truncate text-[17px] font-bold leading-tight tabular-nums text-text">{value}</p>
            {delta !== undefined && (
              <span className={cn('inline-flex items-center gap-0.5 text-[11px] font-semibold', delta >= 0 ? 'text-success' : 'text-error')}>
                {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(delta)}%
              </span>
            )}
          </div>
          <p className="truncate text-[11.5px] text-text-muted">{tx(label)}</p>
          {hint && <p className="truncate text-[11px] text-text-subtle">{hint}</p>}
        </div>
      </div>
    </div>
  )
}

interface Crumb {
  label: string
  to?: string
}

interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  crumbs?: Crumb[]
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, crumbs, actions }: PageHeaderProps) {
  const { tx } = useLang()
  return (
    <div className="mb-3 flex flex-col gap-2.5 rounded-xl bg-surface px-3.5 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-xs font-medium text-text-muted">
            {crumbs.map((crumb, index) => (
              <span key={crumb.label} className="inline-flex items-center gap-1">
                {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-text-subtle" />}
                {crumb.to ? (
                  <Link to={crumb.to} className="text-primary hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  crumb.label
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="flex items-center gap-2 text-[17px] font-bold leading-tight tracking-[-0.01em] sm:text-[18px]"><span aria-hidden className="h-4 w-1 rounded-full bg-primary" />{tx(title)}</h1>
        {subtitle && <p className="mt-0.5 max-w-3xl text-[12.5px] text-text-muted">{tx(subtitle)}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const avatarTones = ['bg-primary-soft text-primary', 'bg-success-soft text-success', 'bg-warning-soft text-warning', 'bg-info-soft text-info', 'bg-error-soft text-error']

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const tone = avatarTones[name.charCodeAt(0) % avatarTones.length]
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-9 w-9 text-xs', lg: 'h-14 w-14 text-lg' }
  return <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', tone, sizes[size])}>{initials(name)}</span>
}

/** Toolbar row above tables: wraps cleanly on small screens. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center sm:p-4', className)}>{children}</div>
}
