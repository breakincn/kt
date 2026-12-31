import { EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Button, Card, Form, Image, Input, Modal, Space, Table, Tooltip, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { CreateSeasonPayload, Season } from '../../apis/client'
import { ImageUrlField } from '../../components/image-url-field'
import { SEASON_VISUAL_RECOMMENDED, SEASON_VISUAL_SLOTS } from '../../components/display-slots'
import { formatDateTime } from '../../utils/format'

const PAGE_SIZE = 20

type SeasonFormValues = {
  name: string
  logo?: string
  visual?: string
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

function seasonLogo(record: Season): string | null {
  return record.logo || record.logoPath || null
}

function seasonVisual(record: Season): string | null {
  return record.visual || record.visualPath || null
}

export const SeasonsPage = () => {
  const [messageApi, contextHolder] = message.useMessage()
  const [form] = Form.useForm<SeasonFormValues>()
  const [items, setItems] = useState<Season[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  // null 表示新建，有值表示编辑该赛季
  const [editing, setEditing] = useState<Season | null>(null)

  const load = useCallback(
    async (currentPage: number) => {
      setLoading(true)
      try {
        const res = await api.getSeasons({ perPage: PAGE_SIZE, currentPage })
        setItems(res?.data || [])
        setTotal(res?.pagination?.total || 0)
        setPage(currentPage)
      } catch (err) {
        messageApi.error(errorText(err, '加载赛季失败'))
      } finally {
        setLoading(false)
      }
    },
    [messageApi]
  )

  useEffect(() => {
    load(1)
  }, [load])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setOpen(true)
  }

  const openEdit = (record: Season) => {
    setEditing(record)
    form.setFieldsValue({
      name: record.name || '',
      logo: seasonLogo(record) || '',
      visual: seasonVisual(record) || ''
    })
    setOpen(true)
  }

  const onSave = async () => {
    let values: SeasonFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSaving(true)
    try {
      // 服务端对 logo / visual 的校验是「非空字符串」，留空时显式传 null（不能传空字符串）
      const payload: CreateSeasonPayload = {
        name: values.name.trim(),
        logo: values.logo?.trim() || null,
        visual: values.visual?.trim() || null
      }
      if (editing) {
        await api.updateSeason(editing.id, payload)
        messageApi.success('赛季已更新')
      } else {
        await api.createSeason(payload)
        messageApi.success('赛季已创建')
      }
      setOpen(false)
      form.resetFields()
      // 编辑留在当前页，新建回到第一页
      load(editing ? page : 1)
    } catch (err) {
      messageApi.error(errorText(err, editing ? '更新赛季失败' : '创建赛季失败'))
    } finally {
      setSaving(false)
    }
  }

  const columns: ColumnsType<Season> = [
    {
      title: '赛季名称',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名赛季'}</Typography.Text>
    },
    {
      title: 'Logo',
      key: 'logo',
      width: 96,
      render: (_, record) => {
        const value = seasonLogo(record)
        return value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
      }
    },
    {
      title: '宣传图',
      key: 'visual',
      width: 96,
      render: (_, record) => {
        const value = seasonVisual(record)
        return value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
      }
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (value?: string | null) => formatDateTime(value) || '—'
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Tooltip title='修改名称、Logo 与宣传图'>
          <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
            编辑
          </Button>
        </Tooltip>
      )
    }
  ]

  return (
    <>
      {contextHolder}
      <Card
        title='赛季管理'
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => load(page)} loading={loading}>
              刷新
            </Button>
            <Button type='primary' icon={<PlusOutlined />} onClick={openCreate}>
              新建赛季
            </Button>
          </Space>
        }
      >
        <Table<Season>
          rowKey='id'
          columns={columns}
          dataSource={items}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total,
            showSizeChanger: false,
            showTotal: (count) => `共 ${count} 个赛季`,
            onChange: (next) => load(next)
          }}
        />
      </Card>

      <Modal
        title={editing ? '编辑赛季' : '新建赛季'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建赛季'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='赛季名称'
            name='name'
            rules={[
              { required: true, message: '请输入赛季名称' },
              { max: 60, message: '赛季名称不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 2026 开跳街舞赛季' allowClear />
          </Form.Item>
          <ImageUrlField
            name='logo'
            label='Logo'
            placeholder='https://example.com/logo.png'
            extra='选填，可直接上传 png/jpg/webp（超过 1MB 会自动压缩），也可以填写已有图片链接。小程序端当前不展示 Logo，尺寸不限'
          />
          <ImageUrlField
            name='visual'
            label='宣传图'
            placeholder='https://example.com/visual.jpg'
            extra='选填，可直接上传 png/jpg/webp（超过 1MB 会自动压缩），也可以填写已有图片链接'
            slots={SEASON_VISUAL_SLOTS}
            recommend={SEASON_VISUAL_RECOMMENDED}
          />
        </Form>
      </Modal>
    </>
  )
}
