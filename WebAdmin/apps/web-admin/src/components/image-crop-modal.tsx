import { CloseOutlined, ScissorOutlined } from '@ant-design/icons'
import { Alert, App, Button, Modal, Radio, Slider, Space, Spin, Typography } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Cropper, { type Area, type MediaSize } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { api } from '../apis/client'
import { MAX_IMAGE_SIZE } from '../utils/image-compress'
import { type LoadedImage, loadCroppableImage, releaseLoadedImage } from '../utils/load-croppable-image'
import {
  type DisplaySlot,
  containHeight,
  croppableSlots,
  slotAspect
} from './display-slots'

/** 裁剪输出最长边上限，避免产出超大图 */
const MAX_OUTPUT_SIDE = 2000
/** 压缩兜底：逐级降低输出最长边 */
const SIDE_STEPS = [MAX_OUTPUT_SIDE, 1400, 1000, 700]
/** 压缩兜底：逐级降低 JPEG 质量 */
const QUALITY_STEPS = [0.92, 0.8, 0.65]
/** 预览区宽度（px），仅用于把 rpx 尺寸等比缩小展示 */
const PREVIEW_WIDTH = 220

type ImageCropModalProps = {
  open: boolean
  /** 待裁剪的原图链接 */
  src: string
  /** 该字段在小程序端的展示位 */
  slots: DisplaySlot[]
  onCancel: () => void
  /** 裁剪并上传成功，返回新链接 */
  onCropped: (url: string) => void
}

/** 按裁剪区域从原图导出新图，输出尺寸与质量可调 */
async function cropToBlob(
  img: HTMLImageElement,
  area: Area,
  mimeType: string,
  quality: number,
  maxSide: number
): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(area.width, area.height))
  const outWidth = Math.max(1, Math.round(area.width * scale))
  const outHeight = Math.max(1, Math.round(area.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 canvas')
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, outWidth, outHeight)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mimeType, quality))
  if (!blob) throw new Error('裁剪失败')
  return blob
}

/**
 * 导出裁剪结果并保证不超过体积上限。
 * 先按原格式最高质量试，超限则逐级降尺寸、降质量重试——
 * 1MB 上限比原先严格得多，只降级一次 JPEG 往往不够。
 */
async function exportWithinLimit(
  img: HTMLImageElement,
  area: Area,
  mimeType: string
): Promise<{ blob: Blob; mimeType: string }> {
  let smallest = Infinity
  // 首选：原格式 + 最高质量 + 最大边
  const preferred = await cropToBlob(img, area, mimeType, QUALITY_STEPS[0], SIDE_STEPS[0])
  if (preferred.size <= MAX_IMAGE_SIZE) return { blob: preferred, mimeType }
  smallest = Math.min(smallest, preferred.size)

  // 兜底：统一转 JPEG，逐级降尺寸与质量
  for (const side of SIDE_STEPS) {
    for (const quality of QUALITY_STEPS) {
      const blob = await cropToBlob(img, area, 'image/jpeg', quality, side)
      smallest = Math.min(smallest, blob.size)
      if (blob.size <= MAX_IMAGE_SIZE) return { blob, mimeType: 'image/jpeg' }
    }
  }
  throw new Error(
    `裁剪后图片仍超过 1MB（最小 ${(smallest / 1024 / 1024).toFixed(2)}MB），请缩小裁剪区域`
  )
}

type Rect = { x: number; y: number; width: number; height: number }

/**
 * 预览：完整模拟小程序的两步处理。
 * 第一步：按运营在左侧框选的区域裁出中间图（未框选时即整张原图）；
 * 第二步：按展示位的显示方式处理——
 *   cover（aspectFill）会再按展示位比例居中裁切，可能丢画面；
 *   contain（aspectFit）整张显示、容器高度自适应并限制上下限，永不裁切。
 * 只模拟第一步会误导运营——必须把第二步也算进去。
 */
