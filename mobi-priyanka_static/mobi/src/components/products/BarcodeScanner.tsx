import { Camera, CameraOff, ImagePlus, ImageUp, ScanLine, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BarcodeFormat, BinaryBitmap, DecodeHintType, HTMLCanvasElementLuminanceSource, HybridBinarizer, MultiFormatReader } from '@zxing/library'
import { Button } from '../ui/Button'

interface DetectedBarcode {
  rawValue: string
}
interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement | ImageBitmap) => Promise<DetectedBarcode[]>
}
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike

const formats = ['ean_13', 'ean_8', 'upc_a', 'code_128', 'code_39', 'qr_code']
const getDetector = (): BarcodeDetectorCtor | undefined => (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector

/**
 * Fallback decoder for browsers without BarcodeDetector (e.g. Chrome/Edge on Windows):
 * ZXing reads EAN/UPC/Code 128/Code 39/QR from a canvas, entirely in the browser.
 */
const zxingHints = new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.QR_CODE]],
  [DecodeHintType.TRY_HARDER, true],
])
function decodeCanvas(canvas: HTMLCanvasElement): string | null {
  const reader = new MultiFormatReader()
  reader.setHints(zxingHints)
  try {
    return reader.decodeWithState(new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(canvas)))).getText()
  } catch {
    return null
  }
}
function drawToCanvas(source: CanvasImageSource, w: number, h: number, max = 1600, rotate = false) {
  const scale = Math.min(1, max / Math.max(w, h))
  const cw = Math.round(w * scale), ch = Math.round(h * scale)
  const canvas = document.createElement('canvas')
  canvas.width = rotate ? ch : cw
  canvas.height = rotate ? cw : ch
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  if (rotate) { ctx.translate(ch, 0); ctx.rotate(Math.PI / 2) }
  ctx.drawImage(source, 0, 0, cw, ch)
  return canvas
}
/** Tries the photo as is, then smaller, then turned 90° (codes photographed sideways). */
async function decodeFile(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file)
  try {
    for (const [max, rotate] of [[1600, false], [900, false], [1600, true]] as const) {
      const hit = decodeCanvas(drawToCanvas(bitmap, bitmap.width, bitmap.height, max, rotate))
      if (hit) return hit
    }
    return null
  } finally {
    bitmap.close()
  }
}

/** Shrinks a photo to about 800px (JPEG) so it can be kept as the product photo. */
async function photoDataUrl(file: File, max = 800): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    return drawToCanvas(bitmap, bitmap.width, bitmap.height, max).toDataURL('image/jpeg', 0.82)
  } finally {
    bitmap.close()
  }
}

interface Props {
  /** Called with the code; `photo` is set when the code came from a taken/uploaded photo. */
  onDetected: (code: string, photo?: string) => void
  /** Use the taken/uploaded photo as the product photo (no barcode needed). */
  onPhoto?: (photo: string) => void
  /** Barcodes used by the "Use sample barcode" demo action. */
  sampleCodes: string[]
}

/**
 * Camera barcode / QR scanner. Uses the browser BarcodeDetector API when it
 * exists, and the bundled ZXing decoder otherwise (camera and uploaded photos).
 */
