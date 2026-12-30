import { UploadOutlined } from '@ant-design/icons'
import { Button, Form, Image, Input, Space, Typography, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import { useState } from 'react'
import { api } from '../apis/client'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

type ImageUrlFieldProps = {
  /** 表单字段名，对应提交时的图片链接 */
  name: string
  label: string
  placeholder?: string
  extra?: string
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

/**
 * 图片字段：既能点「上传图片」直接传本地文件（服务端转存到云托管对象存储），
 * 也能手动填已有链接。上传成功后自动把返回的链接回填到输入框。
 */
export const ImageUrlField = ({ name, label, placeholder, extra }: ImageUrlFieldProps) => {
  const form = Form.useFormInstance()
  const [uploading, setUploading] = useState(false)
  const value = Form.useWatch(name, form) as string | undefined

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      message.error('仅支持 png、jpg、webp 格式的图片')
      return Upload.LIST_IGNORE
    }
    if (file.size > MAX_IMAGE_SIZE) {
      message.error('图片不能超过 5MB')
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
      <Space align='center' style={{ marginBottom: 16 }}>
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
        {value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>未设置</Typography.Text>
        )}
      </Space>
    </>
  )
}