function SlotPreview({
  src,
  slot,
  area,
  natural
}: {
  src: string
  slot: DisplaySlot
  area: Area | null
  natural: { width: number; height: number } | null
}) {
  // 第一步的结果：没有裁剪区域时就是整张原图
  const step1 = useMemo<Rect | null>(() => {
    if (area) return area
    if (!natural) return null
    return { x: 0, y: 0, width: natural.width, height: natural.height }
  }, [area, natural])

  // 第二步：cover 居中裁切；contain 整张保留
  const step2 = useMemo<Rect | null>(() => {
    if (!step1) return null
    if (slot.fit === 'contain') return step1
    const srcAspect = step1.width / step1.height
    const target = slot.width / slot.height
    if (srcAspect > target) {
      const height = step1.height
      const width = height * target
      return { x: step1.x + (step1.width - width) / 2, y: step1.y, width, height }
    }
    const width = step1.width
    const height = width / target
    return { x: step1.x, y: step1.y + (step1.height - height) / 2, width, height }
  }, [step1, slot.fit, slot.width, slot.height])

  // 容器尺寸：cover 用固定展示位尺寸；contain 用自适应高度（与小程序一致）
  const container = useMemo(() => {
    if (slot.fit === 'contain') {
      const heightRpx = containHeight(slot, step1?.width ?? 0, step1?.height ?? 0)
      return { width: PREVIEW_WIDTH, height: Math.round((PREVIEW_WIDTH * heightRpx) / slot.width) }
    }
    return {
      width: PREVIEW_WIDTH,
      height: Math.round((PREVIEW_WIDTH * slot.height) / slot.width)
    }
  }, [slot, step1])

  // 第二步会丢掉多少内容，提示运营当前裁剪框对这个展示位是否合适
  const kept = step2 && step1 ? (step2.width * step2.height) / (step1.width * step1.height) : 1
  const loses = kept < 0.98
  // contain 展示位：图片是否被缩小到留边（不裁切，但四周会有深色底）
  const letterboxed =
    slot.fit === 'contain' && step1 ? container.height < (PREVIEW_WIDTH * step1.height) / step1.width - 0.5 : false

  // 把 step2 区域等比放进容器并居中（aspectFit / aspectFill 的统一实现）
  const layout = useMemo(() => {
    if (!step2 || !natural) return null
    const scale = Math.min(container.width / step2.width, container.height / step2.height)
    const drawWidth = step2.width * scale
    const drawHeight = step2.height * scale
    return {
      scale,
      left: (container.width - drawWidth) / 2 - step2.x * scale,
      top: (container.height - drawHeight) / 2 - step2.y * scale
    }
  }, [step2, natural, container])

  return (
    <div style={{ marginBottom: 12 }}>
      <Typography.Text style={{ fontSize: 12 }}>
        {slot.label}
        <Typography.Text type='secondary' style={{ fontSize: 12 }}>
          {' '}
          {slot.fit === 'contain'
            ? `${slot.width}rpx 宽 · 高度自适应`
            : `${slot.width}×${slot.height}rpx`}
        </Typography.Text>
      </Typography.Text>
      <div
        style={{
          marginTop: 4,
          width: container.width,
          height: container.height,
          overflow: 'hidden',
          position: 'relative',
          borderRadius: 6,
          background: '#111827'
        }}
      >
        {layout && natural ? (
          <img
            src={src}
            alt=''
            style={{
              position: 'absolute',
              width: natural.width * layout.scale,
              height: natural.height * layout.scale,
              left: layout.left,
              top: layout.top,
              maxWidth: 'none'
            }}
          />
        ) : null}
      </div>
      {loses ? (
        <Typography.Text type='warning' style={{ fontSize: 11 }}>
          小程序会再裁掉 {Math.round((1 - kept) * 100)}%
        </Typography.Text>
      ) : letterboxed ? (
        <Typography.Text type='secondary' style={{ fontSize: 11 }}>
          完整显示，图片偏高会等比缩小并留深色边
        </Typography.Text>
      ) : (
        <Typography.Text type='success' style={{ fontSize: 11 }}>
          完整显示
        </Typography.Text>
      )}
    </div>
  )
}

