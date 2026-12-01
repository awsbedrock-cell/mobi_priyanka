import { useEffect, useState } from 'react'
import { useLang } from '../../i18n'
import { cn } from '../../lib/utils'

/**
 * Shows when the device loses internet. Billing, stock and udhaar keep working because the
 * data lives on the device; marketplace sync waits until the connection is back.
 */
export function OfflineBanner() {
  const { t } = useLang()
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  const [justBack, setJustBack] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const up = () => {
      setOnline(true)
      setJustBack(true)
      timer = setTimeout(() => setJustBack(false), 4000)
    }
    const down = () => {
      setOnline(false)
      setJustBack(false)
    }
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
      if (timer) clearTimeout(timer)
    }
  }, [])

  if (online && !justBack) return null
  return (
    <div role="status" className={cn('px-4 py-2 text-center text-sm font-semibold', online ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning')}>
      {online ? t('Back online.') : t('You are offline. Billing keeps working and changes are saved on this device.')}
    </div>
  )
}