export function BarcodeScanner({ onDetected, onPhoto, sampleCodes }: Props) {
  const [photo, setPhoto] = useState<string | null>(null)
  const [noCode, setNoCode] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [scanning, setScanning] = useState(false)
  const [message, setMessage] = useState('')
  const [manual, setManual] = useState('')
  const sampleIndex = useRef(0)
  const photoRef = useRef<HTMLInputElement>(null)
  const [cameraBlocked, setCameraBlocked] = useState(false)
  const blockedText = 'Live camera is blocked in this preview link (browser security). Use Take Photo: on a phone it opens the camera, on a computer pick a photo of the barcode.'

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setScanning(false)
  }, [])

  useEffect(() => stop, [stop])

  useEffect(() => {
    if (!scanning) return
    const Detector = getDetector()
    const video = videoRef.current
    if (!video) return
    const detector = Detector ? new Detector({ formats }) : null
    const timer = window.setInterval(async () => {
      if (video.readyState < 2) return
      try {
        const code = detector ? (await detector.detect(video))[0]?.rawValue : decodeCanvas(drawToCanvas(video, video.videoWidth, video.videoHeight, 1000))
        if (code) {
          stop()
          onDetected(code)
        }
      } catch {
        /* frame not decodable yet */
      }
    }, detector ? 400 : 600)
    return () => window.clearInterval(timer)
  }, [scanning, onDetected, stop])

  const start = async () => {
    setMessage('')
    setPhoto(null)
    setNoCode(false)
    if (cameraBlocked) {
      photoRef.current?.click()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraBlocked(true)
      setMessage(blockedText)
      photoRef.current?.click()
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setScanning(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      setCameraBlocked(true)
      setMessage(blockedText)
      try { photoRef.current?.click() } catch { /* user can tap Take Photo */ }
    }
  }

  const onImage = async (file: File | undefined) => {
    if (!file) return
    setMessage('')
    setNoCode(false)
    let shot: string
    try {
      shot = await photoDataUrl(file)
    } catch {
      setPhoto(null)
      setMessage('That file could not be read as an image.')
      return
    }
    stop()
    setPhoto(shot)
    const Detector = getDetector()
    try {
      let code: string | null | undefined
      if (Detector) {
        const bitmap = await createImageBitmap(file)
        code = (await new Detector({ formats }).detect(bitmap))[0]?.rawValue
        bitmap.close()
      }
      if (!code) code = await decodeFile(file)
      if (code) {
        onDetected(code, shot)
      } else {
        setNoCode(true)
        setMessage(onPhoto ? 'Photo uploaded. No barcode was found in it, so you can add the product with this photo, or type the code below.' : 'No barcode or QR code was found in that photo. Try a sharper photo or type the code below.')
      }
    } catch {
      setMessage('That file could not be read as an image.')
    }
  }

  const useSample = () => {
    const code = sampleCodes[sampleIndex.current % sampleCodes.length]
    sampleIndex.current += 1
    stop()
    onDetected(code)
  }

  return (
    <div>
      <div className="relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-card bg-surface-muted">
        <video ref={videoRef} muted playsInline className={scanning ? 'h-full w-full object-cover' : 'hidden'} />
        {!scanning && photo && (
          <>
            <img src={photo} alt="Uploaded product photo" className="h-full w-full bg-black/5 object-contain" />
            <button type="button" onClick={() => { setPhoto(null); setNoCode(false); setMessage('') }} aria-label="Remove photo" className="absolute right-2 top-2 z-10 grid grid-cols-1 h-8 w-8 place-items-center rounded-full bg-black/60 text-white hover:bg-black/75">
              <X className="h-4 w-4" />
            </button>
          </>
        )}
        {!scanning && !photo && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-text-subtle">
            <ScanLine className="h-16 w-16" strokeWidth={1.25} />
            <p className="text-xs font-medium">Camera preview appears here</p>
          </div>
        )}
        <div className={photo && !scanning ? 'hidden' : 'pointer-events-none absolute inset-6 rounded-xl border-2 border-primary/70'}>
          <span className="animate-scanline absolute inset-x-2 h-0.5 rounded-full bg-primary shadow-brand" />
        </div>
      </div>

      <div className="mt-4 text-center">
        <p className="font-bold">Scan Barcode, IMEI or QR</p>
        <p className="mt-1 text-xs text-text-muted">Point the camera at the code on the product box, or upload a photo. We'll find the code and keep the photo for the product.</p>
        {message && (
          <p role="status" className="mx-auto mt-3 max-w-md rounded-control bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
            {message}
          </p>
        )}
        {noCode && photo && onPhoto && (
          <div className="mt-3 flex justify-center">
            <Button icon={<ImagePlus className="h-4 w-4" />} onClick={() => onPhoto(photo)}>
              Add product with this photo
            </Button>
          </div>
        )}
      </div>

      <div className="mx-auto mt-4 grid grid-cols-1 max-w-md gap-2 sm:grid-cols-2">
        {scanning ? (
          <Button variant="outline" icon={<CameraOff className="h-4 w-4" />} onClick={stop}>
            Stop Camera
          </Button>
        ) : (
          <Button icon={<Camera className="h-4 w-4" />} onClick={start}>
            {cameraBlocked ? 'Take Photo' : 'Start Scanning'}
          </Button>
        )}
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 text-sm font-semibold text-text transition-colors focus-within:ring-2 focus-within:ring-primary hover:border-primary hover:text-primary">
          <ImageUp className="h-4 w-4" />
          Upload Image
          <input type="file" accept="image/*" className="sr-only" onChange={(event) => { void onImage(event.target.files?.[0]); event.target.value = '' }} />
        </label>
        <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" aria-hidden="true" tabIndex={-1} onChange={(event) => { void onImage(event.target.files?.[0]); event.target.value = '' }} />
      </div>
      <div className="mx-auto mt-2 max-w-md text-center">
        <button type="button" onClick={useSample} className="text-xs font-semibold text-primary hover:underline">
          No product to hand? Try a sample barcode
        </button>
      </div>

      <form
        className="mx-auto mt-4 flex max-w-md gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (manual.trim()) {
            stop()
            onDetected(manual.trim())
            setManual('')
          }
        }}
      >
        <input className="field flex-1" value={manual} onChange={(event) => setManual(event.target.value)} placeholder="Or type the barcode / IMEI" aria-label="Barcode or IMEI" inputMode="numeric" />
        <Button type="submit" variant="outline">
          Find
        </Button>
      </form>
    </div>
  )
}
