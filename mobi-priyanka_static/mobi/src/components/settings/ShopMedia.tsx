import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../../branding/BrandProvider'
import { shrinkImage } from '../../lib/images'
import { MAX_SHOP_PHOTOS, setShopPhotos, useShopPhotos } from '../../lib/shopPhotos'
import { BrandMark } from '../layout/Logo'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { useToast } from '../ui/Toast'

/** One easy place to upload the shop logo (bills, website, homepage) and shop photos (website). */
export function ShopMediaCard({ className }: { className?: string }) {
  const { brand, store, saveBrand } = useBrand()
  const photos = useShopPhotos(store.id)
  const notify = useToast()
  const logoRef = useRef<HTMLInputElement>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const onLogo = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const logo = await shrinkImage(file, 320, file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9)
      saveBrand({ ...brand, logo })
      notify('Shop logo saved. It shows on bills, the website and the homepage.')
    } catch (e) {
      notify((e as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }
  const onPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    const room = MAX_SHOP_PHOTOS - photos.length
    if (room <= 0) { notify(`You can keep up to ${MAX_SHOP_PHOTOS} shop photos. Remove one first.`, 'error'); return }
    setBusy(true)
    const added: string[] = []
    for (const f of [...files].slice(0, room)) {
      try { added.push(await shrinkImage(f, 1000)) } catch (e) { notify((e as Error).message, 'error') }
    }
    if (added.length) { setShopPhotos(store.id, [...photos, ...added]); notify(`${added.length} shop photo${added.length === 1 ? '' : 's'} added`) }
    if (files.length > room) notify(`Only ${MAX_SHOP_PHOTOS} photos fit. The rest were not added.`, 'info')
    setBusy(false)
  }

  return (
    <Card className={className}>
      <CardHeader title="Shop logo & photos" subtitle={`For ${brand.name} · ${store.name}. Saved in this browser (demo).`} />
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <p className="text-[13px] font-semibold">Shop logo</p>
          <div className="mt-2 flex items-center gap-3">
            <BrandMark brand={brand} className="h-16 w-16 shrink-0 rounded-xl border border-border" />
            <div className="flex flex-col gap-1.5">
              <Button size="sm" icon={<Upload className="h-3.5 w-3.5" />} onClick={() => logoRef.current?.click()} disabled={busy}>{brand.logo ? 'Change logo' : 'Upload logo'}</Button>
              {brand.logo && <Button size="sm" variant="ghost" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => { saveBrand({ ...brand, logo: undefined }); notify('Logo removed') }}>Remove</Button>}
            </div>
          </div>
          <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Upload shop logo" onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = '' }} />
          <p className="mt-2 text-[12px] text-text-muted">Shown on bills, the shop website and the homepage. Square PNG or JPG works best.</p>
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold">Shop photos <span className="font-normal text-text-muted">({photos.length}/{MAX_SHOP_PHOTOS})</span></p>
            <Link to="/storefront" className="text-[12.5px] font-semibold text-primary hover:underline">See on website</Link>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {photos.map((src, i) => (
              <div key={i} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-muted">
                <img src={src} alt={`Shop photo ${i + 1}`} className="h-full w-full object-cover" />
                <button type="button" aria-label={`Remove shop photo ${i + 1}`} onClick={() => setShopPhotos(store.id, photos.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"><Trash2 className="h-3 w-3" /></button>
              </div>
            ))}
            {photos.length < MAX_SHOP_PHOTOS && (
              <button type="button" onClick={() => photoRef.current?.click()} disabled={busy} className="grid aspect-square place-items-center rounded-lg border-2 border-dashed border-border-strong text-text-subtle transition hover:border-primary hover:text-primary" aria-label="Add shop photos">
                <span className="flex flex-col items-center gap-1 text-[11.5px] font-medium"><ImagePlus className="h-5 w-5" />Add</span>
              </button>
            )}
          </div>
          <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" aria-label="Upload shop photos" onChange={(e) => { void onPhotos(e.target.files); e.target.value = '' }} />
          <p className="mt-2 text-[12px] text-text-muted">Counter, signboard or inside the shop. Shown at the top of your shop website.</p>
        </div>
      </div>
    </Card>
  )
}
