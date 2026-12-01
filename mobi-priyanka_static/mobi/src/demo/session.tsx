import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

/**
 * Demo sign-in. In this preview "Continue with Google" does not contact Google: it signs in a sample
 * Store Owner so reviewers can walk through the app. Real Google sign-in (OAuth) needs the Mobi backend.
 */
export interface DemoUser {
  name: string
  email: string
  method: 'google' | 'phone'
}

const KEY = 'mobi:demo:session'
const Ctx = createContext<{ user: DemoUser | null; signIn: (user: DemoUser) => void; signOut: () => void } | null>(null)

function read(): DemoUser | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

export const sampleOwner: DemoUser = { name: 'Nishu Saxena', email: 'owner@mobi-demo.in', method: 'google' }

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(read)
  const signIn = useCallback((next: DemoUser) => {
    setUser(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
  }, [])
  const signOut = useCallback(() => {
    setUser(null)
    try { localStorage.removeItem(KEY) } catch { /* storage blocked */ }
  }, [])
  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemoSession() {
  const value = useContext(Ctx)
  if (!value) throw new Error('useDemoSession must be used inside DemoSessionProvider')
  return value
}
