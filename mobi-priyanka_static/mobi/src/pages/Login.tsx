import { ArrowLeft, FlaskConical, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/layout/Logo'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useBrand } from '../branding/BrandProvider'
import { productPhotos } from '../data/photos'
import { sampleOwner, useDemoSession } from '../demo/session'
import { GoogleMark } from './Features'

const DEMO_OTP = '123456'

export default function Login() {
  const navigate = useNavigate()
  const { brand } = useBrand()
  const { signIn } = useDemoSession()
  const [googleOpen, setGoogleOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')

  const finish = (method: 'google' | 'phone') => {
    signIn({ ...sampleOwner, method })
    let next = '/'
    try {
      next = sessionStorage.getItem('mobi:after-login') || '/'
      sessionStorage.removeItem('mobi:after-login')
    } catch { /* storage blocked */ }
    navigate(next)
  }

  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) return setError('Enter a 10-digit Indian mobile number.')
    setError('')
    setOtpSent(true)
  }
  const verify = () => {
    if (otp.trim() !== DEMO_OTP) return setError(`That code is not right. In this demo the code is ${DEMO_OTP}.`)
    finish('phone')
  }

  return (
    <div className="grid grid-cols-1 min-h-dvh bg-surface lg:grid-cols-[1fr_1.05fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-chrome p-10 text-chrome-fg lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-32 top-10 h-[460px] w-[460px] rounded-full bg-primary/50 blur-[120px]" />
        <Link to="/home" className="relative flex items-center gap-2.5">
          <BrandMark brand={brand} className="h-9 w-9 rounded-lg" />
          <span className="text-[16px] font-semibold tracking-[0.14em]">MOBI</span>
        </Link>
        <div className="relative mt-auto">
          <div className="mb-8 grid max-w-[440px] grid-cols-3 gap-3">
            {['p1', 'p7', 'p9'].map((id, i) => (
              <img key={id} src={productPhotos[id]} alt="" className={`aspect-[4/5] w-full rounded-2xl border border-white/10 object-cover shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] ${i === 1 ? '-translate-y-6' : ''}`} />
            ))}
          </div>
          <h2 className="max-w-md text-[30px] font-semibold leading-tight tracking-[-0.03em]">Your whole shop, one sign-in away.</h2>
          <p className="mt-3 max-w-md text-[15px] text-chrome-muted">Billing, stock, repairs, udhaar and your online store, on any device.</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/home" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-muted hover:text-text"><ArrowLeft className="h-4 w-4" /> Home</Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11.5px] font-semibold text-accent"><FlaskConical className="h-3.5 w-3.5" /> Demo preview</span>
        </div>

        <div className="mx-auto my-auto w-full max-w-[380px] py-10">
          <div className="lg:hidden"><BrandMark brand={brand} className="h-10 w-10 rounded-xl" /></div>
          <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.03em] lg:mt-0">Sign in to Mobi</h1>
          <p className="mt-1.5 text-[14px] text-text-muted">Welcome back. Choose how you want to sign in.</p>

          <button
            type="button"
            onClick={() => setGoogleOpen(true)}
            className="mt-8 flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-strong bg-surface text-[15px] font-semibold shadow-[0_1px_0_rgb(22_17_34/0.05)] transition hover:bg-surface-muted active:translate-y-px"
          >
            <GoogleMark className="h-5 w-5" /> Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-[12px] text-text-subtle"><span className="h-px flex-1 bg-border" />or use your mobile number<span className="h-px flex-1 bg-border" /></div>

          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); otpSent ? verify() : sendOtp() }}>
            <label className="block">
              <span className="label">Mobile number</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-text-muted">+91</span>
                <input id="login-phone" className="field h-11 pl-11 text-[14px]" inputMode="numeric" maxLength={10} placeholder="98765 43210" value={phone} disabled={otpSent} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
              </div>
            </label>
            {otpSent && (
              <label className="block">
                <span className="label">6-digit code</span>
                <input id="login-otp" className="field h-11 text-center font-mono text-[18px] tracking-[0.5em]" inputMode="numeric" maxLength={6} autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
                <span className="mt-1.5 block text-[12px] text-text-muted">Demo: no SMS is sent. Use code <span className="font-mono font-semibold text-text">{DEMO_OTP}</span>.</span>
              </label>
            )}
            {error && <p className="text-[12.5px] font-medium text-error">{error}</p>}
            <Button type="submit" block size="lg" icon={<Phone className="h-4 w-4" />}>{otpSent ? 'Verify and sign in' : 'Get code'}</Button>
            {otpSent && <button type="button" className="w-full text-center text-[12.5px] font-medium text-primary hover:underline" onClick={() => { setOtpSent(false); setOtp(''); setError('') }}>Change number</button>}
          </form>

          <p className="mt-8 flex items-start gap-2 rounded-xl bg-surface-muted p-3 text-[12px] text-text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            This is a demo. Sign-in is simulated: Mobi does not contact Google or send SMS, and no account details are stored.
          </p>
        </div>
      </div>

      <Modal
        open={googleOpen}
        onClose={() => setGoogleOpen(false)}
        title="Continue with Google (demo)"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setGoogleOpen(false)}>Cancel</Button>
            <Button onClick={() => finish('google')}>Continue as sample owner</Button>
          </>
        }
      >
        <div className="space-y-4 text-[13.5px]">
          <p className="text-text-muted">In the released app, this button opens Google’s own secure sign-in window and Mobi receives only your name and email. This preview has no backend, so Google is not contacted.</p>
          <div className="flex items-center gap-3 rounded-xl border border-border p-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-white">NS</span>
            <span className="min-w-0">
              <span className="block font-semibold">{sampleOwner.name}</span>
              <span className="block truncate text-text-muted">{sampleOwner.email} · Store Owner (sample)</span>
            </span>
          </div>
        </div>
      </Modal>
    </div>
  )
}
