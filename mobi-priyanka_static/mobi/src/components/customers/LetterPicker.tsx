import { cn } from '../../lib/utils'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** Count names by their first letter (A–Z), for the letter picker's enabled state and hints. */
export function countByLetter(names: string[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const name of names) {
    const key = name.trim().charAt(0).toUpperCase()
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

export const startsWithLetter = (name: string, letter: string) => !letter || name.trim().toUpperCase().startsWith(letter)

/**
 * 26 A–Z buttons for finding a customer by the first letter of their name.
 * Letters with nobody under them are disabled; clicking the active letter clears it.
 */
export function LetterPicker({ value, onChange, counts, noun = 'customer', label = 'Find by first letter of the name' }: {
  value: string
  onChange: (letter: string) => void
  counts: Record<string, number>
  noun?: string
  label?: string
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-text-muted">{label}</p>
        {value && (
          <button type="button" onClick={() => onChange('')} className="text-[12px] font-semibold text-primary hover:underline">
            Clear {value}
          </button>
        )}
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(13,minmax(0,1fr))]" role="group" aria-label={`${noun}s by first letter`}>
        {LETTERS.map((letter) => {
          const n = counts[letter] ?? 0
          const on = value === letter
          return (
            <button
              key={letter}
              type="button"
              aria-pressed={on}
              disabled={n === 0}
              onClick={() => onChange(on ? '' : letter)}
              title={n ? `${n} ${noun}${n === 1 ? '' : 's'}` : `No ${noun}s`}
              className={cn(
                'relative h-9 rounded-full border text-[13.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:text-text-subtle/50',
                on ? 'border-primary bg-primary text-primary-fg shadow-card' : 'border-border bg-surface hover:border-primary hover:text-primary',
              )}
            >
              {letter}
              {n > 0 && !on && <span className="absolute -right-0.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary-soft px-1 text-[9.5px] font-bold text-primary">{n}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
