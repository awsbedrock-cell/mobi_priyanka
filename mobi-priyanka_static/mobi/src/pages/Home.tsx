/**
 * Mobi public homepage (before login): a 50/50 split screen.
 * Left, white: logo, one short heading, one tagline, "Get started" and "Log in".
 * Right, brand blue: a large soft circle with the marketplaces (Amazon, Flipkart, Meesho, Blinkit)
 * joined by lines to one orders card. Marketplace marks are Mobi's own lettered badges, not their logos.
 * Signing in (WhatsApp number + OTP) opens in a dialog from either button.
 */
import { ArrowLeft, Check, LayoutDashboard, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/layout/Logo'
import { Modal } from '../components/ui/Modal'
import { useBrand } from '../branding/BrandProvider'
import { initialPlatforms } from '../data/mock'
import { sampleOwner, useDemoSession } from '../demo/session'
import { DEMO } from '../demo/config'
import { cn } from '../lib/utils'

const DEMO_OTP = '123456'
const MARKETS = ['amazon', 'flipkart', 'meesho', 'blinkit']
  .map((id) => initialPlatforms.find((p) => p.id === id))
  .filter((p): p is (typeof initialPlatforms)[number] => Boolean(p))

export default function Home() {
  const navigate = useNavigate()
  const { brand } = useBrand()
  const { user } = useDemoSession()
  const [signin, setSignin] = useState(false)

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-white text-[#0e1a33] md:grid-cols-2">
      {/* Left: white */}
      <section className="flex items-center justify-center px-6 py-12 sm:px-10 md:pb-24 md:pt-10">
        <div className="flex w-full max-w-[420px] flex-col">
          <span className="inline-flex items-center gap-2.5">
            <BrandMark brand={brand} className="h-10 w-10 rounded-xl" />
            <span className="text-[26px] font-extrabold lowercase tracking-[-0.03em] text-primary">{brand.name}</span>
          </span>
          <h1 className="mt-10 text-[34px] font-extrabold leading-[1.12] tracking-[-0.03em] sm:text-[40px]">Run your phone shop</h1>
          <p className="mt-3 text-[17px] text-[#6b7690]">Billing, stock and orders in one app.</p>

          {user ? (
            <button type="button" onClick={() => navigate('/')} className="mt-10 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-[16px] font-bold text-white transition hover:bg-primary-hover">
              <LayoutDashboard className="h-5 w-5" />Open dashboard
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setSignin(true)} className="mt-10 flex h-[54px] w-full items-center justify-center rounded-xl bg-primary text-[16px] font-bold text-white shadow-[0_14px_28px_-16px_rgb(var(--color-primary)/0.9)] transition hover:bg-primary-hover active:bg-primary-active">
                Get started
              </button>
              <p className="mt-6 text-center text-[15px] text-[#6b7690]">
                Already a user?{' '}
                <button type="button" onClick={() => setSignin(true)} className="font-bold text-primary hover:underline">Log in</button>
              </p>
            </>
          )}
          <p className="mt-10 text-center text-[13px]">
            <Link to="/features" className="font-medium text-[#6b7690] hover:text-primary hover:underline">Price &amp; features</Link>
          </p>
        </div>
      </section>

      {/* Right: blue, marketplaces → orders */}
      <section aria-label="Marketplace integrations" className="flex flex-col items-center justify-center gap-8 overflow-hidden bg-primary px-6 py-12 text-white md:gap-7 md:py-10">
        <MarketsVisual />
        <div className="text-center">
          <h2 className="text-[21px] font-bold tracking-[-0.01em] sm:text-[26px]">Connect with every marketplace.</h2>
          <p className="mt-3 text-[15px] text-white/80 sm:text-[16px]">All your online orders in one place.</p>
          <p className="mt-6 text-[11px] text-white/60">Names for reference only. Mobi is not affiliated with these marketplaces.</p>
        </div>
      </section>

      <SignInDialog open={signin} onClose={() => setSignin(false)} />
    </div>
  )
}

