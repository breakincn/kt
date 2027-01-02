import { ScissorOutlined, UploadOutlined } from '@ant-design/icons'
import { App, Button, Form, Image, Input, Space, Typography, Upload } from 'antd'
import type { UploadProps } from 'antd'
import { useEffect, useState } from 'react'
import { api } from '../apis/client'
import { PermissionGate } from '../hooks/permission/permission'
import { ACCEPTED_IMAGE_TYPES, compressImageToLimit, formatFileSize } from '../utils/image-compress'
import { loadCroppableImage, releaseLoadedImage } from '../utils/load-croppable-image'
import type { DisplaySlot, RecommendedSize } from './display-slots'
import { evaluateVisualFit, slotPxLabel } from './display-slots'
import { ImageCropModal } from './image-crop-modal'

/** 超过该体积限制的图片不再尝试浏览器内压缩，避免占用过多内存 */
const MAX_COMPRESS_INPUT_SIZE = 20 * 1024 * 1024

type ImageUrlFieldProps = {
  /** 表单字段名，对应提交时的图片链接 */
  name: string
  label: string
  placeholder?: string
  extra?: string
  /** 必填时提示「请上传或填写图片链接」 */
  required?: boolean
  /**
   * 该图片在小程序端的展示位。传入后会出现「裁剪」按钮，
   * 运营可按展示位比例裁剪，避免小程序 aspectFill 居中裁掉主体。
   */
  slots?: DisplaySlot[]
  /** 推荐上传尺寸（px）。传入后在表单里显示推荐长宽与各展示位实际像素 */
  recommend?: RecommendedSize
}

/** 读取图片真实像素；读不到时返回 null（只影响提示，不影响上传） */
function probeNaturalSize(src: string): Promise<{ width: number; height: number } | null> {
  return loadCroppableImage(src)
    .then((loaded) => {
      const size = { width: loaded.img.naturalWidth, height: loaded.img.naturalHeight }
      releaseLoadedImage(loaded)
      return size
    })
    .catch(() => null)
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

/**
 * 图片字段：既能点「上传图片」直接传本地文件（服务端转存到云托管对象存储），
 * 也能手动填已有链接，还能按小程序展示位比例裁剪。上传/裁剪成功后自动回填链接。
 */
export const ImageUrlField = ({ name, label, placeholder, extra, required, slots, recommend }: ImageUrlFieldProps) => {
  // 用 App.useApp() 拿到的 message 会跟随 ConfigProvider 的深浅色主题（静态 message 不会）
  const { message } = App.useApp()
  const form = Form.useFormInstance()
  const [uploading, setUploading] = useState(false)
  const [cropOpen, setCropOpen] = useState(false)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const value = Form.useWatch(name, form) as string | undefined

  // 探测当前图片真实像素，用于提示它在各展示位会怎样显示
  useEffect(() => {
    if (!value) {
      setNatural(null)
      return
    }
    let alive = true
    probeNaturalSize(value).then((size) => {
      if (alive) setNatural(size)
    })
    return () => {
      alive = false
    }
  }, [value])

  const fitHints =
    recommend && slots && natural ? evaluateVisualFit(natural.width, natural.height, slots, recommend) : []

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      message.error('仅支持 png、jpg、webp 格式的图片')
      return Upload.LIST_IGNORE
    }
    if (file.size > MAX_COMPRESS_INPUT_SIZE) {
      message.error(`图片超过 ${formatFileSize(MAX_COMPRESS_INPUT_SIZE)}，请先压缩后再上传`)
      return Upload.LIST_IGNORE
    }
    // 超过 1MB 的图片不在这里拦截，交给 customRequest 内自动压缩到 1MB 以内再上传
    return true
  }

  const customRequest: UploadProps['customRequest'] = async (options) => {
    const file = options.file as File
    setUploading(true)
    try {
      const prepared = await compressImageToLimit(file)
      const result = await api.uploadImage(prepared.file)
      form.setFieldValue(name, result.url)
      message.success(
        prepared.compressed
          ? `图片已压缩（${formatFileSize(prepared.originalSize)} → ${formatFileSize(prepared.file.size)}）并上传`
          : '图片已上传'
      )
      options.onSuccess?.(result)
    } catch (err) {
      message.error(errorText(err, '图片上传失败'))
      options.onError?.(err as Error)
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Form.Item
        label={label}
        name={name}
        extra={extra}
        style={{ marginBottom: 8 }}
        required={required}
        rules={required ? [{ required: true, message: '请上传或填写图片链接' }] : undefined}
      >
        <Input placeholder={placeholder || 'https://example.com/image.png'} allowClear />
      </Form.Item>
      {recommend ? (
        <div
          style={{
            marginBottom: 12,
            padding: '8px 12px',
            borderRadius: 8,
            fontSize: 12,
            lineHeight: 1.8,
            border: '1px solid rgba(148, 163, 184, 0.35)'
          }}
        >
          <div>
            <Typography.Text strong style={{ fontSize: 12 }}>
              推荐尺寸：
            </Typography.Text>
            <Typography.Text style={{ fontSize: 12 }}>
              宽 {recommend.width} px × 高 {recommend.height} px（比例 {recommend.ratioLabel}）
            </Typography.Text>
          </div>
          <div>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              最小尺寸：宽 {recommend.minWidth} px × 高 {recommend.minHeight} px，低于此在高清屏会发虚
            </Typography.Text>
          </div>
          {slots && slots.length > 0 ? (
            <div>
              <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                小程序端实际显示：
                {slots
                  .map((slot) => `${slot.label} ${slotPxLabel(slot)}`)
                  .join('；')}
              </Typography.Text>
            </div>
          ) : null}
          <div>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              {recommend.reason}
            </Typography.Text>
          </div>
          {natural ? (
            <div>
              <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                当前图片：宽 {natural.width} px × 高 {natural.height} px
              </Typography.Text>
            </div>
          ) : null}
          {fitHints.map((hint, index) => (
            <div key={`${index}-${hint.text}`}>
              <Typography.Text type={hint.tone} style={{ fontSize: 12 }}>
                {hint.text}
              </Typography.Text>
            </div>
          ))}
        </div>
      ) : null}
      <Space align='center' wrap style={{ marginBottom: 16 }}>
        <PermissionGate code='upload:image'>
          <Upload
            showUploadList={false}
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            beforeUpload={beforeUpload}
            customRequest={customRequest}
          >
            <Button icon={<UploadOutlined />} loading={uploading}>
              上传图片
            </Button>
          </Upload>
        </PermissionGate>
        {slots && slots.length > 0 ? (
          <PermissionGate code='upload:image'>
            <Button
              icon={<ScissorOutlined />}
              disabled={!value}
              onClick={() => setCropOpen(true)}
              title={value ? '按小程序展示位比例裁剪' : '请先上传或填写图片链接'}
            >
              裁剪
            </Button>
          </PermissionGate>
        ) : null}
        {value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>未设置</Typography.Text>
        )}
      </Space>
      {slots && slots.length > 0 && value ? (
        <ImageCropModal
          open={cropOpen}
          src={value}
          slots={slots}
          onCancel={() => setCropOpen(false)}
          onCropped={(url) => {
            form.setFieldValue(name, url)
            setCropOpen(false)
            message.success('已裁剪并上传')
          }}
        />
      ) : null}
    </>
  )
}
