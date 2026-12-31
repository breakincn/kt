import { ScissorOutlined, UploadOutlined } from '@ant-design/icons'
import { App, Button, Form, Image, Input, Space, Typography, Upload } from 'antd'
import type { UploadProps } from 'antd'
import { useState } from 'react'
import { api } from '../apis/client'
import type { DisplaySlot } from './display-slots'
import { ImageCropModal } from './image-crop-modal'

const MAX_IMAGE_SIZE = 1 * 1024 * 1024
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

type ImageUrlFieldProps = {
  /** 表单字段名，对应提交时的图片链接 */
  name: string
  label: string
  placeholder?: string
  extra?: string
  /**
   * 该图片在小程序端的展示位。传入后会出现「裁剪」按钮，
   * 运营可按展示位比例裁剪，避免小程序 aspectFill 居中裁掉主体。
   */
  slots?: DisplaySlot[]
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

/**
 * 图片字段：既能点「上传图片」直接传本地文件（服务端转存到云托管对象存储），
 * 也能手动填已有链接，还能按小程序展示位比例裁剪。上传/裁剪成功后自动回填链接。
 */
export const ImageUrlField = ({ name, label, placeholder, extra, slots }: ImageUrlFieldProps) => {
  // 用 App.useApp() 拿到的 message 会跟随 ConfigProvider 的深浅色主题（静态 message 不会）
  const { message } = App.useApp()
  const form = Form.useFormInstance()
  const [uploading, setUploading] = useState(false)
  const [cropOpen, setCropOpen] = useState(false)
  const value = Form.useWatch(name, form) as string | undefined

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      message.error('仅支持 png、jpg、webp 格式的图片')
      return Upload.LIST_IGNORE
    }
    if (file.size > MAX_IMAGE_SIZE) {
      message.error('图片不能超过 1MB')
      return Upload.LIST_IGNORE
    }
    return true
  }

  const customRequest: UploadProps['customRequest'] = async (options) => {
    const file = options.file as File
    setUploading(true)
    try {
      const result = await api.uploadImage(file)
      form.setFieldValue(name, result.url)
      message.success('图片已上传')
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
      <Form.Item label={label} name={name} extra={extra} style={{ marginBottom: 8 }}>
        <Input placeholder={placeholder || 'https://example.com/image.png'} allowClear />
      </Form.Item>
      <Space align='center' wrap style={{ marginBottom: 16 }}>
        <Upload
          showUploadList={false}
          accept={ACCEPTED_TYPES.join(',')}
          beforeUpload={beforeUpload}
          customRequest={customRequest}
        >
          <Button icon={<UploadOutlined />} loading={uploading}>
            上传图片
          </Button>
        </Upload>
        {slots && slots.length > 0 ? (
          <Button
            icon={<ScissorOutlined />}
            disabled={!value}
            onClick={() => setCropOpen(true)}
            title={value ? '按小程序展示位比例裁剪' : '请先上传或填写图片链接'}
          >
            裁剪
          </Button>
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