export const ImageCropModal = ({ open, src, slots, onCancel, onCropped }: ImageCropModalProps) => {
  // 用 App.useApp() 拿到的 message 会跟随 ConfigProvider 的深浅色主题（静态 message 不会）
  const { message } = App.useApp()
  // 只有 cover 展示位需要裁剪；contain 展示位（详情页横幅）本身不裁切
  const croppable = useMemo(() => croppableSlots(slots), [slots])
  const [slotKey, setSlotKey] = useState(croppable[0]?.key ?? '')
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [loaded, setLoaded] = useState<LoadedImage | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const activeSlot = useMemo(
    () => croppable.find((s) => s.key === slotKey) ?? croppable[0],
    [croppable, slotKey]
  )

  // 打开时重置状态并载入原图：直读失败会走服务端代理，取到才能 canvas 导出
  useEffect(() => {
    if (!open || !src) return
    let cancelled = false
    let current: LoadedImage | null = null
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setArea(null)
    setLoadError('')
    setLoaded(null)
    setSlotKey(croppable[0]?.key ?? '')
    setLoading(true)
    loadCroppableImage(src)
      .then((result) => {
        current = result
        if (cancelled) {
          releaseLoadedImage(result)
          return
        }
        setLoaded(result)
        setNatural({ width: result.img.naturalWidth, height: result.img.naturalHeight })
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        // 直读失败的原因没有价值，代理失败的原因（接口不存在 / 地址不允许 / 读取失败）才是排查依据
        const reason = err instanceof Error && err.message ? err.message : '未知错误'
        setLoadError(`图片无法读取：${reason}`)
        setLoading(false)
      })
    return () => {
      cancelled = true
      releaseLoadedImage(current)
    }
  }, [open, src, croppable])

  // 走代理时裁剪与预览都用 blob 地址，直读成功时仍是原链接
  const displaySrc = loaded?.objectUrl ?? src

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setArea(croppedAreaPixels)
  }, [])

  const handleSave = async () => {
    if (!area) {
      message.error('请先调整裁剪区域')
      return
    }
    if (!loaded) return
    setSaving(true)
    try {
      const exported = await exportWithinLimit(loaded.img, area, loaded.mimeType)
      const ext = exported.mimeType === 'image/png' ? 'png' : 'jpg'
      const file = new File([exported.blob], `cropped.${ext}`, { type: exported.mimeType })
      const result = await api.uploadImage(file)
      onCropped(result.url)
    } catch (err) {
      message.error(err instanceof Error && err.message ? err.message : '裁剪失败')
    } finally {
      if (mountedRef.current) setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      width={860}
      title={
        <Space>
          <ScissorOutlined />
          裁剪图片
        </Space>
      }
      footer={[
        <Button key='cancel' onClick={onCancel} icon={<CloseOutlined />}>
          取消
        </Button>,
        <Button
          key='save'
          type='primary'
          loading={saving}
          onClick={handleSave}
          disabled={!!loadError || !loaded || croppable.length === 0}
        >
          裁剪并上传
        </Button>
      ]}
      destroyOnClose
    >
      <Alert
        type='info'
        showIcon
        style={{ marginBottom: 12 }}
        message='小程序列表页的卡片/封面会按固定比例居中裁切，主体容易被切掉，在这里按展示位比例裁剪后再保存即可。详情页横幅已改为完整显示，不需要裁剪。'
      />
      {loadError ? <Alert type='error' showIcon message={loadError} style={{ marginBottom: 12 }} /> : null}

      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: 380,
              background: '#111827',
              borderRadius: 8,
              overflow: 'hidden'
            }}
          >
            {loading ? (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                <Spin />
              </div>
            ) : null}
            {!loading && !loadError && activeSlot ? (
              <Cropper
                image={displaySrc}
                crop={crop}
                zoom={zoom}
                aspect={slotAspect(activeSlot)}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
                onMediaLoaded={(mediaSize: MediaSize) =>
                  setNatural({ width: mediaSize.naturalWidth, height: mediaSize.naturalHeight })
                }
                showGrid
                objectFit='contain'
              />
            ) : null}
            {!loading && !loadError && !activeSlot ? (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                <Typography.Text style={{ color: '#9ca3af' }}>
                  该图片在小程序端完整显示，无需裁剪
                </Typography.Text>
              </div>
            ) : null}
          </div>
          <div style={{ marginTop: 12 }}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              缩放
            </Typography.Text>
            <Slider min={1} max={3} step={0.01} value={zoom} onChange={setZoom} disabled={!!loadError} />
          </div>
          <div style={{ marginTop: 8 }}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              裁剪比例（对应小程序会裁切的展示位）
            </Typography.Text>
            <div style={{ marginTop: 4 }}>
              {croppable.length > 0 ? (
                <Radio.Group value={activeSlot?.key} onChange={(e) => setSlotKey(e.target.value)}>
                  {croppable.map((slot) => (
                    <Radio key={slot.key} value={slot.key}>
                      {slot.label}（{slot.width}:{slot.height}）
                    </Radio>
                  ))}
                </Radio.Group>
              ) : (
                <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                  无
                </Typography.Text>
              )}
            </div>
          </div>
        </div>

        <div style={{ width: 240, flexShrink: 0 }}>
          <Typography.Text strong>小程序端实际显示效果</Typography.Text>
          <div style={{ marginTop: 8 }}>
            {slots.map((slot) => (
              <SlotPreview key={slot.key} src={displaySrc} slot={slot} area={area} natural={natural} />
            ))}
          </div>
          <Typography.Text type='secondary' style={{ fontSize: 12 }}>
            左侧调整裁剪框，这里会实时显示各展示位的效果。卡片/封面按居中裁切显示，横幅完整显示。
          </Typography.Text>
        </div>
      </div>
    </Modal>
  )
}