/** The reference-style illustration, drawn on a 600×560 stage and scaled down to fit narrow screens. */
function MarketsVisual() {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = box.current
    if (!el) return
    // Fit the width, and on two-column screens also the window height so the whole panel fits on one screen.
    const fit = () => {
      const byW = el.clientWidth / 600
      const byH = window.innerWidth >= 768 ? (window.innerHeight - 300) / 560 : 1
      setScale(Math.max(0.45, Math.min(1, byW, byH)))
    }
    fit()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(el)
    window.addEventListener('resize', fit)
    return () => { ro?.disconnect(); window.removeEventListener('resize', fit) }
  }, [])

  const nodes = [[104, 71], [54, 191], [54, 311], [104, 429]]
  const line = 'absolute bg-white/20'
  return (
    <div ref={box} className="w-full max-w-[600px]" style={{ height: 560 * scale }} aria-hidden>
      <div className="relative h-[560px] w-[600px] origin-top-left" style={{ transform: `scale(${scale})` }}>
        <div className="absolute left-[20px] top-0 h-[560px] w-[560px] rounded-full bg-white/[0.07]" />
        <div className="absolute left-[100px] top-[80px] h-[400px] w-[400px] rounded-full bg-white/[0.07]" />

        <div className={cn(line, 'left-[194px] top-[102px] h-[372px] w-[14px] rounded-[10px]')} />
        <div className={cn(line, 'left-[180px] top-[102px] h-[14px] w-[28px]')} />
        <div className={cn(line, 'left-[130px] top-[222px] h-[14px] w-[78px]')} />
        <div className={cn(line, 'left-[130px] top-[342px] h-[14px] w-[78px]')} />
        <div className={cn(line, 'left-[180px] top-[460px] h-[14px] w-[28px]')} />
        <div className={cn(line, 'left-[194px] top-[282px] h-[14px] w-[112px]')} />

        {MARKETS.map((m, i) => (
          <span key={m.id} className="absolute flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white shadow-[0_0_0_9px_rgb(255_255_255/0.18)]" style={{ left: nodes[i][0], top: nodes[i][1] }} title={m.name}>
            <span className="flex h-11 w-11 items-center justify-center rounded-[13px] text-[23px] font-extrabold lowercase" style={{ background: m.brandColor, color: m.brandFg }}>{m.name[0]}</span>
          </span>
        ))}

        <div className="absolute left-[300px] top-[150px] w-[280px] rounded-[14px] bg-white px-4 pb-4 pt-3.5 text-[#0e1a33] shadow-[0_30px_60px_-26px_rgb(6_20_60/0.6)]">
          <div className="flex gap-1.5">
            <span className="h-[9px] w-[9px] rounded-full bg-[#ff6b6b]" /><span className="h-[9px] w-[9px] rounded-full bg-[#ffc53d]" /><span className="h-[9px] w-[9px] rounded-full bg-[#3dd68c]" />
          </div>
          <div className="mt-3.5 flex items-center gap-3.5 rounded-lg bg-[#f1f4f9] px-3 py-[9px]">
            <span className="h-[7px] w-[70px] rounded bg-[#b8c2d3]" /><span className="h-[7px] w-[50px] rounded bg-[#dce2ec]" />
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {MARKETS.slice(0, 3).map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 rounded-[10px] border border-[#e8ecf3] px-3 py-2.5">
                <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-[#eef3ff]">
                  <svg width="14" height="22" viewBox="0 0 54 86" fill="none"><rect x="2" y="2" width="50" height="82" rx="11" fill="#0E1A33" /><rect x="6" y="9" width="42" height="68" rx="6" fill="rgb(var(--color-primary))" /></svg>
                </span>
                <span className="flex flex-1 flex-col gap-1.5">
                  <span className="h-[7px] rounded bg-[#b8c2d3]" style={{ width: [110, 86, 100][i] }} />
                  <span className="h-[6px] w-[54px] rounded bg-[#dce2ec]" />
                </span>
                <span className="flex h-[22px] w-[22px] items-center justify-center rounded-[7px] text-[12px] font-extrabold lowercase" style={{ background: m.brandColor, color: m.brandFg }}>{m.name[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** WhatsApp number + OTP sign-in, in a dialog. Demo only: no message is sent. */
function SignInDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const { signIn } = useDemoSession()
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [doc, setDoc] = useState<'terms' | 'privacy' | null>(null)
  const digits = phone.replace(/\D/g, '').slice(-10)

  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(digits)) { setError('Enter your 10-digit WhatsApp number.'); return }
    setError('')
    setOtpSent(true)
  }
  const verify = () => {
    if (otp.trim() !== DEMO_OTP) { setError(`That code is not right.${DEMO ? ` In this demo the code is ${DEMO_OTP}.` : ''}`); return }
    signIn({ ...sampleOwner, method: 'phone' })
    let next = '/'
    try { next = sessionStorage.getItem('mobi:after-login') || '/'; sessionStorage.removeItem('mobi:after-login') } catch { /* storage blocked */ }
    onClose()
    navigate(next)
  }
  const close = () => { setDoc(null); onClose() }

  const title = doc === 'privacy' ? 'Privacy Policy' : doc === 'terms' ? 'Terms and Conditions' : 'Log in to your shop'
  return (
    <Modal open={open} onClose={close} title={title} size="md">
      {doc ? (
        <div className="space-y-2 text-[13.5px] text-text-muted">
          {doc === 'privacy' ? (
            <>
              <p>This is a demo of Mobi. Everything you enter is kept only in this browser and is never sent to a server.</p>
              <p>Your WhatsApp number is used only to sign you in to this demo. No message is sent and the number is not stored.</p>
              <p>Clearing your browser data, or "Reset demo" inside the app, removes all of it.</p>
            </>
          ) : (
            <>
              <p>Mobi is shown here as a demo with sample data. Bills, payments and marketplace connections in the demo are simulated and have no legal or financial effect.</p>
              <p>Full terms for the paid service will be shared with your subscription.</p>
            </>
          )}
          <button type="button" onClick={() => setDoc(null)} className="mt-2 inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline"><ArrowLeft className="h-4 w-4" />Back</button>
        </div>
      ) : (
        <div>
          <p className="text-[15px] text-[#4b5563]">{otpSent ? <>Enter the 6-digit code sent to <b className="text-[#111827]">+91 {digits}</b></> : 'Enter your WhatsApp number. We will send a 6‑digit code.'}</p>
          <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); if (otpSent) verify(); else sendOtp() }} noValidate>
            <div>
              <label htmlFor="wa-number" className="mb-1.5 block text-[14px] font-semibold text-[#111827]">WhatsApp number</label>
              <div className={cn('flex h-14 items-center rounded-xl border bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15', error && !otpSent ? 'border-error' : 'border-[#d1d5db]', otpSent && 'bg-[#f9fafb]')}>
                <span className="flex h-full items-center border-r border-[#e5e7eb] px-4 text-[17px] font-semibold text-[#374151]">+91</span>
                <input
                  id="wa-number" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} disabled={otpSent} autoFocus
                  onChange={(e) => { setPhone(e.target.value.replace(/[^\d ]/g, '').slice(0, 11)); setError('') }}
                  className="h-full min-w-0 flex-1 bg-transparent px-4 text-[19px] font-medium tracking-[0.04em] outline-none placeholder:font-normal placeholder:text-[#9ca3af] disabled:text-[#6b7280]"
                />
                {otpSent && <button type="button" onClick={() => { setOtpSent(false); setOtp(''); setError('') }} className="mr-3 text-[14px] font-semibold text-primary hover:underline">Change</button>}
              </div>
            </div>

            {otpSent && (
              <div>
                <label htmlFor="otp" className="mb-1.5 block text-[14px] font-semibold text-[#111827]">6-digit code</label>
                <div className={cn('flex h-14 items-center gap-3 rounded-xl border bg-white px-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15', error ? 'border-error' : 'border-[#d1d5db]')}>
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[#6b7280]" />
                  <input id="otp" autoFocus inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }} className="h-full min-w-0 flex-1 bg-transparent text-[20px] tracking-[0.4em] outline-none placeholder:text-[#d1d5db]" />
                </div>
                {DEMO && <p className="mt-1.5 text-[13px] text-[#6b7280]">Demo: no message is sent. Use code <b className="text-[#111827]">{DEMO_OTP}</b>.</p>}
              </div>
            )}

            {error && <p role="alert" className="text-[13.5px] font-medium text-error">{error}</p>}

            <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[16px] font-semibold text-white transition hover:bg-primary-hover active:bg-primary-active">
              {otpSent ? <><Check className="h-5 w-5" />Verify and continue</> : 'Get OTP'}
            </button>
          </form>
          <p className="mt-4 text-center text-[13px] text-[#6b7280]">
            <Link to="/login" onClick={onClose} className="font-medium text-[#374151] hover:text-primary hover:underline">Other ways to log in</Link>
          </p>
          <p className="mt-3 text-center text-[12.5px] text-[#6b7280]">
            By continuing you agree to the{' '}
            <button type="button" onClick={() => setDoc('terms')} className="font-medium text-[#374151] underline underline-offset-2 hover:text-primary">Terms</button>
            {' and '}
            <button type="button" onClick={() => setDoc('privacy')} className="font-medium text-[#374151] underline underline-offset-2 hover:text-primary">Privacy Policy</button>.
          </p>
        </div>
      )}
    </Modal>
  )
}
