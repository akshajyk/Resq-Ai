export const MAX_IMAGE_BYTES = 2_500_000
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
])

export interface DecodedImage {
  mime: string
  ext: string
  buffer: Buffer
  bytes: number
}

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([a-zA-Z0-9+/=\s]+)$/

export function decodeImageDataUrl(value: string): DecodedImage | null {
  const match = value.match(DATA_URL)
  if (!match) return null
  const mime = match[1]
  const ext = ALLOWED.get(mime)
  if (!ext) return null
  const clean = match[2].replace(/\s/g, "")
  const buffer = Buffer.from(clean, "base64")
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null
  return { mime, ext, buffer, bytes: buffer.length }
}

export function isRemoteImage(value: string) {
  return /^https?:\/\//i.test(value) || value.startsWith("/")
}
