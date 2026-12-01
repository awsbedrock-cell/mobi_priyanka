import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadSaved, saveLocal } from '../lib/persist'
import { hi } from './hi'

export type Lang = 'en' | 'hi'

interface LangValue {
  lang: Lang
  setLang: (lang: Lang) => void
  /** Translates a label; text without a Hindi entry is shown as is. */
  t: (text: string) => string
  /** Same as `t`, for props that may hold JSX instead of plain text. */
  tx: <T>(node: T) => T | string
}

const passthrough: LangValue = { lang: 'en', setLang: () => undefined, t: (text) => text, tx: (node) => node }
const LangContext = createContext<LangValue>(passthrough)

/** Translates "Label (3)" style labels by their text part, keeping the count. */
function lookup(text: string) {
  if (hi[text]) return hi[text]
  const counted = /^(.*?) \((\d+)\)$/.exec(text)
  if (counted && hi[counted[1]]) return `${hi[counted[1]]} (${counted[2]})`
  return text
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => loadSaved<Lang>('lang') ?? 'en')
  useEffect(() => {
    saveLocal('lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const setLang = useCallback((next: Lang) => setLangState(next), [])
  const t = useCallback((text: string) => (lang === 'hi' ? lookup(text) : text), [lang])
  const tx = useCallback(<T,>(node: T) => (typeof node === 'string' ? t(node) : node), [t])
  const value = useMemo(() => ({ lang, setLang, t, tx }), [lang, setLang, t, tx])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
