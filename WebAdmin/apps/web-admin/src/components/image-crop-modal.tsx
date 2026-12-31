import { CloseOutlined, ScissorOutlined } from '@ant-design/icons'
import { Alert, Button, Modal, Radio, Slider, Space, Spin, Typography, message } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Cropper, { type Area, type MediaSize } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { api } from '../apis/client'
import { type DisplaySlot, slotAspect } from './display-slots'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
/** 裁剪输出最长边上限，避免产出超大图 */
const MAX_OUTPUT_SIDE = 2000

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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    // 必须带 crossOrigin，否则 canvas 会被污染无法导出（服务端已返回 ACAO 头）
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

/** 按裁剪区域从原图导出新图 */
async function cropToBlob(src: string, area: Area, mimeType: string): Promise<Blob> {
  const img = await loadImage(src)
  const scale = Math.min(1, MAX_OUTPUT_SIDE / Math.max(area.width, area.height))
  const outWidth = Math.max(1, Math.round(area.width * scale))
  const outHeight = Math.max(1, Math.round(area.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持 canvas')
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, outWidth, outHeight)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mimeType, 0.92))
  if (!blob) throw new Error('裁剪失败')
  return blob
}

/**
 * 预览：完整模拟小程序的两步裁切。
 * 第一步：按运营在左侧框选的区域裁出中间图；
 * 第二步：小程序 <image mode="aspectFill"> 再按各展示位比例居中裁切。
 * 只模拟第一步会误导运营——必须把二次裁切也算进去。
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
  const previewWidth = 220
  const previewHeight = Math.round((previewWidth * slot.height) / slot.width)

  // 第一步的结果：没有裁剪区域时就是整张原图
  const step1 = useMemo(() => {
    if (area) return area
    if (!natural) return null
    return { x: 0, y: 0, width: natural.width, height: natural.height }
  }, [area, natural])

  // 第二步：小程序按展示位比例对第一步的结果居中裁切
  const step2 = useMemo(() => {
    if (!step1) return null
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
  }, [step1, slot.width, slot.height])

  // 二次裁切会丢掉多少内容，提示运营当前裁剪框对这个展示位是否合适
  const kept = step2 && step1 ? (step2.width * step2.height) / (step1.width * step1.height) : 1
  const loses = kept < 0.98

  return (
    <div style={{ marginBottom: 12 }}>
      <Typography.Text style={{ fontSize: 12 }}>
        {slot.label}
        <Typography.Text type='secondary' style={{ fontSize: 12 }}>
          {' '}
          {slot.width}×{slot.height}rpx
        </Typography.Text>
      </Typography.Text>
      <div
        style={{
          marginTop: 4,
          width: previewWidth,
          height: previewHeight,
          overflow: 'hidden',
          position: 'relative',
          borderRadius: 6,
          background: '#111827'
        }}
      >
        {step2 && natural ? (
          <img
            src={src}
            alt=''
            style={{
              position: 'absolute',
              width: (natural.width / step2.width) * previewWidth,
              height: (natural.height / step2.height) * previewHeight,
              left: -(step2.x / step2.width) * previewWidth,
              top: -(step2.y / step2.height) * previewHeight,
              maxWidth: 'none'
            }}
          />
        ) : null}
      </div>
      {loses ? (
        <Typography.Text type='warning' style={{ fontSize: 11 }}>
          小程序会再裁掉 {Math.round((1 - kept) * 100)}%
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
  const [slotKey, setSlotKey] = useState(slots[0]?.key ?? '')
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [mimeType, setMimeType] = useState('image/jpeg')
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const activeSlot = useMemo(
    () => slots.find((s) => s.key === slotKey) ?? slots[0],
    [slots, slotKey]
  )

  // 打开时重置状态并探测原图信息（用于判断能否 canvas 导出）
  useEffect(() => {
    if (!open || !src) return
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setArea(null)
    setLoadError('')
    setLoading(true)
    loadImage(src)
      .then((img) => {
        if (!mountedRef.current) return
        setNatural({ width: img.naturalWidth, height: img.naturalHeight })
        setMimeType(src.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg')
        setLoading(false)
      })
      .catch(() => {
        if (!mountedRef.current) return
        setLoadError('图片无法跨域读取，无法在浏览器内裁剪。请先点「上传图片」重新上传，再裁剪。')
        setLoading(false)
      })
  }, [open, src])

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setArea(croppedAreaPixels)
  }, [])

  const handleSave = async () => {
    if (!area) {
      message.error('请先调整裁剪区域')
      return
    }
    setSaving(true)
    try {
      const blob = await cropToBlob(src, area, mimeType)
      if (blob.size > MAX_IMAGE_SIZE) {
        // 体积超限时降级为 JPEG 再试一次
        const fallback = await cropToBlob(src, area, 'image/jpeg')
        if (fallback.size > MAX_IMAGE_SIZE) {
          throw new Error('裁剪后图片仍超过 5MB，请缩小裁剪区域')
        }
        const ext = 'jpg'
        const file = new File([fallback], `cropped.${ext}`, { type: 'image/jpeg' })
        const result = await api.uploadImage(file)
        onCropped(result.url)
        return
      }
      const ext = mimeType === 'image/png' ? 'png' : 'jpg'
      const file = new File([blob], `cropped.${ext}`, { type: mimeType })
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
        <Button key='save' type='primary' loading={saving} onClick={handleSave} disabled={!!loadError}>
          裁剪并上传
        </Button>
      ]}
      destroyOnClose
    >
      <Alert
        type='info'
        showIcon
        style={{ marginBottom: 12 }}
        message='小程序端会按固定比例居中裁切显示图片，主体容易被切掉。在这里按展示位比例裁剪后再保存，小程序就能按你框选的区域显示。'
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
                image={src}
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
          </div>
          <div style={{ marginTop: 12 }}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              缩放
            </Typography.Text>
            <Slider min={1} max={3} step={0.01} value={zoom} onChange={setZoom} disabled={!!loadError} />
          </div>
          <div style={{ marginTop: 8 }}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              裁剪比例（对应小程序展示位）
            </Typography.Text>
            <div style={{ marginTop: 4 }}>
              <Radio.Group value={slotKey} onChange={(e) => setSlotKey(e.target.value)}>
                {slots.map((slot) => (
                  <Radio key={slot.key} value={slot.key}>
                    {slot.label}（{slot.width}:{slot.height}）
                  </Radio>
                ))}
              </Radio.Group>
            </div>
          </div>
        </div>

        <div style={{ width: 240, flexShrink: 0 }}>
          <Typography.Text strong>小程序端实际显示效果</Typography.Text>
          <div style={{ marginTop: 8 }}>
            {slots.map((slot) => (
              <SlotPreview key={slot.key} src={src} slot={slot} area={area} natural={natural} />
            ))}
          </div>
          <Typography.Text type='secondary' style={{ fontSize: 12 }}>
            左侧调整裁剪框，这里会实时显示各展示位的效果。未裁剪时按居中裁切显示。
          </Typography.Text>
        </div>
      </div>
    </Modal>
  )
}
