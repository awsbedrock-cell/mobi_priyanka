// Minimal router with the react-router-dom API surface Mobi uses.
// Published pages only pass a plain #name between the link and the page (no #/path), so each route is
// written to the hash as a bookmarkable name: /pos -> #pos, /ecommerce/sync-logs -> #ecommerce--sync-logs.
import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ReactElement, type ReactNode } from 'react'

type Loc = { pathname: string; search: string }
type Nav = { loc: Loc; go: (to: string, replace?: boolean) => void }
const NavCtx = createContext<Nav>({ loc: { pathname: '/', search: '' }, go: () => undefined })
const ParamsCtx = createContext<Record<string, string>>({})
const OutletCtx = createContext<ReactNode>(null)

const split = (to: string): Loc => {
  const [p, ...q] = to.split('?')
  return { pathname: p.startsWith('/') ? p : '/' + p, search: q.length ? '?' + q.join('?') : '' }
}

/** Hash names the artifact host keeps for itself, renamed on the way in and out. */
const reserved: Record<string, string> = { settings: 'shop-settings', sidebar: 'shop-sidebar', customize: 'shop-customize', upgrade: 'shop-upgrade', downloads: 'shop-downloads' }
const unreserved = Object.fromEntries(Object.entries(reserved).map(([k, v]) => [v, k]))

/** /ecommerce/platform/amazon -> ecommerce--platform--amazon, / -> dashboard */
export function toHash(pathname: string) {
  const segs = pathname.split('/').filter(Boolean)
  if (!segs.length) return 'dashboard'
  if (reserved[segs[0]]) segs[0] = reserved[segs[0]]
  return segs.map((s) => s.replace(/[^A-Za-z0-9-]/g, '')).join('--')
}
export function fromHash(hash: string) {
  const name = hash.replace(/^#/, '')
  if (!name || name === 'dashboard' || !/^[A-Za-z0-9-]+$/.test(name)) return '/'
  const segs = name.split('--')
  if (unreserved[segs[0]]) segs[0] = unreserved[segs[0]]
  return '/' + segs.join('/')
}
const readHash = (): Loc => {
  try {
    return { pathname: fromHash(window.location.hash), search: '' }
  } catch {
    return { pathname: '/', search: '' }
  }
}

export function HashRouter({ children }: { children: ReactNode }) {
  const [loc, setLoc] = useState<Loc>(readHash)
  const go = useCallback((to: string, replace?: boolean) => {
    const next = split(to)
    setLoc(next)
    const hash = '#' + toHash(next.pathname)
    try {
      if (window.location.hash === hash) return
      if (replace) window.history.replaceState(null, '', hash)
      else window.location.hash = hash
    } catch {
      /* the page keeps working from state */
    }
  }, [])
  useEffect(() => {
    const onHash = () => setLoc((current) => {
      const next = readHash()
      return next.pathname === current.pathname ? current : next
    })
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return <NavCtx.Provider value={{ loc, go }}>{children}</NavCtx.Provider>
}

interface RouteProps { path?: string; index?: boolean; element?: ReactNode; children?: ReactNode }
export function Route(_props: RouteProps): null { return null }
export function Routes({ children }: { children: ReactNode }) {
  const { loc } = useContext(NavCtx)
  const chain = match(toDefs(children), loc.pathname.split('/').filter(Boolean))
  if (!chain) return null
  const params: Record<string, string> = Object.assign({}, ...chain.map((c) => c.params))
  const render = (i: number): ReactNode => (i >= chain.length ? null : <OutletCtx.Provider value={render(i + 1)}>{chain[i].def.element ?? <Outlet />}</OutletCtx.Provider>)
  return <ParamsCtx.Provider value={params}>{render(0)}</ParamsCtx.Provider>
}

interface Def { path?: string; index?: boolean; element?: ReactNode; children: Def[] }
function toDefs(children: ReactNode): Def[] {
  const out: Def[] = []
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return
    const p = (c as ReactElement<RouteProps>).props
    out.push({ path: p.path, index: p.index, element: p.element, children: toDefs(p.children) })
  })
  return out
}
function match(defs: Def[], segs: string[]): { def: Def; params: Record<string, string> }[] | null {
  const ordered = [...defs].sort((a, b) => Number(a.path === '*') - Number(b.path === '*'))
  for (const def of ordered) {
    if (def.index) {
      if (segs.length === 0) return [{ def, params: {} }]
      continue
    }
    const pat = (def.path ?? '').split('/').filter(Boolean)
    const params: Record<string, string> = {}
    let n = 0
    let ok = true
    let splat = false
    for (const part of pat) {
      if (part === '*') { splat = true; n = segs.length; break }
      if (n >= segs.length) { ok = false; break }
      if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(segs[n])
      else if (part !== segs[n]) { ok = false; break }
      n++
    }
    if (!ok) continue
    const rest = segs.slice(n)
    if (def.children.length) {
      const sub = match(def.children, rest)
      if (sub) return [{ def, params }, ...sub]
      if (rest.length === 0) return [{ def, params }]
    } else if (rest.length === 0 || splat) return [{ def, params }]
  }
  return null
}

export const Outlet = () => <>{useContext(OutletCtx)}</>
export const useParams = () => useContext(ParamsCtx)
export const useLocation = () => useContext(NavCtx).loc
export const useNavigate = () => {
  const { go } = useContext(NavCtx)
  return useCallback((to: string, opts?: { replace?: boolean }) => go(to, opts?.replace), [go])
}
type Init = URLSearchParams | Record<string, string> | string
export function useSearchParams(): [URLSearchParams, (next: Init | ((p: URLSearchParams) => Init), opts?: { replace?: boolean }) => void] {
  const { loc, go } = useContext(NavCtx)
  const params = useMemo(() => new URLSearchParams(loc.search), [loc.search])
  const set = useCallback(
    (next: Init | ((p: URLSearchParams) => Init), opts?: { replace?: boolean }) => {
      const value = typeof next === 'function' ? next(new URLSearchParams(loc.search)) : next
      const qs = new URLSearchParams(value as ConstructorParameters<typeof URLSearchParams>[0]).toString()
      go(loc.pathname + (qs ? '?' + qs : ''), opts?.replace)
    },
    [go, loc.pathname, loc.search],
  )
  return [params, set]
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string }
export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { go } = useContext(NavCtx)
  return (
    <a
      {...rest}
      href={'#' + toHash(split(to).pathname)}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        go(to)
      }}
    >
      {children}
    </a>
  )
}
type NavLinkProps = Omit<LinkProps, 'className' | 'children'> & {
  end?: boolean
  className?: string | ((s: { isActive: boolean }) => string)
  children?: ReactNode | ((s: { isActive: boolean }) => ReactNode)
}
export function NavLink({ to, end, className, children, ...rest }: NavLinkProps) {
  const { loc } = useContext(NavCtx)
  const target = split(to).pathname
  const isActive = loc.pathname === target || (!end && target !== '/' && loc.pathname.startsWith(target + '/'))
  return (
    <Link to={to} {...rest} className={typeof className === 'function' ? className({ isActive }) : className} aria-current={isActive ? 'page' : undefined}>
      {typeof children === 'function' ? children({ isActive }) : children}
    </Link>
  )
}
