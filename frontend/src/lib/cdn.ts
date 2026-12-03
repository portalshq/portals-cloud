const CDN_HOST = 'cdn.portals.works'

export function cdnImageUrl(filePath: string): string {
  const cleaned = filePath.replace(/^\/+/, '').replace(/\.\.\//g, '')
  return `https://${CDN_HOST}/${cleaned}`
}

export async function downloadPublicImage(filePath: string): Promise<Blob> {
  const url = cdnImageUrl(filePath)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download image: ${res.status} ${res.statusText}`)
  return res.blob()
}

export async function downloadPublicImageBuffer(filePath: string): Promise<ArrayBuffer> {
  const url = cdnImageUrl(filePath)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download image: ${res.status} ${res.statusText}`)
  return res.arrayBuffer()
}
