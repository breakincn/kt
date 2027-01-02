import { api } from '../apis/client'

const PNG = 'image/png'
const JPEG = 'image/jpeg'

export type LoadedImage = {
  img: HTMLImageElement
  /** 走服务端代理时生成的 blob 地址；裁剪与预览都用它，用完必须 release */
  objectUrl: string | null
  mimeType: string
}

function loadImageElement(src: string, crossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (crossOrigin) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

function resolveMimeType(src: string, blobType?: string): string {
  if (blobType === PNG) return PNG
  if (blobType === JPEG || blobType === 'image/jpg') return JPEG
  return src.toLowerCase().includes('.png') ? PNG : JPEG
}

/**
 * 载入能被 canvas 导出的图片。
 * 对象存储域名不返回 CORS 头，带 crossOrigin 的直读必然失败，
 * 失败后改由服务端代理取字节并转成 blob 地址（blob 同源，canvas 不会被污染）。
 */
export async function loadCroppableImage(src: string): Promise<LoadedImage> {
  try {
    const img = await loadImageElement(src, true)
    return { img, objectUrl: null, mimeType: resolveMimeType(src) }
  } catch {
    const blob = await api.fetchImageBlob(src)
    const objectUrl = URL.createObjectURL(blob)
    try {
      const img = await loadImageElement(objectUrl, false)
      return { img, objectUrl, mimeType: resolveMimeType(src, blob.type) }
    } catch (error) {
      URL.revokeObjectURL(objectUrl)
      throw error
    }
  }
}

export function releaseLoadedImage(loaded: LoadedImage | null): void {
  if (loaded?.objectUrl) URL.revokeObjectURL(loaded.objectUrl)
}
