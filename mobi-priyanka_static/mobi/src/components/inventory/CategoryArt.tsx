/**
 * Clean product illustrations for the Inventory category tiles (drawn for Mobi, no third-party images).
 * Each is a 120×120 SVG on a white tile.
 */
import type { ReactElement } from 'react'

const S = ({ children, label }: { children: ReactElement | ReactElement[]; label: string }) => (
  <svg viewBox="0 0 120 120" role="img" aria-label={label} className="h-full w-full">{children}</svg>
)

export const categoryArt: Record<string, () => ReactElement> = {
  mobiles: () => (
    <S label="Mobile phone">
      <defs><linearGradient id="ca-ph" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dbeafe" /><stop offset=".55" stopColor="#93c5fd" /><stop offset="1" stopColor="#bfdbfe" /></linearGradient></defs>
      <rect x="38" y="8" width="44" height="104" rx="9" fill="#1f2937" />
      <rect x="41" y="11" width="38" height="98" rx="7" fill="url(#ca-ph)" />
      <rect x="53" y="14" width="14" height="4" rx="2" fill="#111827" />
      <circle cx="60" cy="62" r="16" fill="#60a5fa" opacity=".45" /><circle cx="54" cy="52" r="10" fill="#e0f2fe" opacity=".8" />
    </S>
  ),
  'smart-tvs': () => (
    <S label="Smart TV">
      <rect x="8" y="26" width="104" height="62" rx="3" fill="#111827" />
      <rect x="11" y="29" width="98" height="56" fill="#1e293b" />
      {[0, 1, 2, 3].map((i) => <rect key={`a${i}`} x={26 + i * 20} y={44} width="17" height="11" rx="1.5" fill={['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'][i]} />)}
      {[0, 1, 2, 3].map((i) => <rect key={`b${i}`} x={26 + i * 20} y={59} width="17" height="11" rx="1.5" fill={['#a855f7', '#14b8a6', '#f97316', '#e11d48'][i]} />)}
      <rect x="15" y="34" width="7" height="40" rx="1.5" fill="#334155" />
      <path d="M28 88 l-6 8 M92 88 l6 8" stroke="#374151" strokeWidth="3" strokeLinecap="round" />
    </S>
  ),
  acs: () => (
    <S label="Air conditioner">
      <defs><linearGradient id="ca-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" stopOpacity=".7" /><stop offset="1" stopColor="#7dd3fc" stopOpacity="0" /></linearGradient></defs>
      <rect x="10" y="30" width="100" height="30" rx="7" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="14" y="52" width="92" height="4" rx="2" fill="#e2e8f0" />
      <rect x="52" y="38" width="16" height="5" rx="1.5" fill="#334155" />
      <path d="M20 60 L14 98 H106 L100 60 Z" fill="url(#ca-air)" />
      {[30, 46, 62, 78, 94].map((x) => <path key={x} d={`M${x} 64 q-3 14 0 28`} stroke="#bae6fd" strokeWidth="2" fill="none" />)}
    </S>
  ),
  smartwatches: () => (
    <S label="Smart watch">
      <rect x="44" y="6" width="32" height="30" rx="6" fill="#e5e7eb" /><rect x="44" y="84" width="32" height="30" rx="6" fill="#e5e7eb" />
      <rect x="36" y="28" width="48" height="60" rx="12" fill="#d1d5db" />
      <rect x="40" y="32" width="40" height="52" rx="9" fill="#111827" />
      {[[50, 44, '#ef4444'], [60, 42, '#f59e0b'], [70, 44, '#22c55e'], [48, 56, '#3b82f6'], [60, 56, '#a855f7'], [72, 56, '#ec4899'], [50, 68, '#14b8a6'], [60, 70, '#f97316'], [70, 68, '#84cc16']].map(([x, y, c]) => <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r="4.2" fill={c as string} />)}
      <rect x="84" y="46" width="4" height="10" rx="2" fill="#9ca3af" />
    </S>
  ),
  earpods: () => (
    <S label="Earpods">
      <g transform="translate(26 18)"><ellipse cx="14" cy="16" rx="13" ry="14" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="2" /><ellipse cx="17" cy="16" rx="4" ry="6" fill="#111827" /><rect x="8" y="26" width="9" height="56" rx="4.5" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="2" /><rect x="9" y="76" width="7" height="4" rx="2" fill="#d1d5db" /></g>
      <g transform="translate(64 18)"><ellipse cx="16" cy="16" rx="13" ry="14" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="2" /><ellipse cx="13" cy="16" rx="4" ry="6" fill="#111827" /><rect x="13" y="26" width="9" height="56" rx="4.5" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="2" /><rect x="14" y="76" width="7" height="4" rx="2" fill="#d1d5db" /></g>
    </S>
  ),
  laptops: () => (
    <S label="Laptop">
      <rect x="18" y="24" width="84" height="56" rx="4" fill="#111827" />
      <rect x="22" y="28" width="76" height="48" fill="#7dd3fc" />
      <path d="M22 76 L98 28 V76 Z" fill="#38bdf8" />
      <path d="M6 82 H114 L108 92 H12 Z" fill="#1f2937" />
      <rect x="50" y="83" width="20" height="3" rx="1.5" fill="#4b5563" />
    </S>
  ),
  tabs: () => (
    <S label="Tablet">
      <rect x="28" y="12" width="64" height="96" rx="8" fill="#111827" />
      <rect x="32" y="16" width="56" height="88" rx="4" fill="#f3f4f6" />
      <path d="M32 60 q14 -12 28 -2 t28 -4 V76 q-14 10 -28 2 t-28 2 Z" fill="#facc15" />
      <path d="M32 72 q14 -10 28 -1 t28 -3 V88 q-14 8 -28 1 t-28 2 Z" fill="#ec4899" />
      <path d="M32 84 q14 -8 28 0 t28 -2 V104 H32 Z" fill="#3b82f6" />
    </S>
  ),
  headphones: () => (
    <S label="Headphones">
      <path d="M24 70 V58 a36 36 0 0 1 72 0 V70" fill="none" stroke="#f87171" strokeWidth="12" strokeLinecap="round" />
      <rect x="16" y="62" width="22" height="38" rx="10" fill="#111827" /><rect x="82" y="62" width="22" height="38" rx="10" fill="#111827" />
      <rect x="32" y="66" width="10" height="30" rx="5" fill="#f87171" /><rect x="78" y="66" width="10" height="30" rx="5" fill="#f87171" />
    </S>
  ),
  neckbands: () => (
    <S label="Neckband">
      <path d="M26 58 C20 96 100 96 94 58" fill="none" stroke="#111827" strokeWidth="6" />
      <path d="M26 58 C24 40 30 28 40 24 M94 58 C96 40 90 28 80 24" fill="none" stroke="#111827" strokeWidth="4" />
      <rect x="20" y="52" width="12" height="26" rx="6" fill="#38bdf8" /><rect x="88" y="52" width="12" height="26" rx="6" fill="#38bdf8" />
      <path d="M40 24 q8 0 6 14 M80 24 q-8 0 -6 14" stroke="#111827" strokeWidth="2" fill="none" />
      <ellipse cx="46" cy="42" rx="4" ry="6" fill="#38bdf8" /><ellipse cx="74" cy="42" rx="4" ry="6" fill="#38bdf8" />
    </S>
  ),
  earphones: () => (
    <S label="Earphones">
      <path d="M40 40 C40 70 58 80 60 112 M80 30 C80 64 62 80 60 112" stroke="#374151" strokeWidth="2.5" fill="none" />
      <ellipse cx="36" cy="34" rx="11" ry="9" fill="#6b7280" /><ellipse cx="28" cy="34" rx="5" ry="6" fill="#111827" />
      <ellipse cx="84" cy="24" rx="11" ry="9" fill="#6b7280" /><ellipse cx="92" cy="24" rx="5" ry="6" fill="#111827" />
      <rect x="56" y="78" width="8" height="18" rx="4" fill="#111827" /><rect x="58" y="104" width="4" height="10" rx="1" fill="#9ca3af" />
    </S>
  ),
  speakers: () => (
    <S label="Speaker">
      <rect x="18" y="34" width="84" height="54" rx="22" fill="#2563eb" />
      <circle cx="60" cy="61" r="20" fill="#1e3a8a" /><circle cx="60" cy="61" r="12" fill="#3b82f6" />
      <rect x="22" y="56" width="6" height="10" rx="3" fill="#f97316" />
      <path d="M40 34 q20 -12 40 0" stroke="#1e3a8a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </S>
  ),
  chargers: () => (
    <S label="Charger">
      <rect x="30" y="26" width="46" height="56" rx="8" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={36 + i * 9} y="66" width="6" height="9" rx="1" fill="#334155" />)}
      <rect x="40" y="14" width="5" height="14" rx="1.5" fill="#9ca3af" /><rect x="61" y="14" width="5" height="14" rx="1.5" fill="#9ca3af" />
      <path d="M76 56 C100 56 98 96 74 98 C58 100 52 108 54 114" stroke="#e5e7eb" strokeWidth="5" fill="none" strokeLinecap="round" />
    </S>
  ),
  covers: () => (
    <S label="Phone cover">
      <rect x="34" y="8" width="52" height="104" rx="12" fill="#111827" />
      <rect x="40" y="14" width="40" height="92" rx="8" fill="#1f2937" />
      <rect x="44" y="18" width="18" height="22" rx="5" fill="#0b0f19" />
      <circle cx="49" cy="24" r="3" fill="#374151" /><circle cx="57" cy="24" r="3" fill="#374151" /><circle cx="49" cy="33" r="3" fill="#374151" />
      <rect x="86" y="34" width="3" height="14" rx="1.5" fill="#374151" />
    </S>
  ),
  glass: () => (
    <S label="Screen guard glass">
      <defs><linearGradient id="ca-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0f9ff" /><stop offset=".5" stopColor="#e0f2fe" /><stop offset="1" stopColor="#bae6fd" /></linearGradient></defs>
      <rect x="40" y="12" width="44" height="96" rx="9" fill="#1f2937" />
      <rect x="30" y="18" width="46" height="96" rx="9" fill="url(#ca-gl)" stroke="#7dd3fc" strokeWidth="2" opacity=".95" />
      <rect x="47" y="23" width="12" height="3.5" rx="1.75" fill="#7dd3fc" />
      <path d="M38 40 L54 28 M38 58 L66 36 M44 76 L70 56" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity=".9" />
      <circle cx="86" cy="100" r="11" fill="#22c55e" /><path d="M81 100 l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </S>
  ),
}
