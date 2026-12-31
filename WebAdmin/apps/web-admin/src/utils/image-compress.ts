/**
 * 上传前的图片预处理：体积超过上限时在浏览器内压缩到上限以内再上传。
 *
 * 背景：服务端把单张图片限制在 1MB，而运营手里的宣传图（1200×900 海报、手机截图等）
 * 往往就是 1~5MB。只在前端弹「不能超过 1MB」会让正常图片直接传不上去，
 * 这里改为自动降尺寸 / 降质量重编码，尽量保留最高画质直到体积达标。
 */
export const MAX_IMAGE_SIZE = 1 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

/** 压缩输出最长边上限，避免直接对超大原图做 canvas 编码 */
const MAX_COMPRESS_SIDE = 2000
/** 逐级降低输出最长边 */
const SIDE_STEPS = [MAX_COMPRESS_SIDE, 1600, 1280, 1024, 800]
/** 有损格式的质量档位（png 忽略质量参数，只按尺寸降级） */
const LOSSY_QUALITIES = [0.9, 0.76]

export type PreparedImage = {
  file: File
  /** 是否发生了压缩（原图超限） */
  compressed: boolean
  originalSize: number
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片解析失败，请换一张 png、jpg 或 webp 图片'))
    }
    img.src = objectUrl
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('图片压缩失败，请换一张图片重试'))
      },
      mimeType,
      quality
    )
  })
}

async function renderToBlob(
  img: HTMLImageElement,
  maxSide: number,
  mimeType: string,
  quality: number | undefined,
  background?: string
): Promise<{ blob: Blob; mimeType: string }> {
  const naturalWidth = img.naturalWidth
  const naturalHeight = img.naturalHeight
  const scale = Math.min(1, maxSide / Math.max(naturalWidth, naturalHeight))
  const width = Math.max(1, Math.round(naturalWidth * scale))
  const height = Math.max(1, Math.round(naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持图片压缩')
  if (background) {
    // 透明 PNG 转为 JPEG 时铺白底，避免透明区域变成黑色
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(img, 0, 0, width, height)
  const blob = await canvasToBlob(canvas, mimeType, quality)
  // 浏览器不支持 webp 编码时会静默回退成 png，以 blob 实际类型为准
  return { blob, mimeType: blob.type || mimeType }
}

function extensionOf(mimeType: string): string {
  if (mimeType === 'image/png') return 'png'
  if (mimeType === 'image/webp') return 'webp'
  return 'jpg'
}

function renameWithExtension(fileName: string, mimeType: string): string {
  const base = (fileName || 'image').replace(/\.[^.]+$/, '') || 'image'
  return `${base}.${extensionOf(mimeType)}`
}

/**
 * 把图片压缩到 limitBytes 以内；原图未超限时原样返回，不改动画质。
 * 压缩顺序：优先保持原格式、尽量高的分辨率与质量，逐级降低直到达标。
 */
export async function compressImageToLimit(
  file: File,
  limitBytes: number = MAX_IMAGE_SIZE
): Promise<PreparedImage> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('仅支持 png、jpg、webp 格式的图片')
  }
  if (file.size <= limitBytes) {
    return { file, compressed: false, originalSize: file.size }
  }

  const img = await loadImageElement(file)
  const naturalMax = Math.max(img.naturalWidth, img.naturalHeight)
  if (!naturalMax) throw new Error('图片尺寸异常，请换一张图片')

  const firstSide = Math.min(naturalMax, MAX_COMPRESS_SIDE)
  const sides = [firstSide, ...SIDE_STEPS.filter((side) => side < firstSide)]
  const originalType = file.type === 'image/jpg' ? 'image/jpeg' : file.type
  let smallest = file.size

  for (const side of sides) {
    const attempts: Array<{ mimeType: string; quality?: number; background?: string }> = []
    if (originalType === 'image/png') {
      attempts.push({ mimeType: 'image/png' })
    } else {
      for (const quality of LOSSY_QUALITIES) attempts.push({ mimeType: originalType, quality })
    }
    // 原格式仍超限时统一尝试 JPEG 兜底（兼容性与体积通常最好）
    for (const quality of LOSSY_QUALITIES) {
      attempts.push({ mimeType: 'image/jpeg', quality, background: '#ffffff' })
    }

    for (const attempt of attempts) {
      const { blob, mimeType } = await renderToBlob(img, side, attempt.mimeType, attempt.quality, attempt.background)
      smallest = Math.min(smallest, blob.size)
      if (blob.size <= limitBytes) {
        return {
          file: new File([blob], renameWithExtension(file.name, mimeType), {
            type: mimeType,
            lastModified: Date.now()
          }),
          compressed: true,
          originalSize: file.size
        }
      }
    }
  }

  throw new Error(`图片压缩后仍有 ${formatFileSize(smallest)}，超过 ${formatFileSize(limitBytes)} 上限，请换一张图片`)
}
