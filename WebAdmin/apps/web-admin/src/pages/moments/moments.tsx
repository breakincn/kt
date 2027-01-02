import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Image, Input, Modal, Popconfirm, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { Moment } from '../../apis/client'
import { ImageUrlField } from '../../components/image-url-field'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { errorText, formatDateTime } from '../../utils/format'

const PAGE_SIZE = 12

type MomentFormValues = {
  momentUrl: string
  description?: string
}

export const MomentsPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<MomentFormValues>()
  const [descForm] = Form.useForm<{ description: string }>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<Moment[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [descTarget, setDescTarget] = useState<Moment | null>(null)
  const [descOpen, setDescOpen] = useState(false)
  const [descSaving, setDescSaving] = useState(false)

  const load = useCallback(
    async (targetMatchId: string, currentPage: number) => {
      setLoading(true)
      try {
        const res = await api.getMoments(targetMatchId, { perPage: PAGE_SIZE, currentPage })
        setItems(res?.data || [])
        setTotal(res?.pagination?.total || 0)
        setPage(currentPage)
      } catch (err) {
        message.error(errorText(err, '加载瞬间失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    if (matchId) load(matchId, 1)
    else {
      setItems([])
      setTotal(0)
    }
  }, [matchId, load])

  const openCreate = () => {
    form.resetFields()
    setOpen(true)
  }

  const onCreate = async () => {
    if (!matchId) return
    let values: MomentFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSaving(true)
    try {
      await api.createMoments(matchId, [
        { momentUrl: values.momentUrl.trim(), description: values.description?.trim() || '' }
      ])
      message.success('瞬间已添加')
      setOpen(false)
      form.resetFields()
      load(matchId, 1)
    } catch (err) {
      message.error(errorText(err, '添加瞬间失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: Moment) => {
    if (!matchId) return
    try {
      await api.deleteMoments([record.id])
      message.success('瞬间已删除')
      load(matchId, page)
    } catch (err) {
      message.error(errorText(err, '删除瞬间失败'))
    }
  }

  const openDescription = (record: Moment) => {
    setDescTarget(record)
    descForm.resetFields()
    descForm.setFieldsValue({ description: record.description || '' })
    setDescOpen(true)
  }

  const onSaveDescription = async () => {
    if (!descTarget || !matchId) return
    let values: { description: string }
    try {
      values = await descForm.validateFields()
    } catch {
      return
    }
    setDescSaving(true)
    try {
      await api.updateMomentDescription(descTarget.id, values.description?.trim() || null)
      message.success('描述已更新')
      setDescOpen(false)
      load(matchId, page)
    } catch (err) {
      message.error(errorText(err, '更新描述失败'))
    } finally {
      setDescSaving(false)
    }
  }

  const columns: ColumnsType<Moment> = [
    {
      title: '图片',
      dataIndex: 'fullUrl',
      key: 'fullUrl',
      width: 120,
      render: (value: string) =>
        value ? (
          <Image src={value} width={72} height={72} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (value?: string | null) =>
        value || <Typography.Text type='secondary'>未填写</Typography.Text>
    },
    {
      title: '添加时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (value?: string | null) => formatDateTime(value) || '—'
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='moment:write'>
          <Space>
            <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openDescription(record)}>
              描述
            </Button>
            <Popconfirm
              title='删除该瞬间'
              okText='删除'
              okButtonProps={{ danger: true }}
              cancelText='取消'
              onConfirm={() => onDelete(record)}
            >
              <Button type='link' size='small' danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          </Space>
        </PermissionGate>
      )
    }
  ]

  return (
    <>
      <Card
        title='赛事瞬间'
        extra={
          <Space>
            <MatchSelect value={matchId} onChange={(next) => setMatchId(next)} placeholder='选择赛事' />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => matchId && load(matchId, page)}
              loading={loading}
              disabled={!matchId}
            >
              刷新
            </Button>
            <PermissionGate code='moment:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!matchId}>
                添加瞬间
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它的精彩瞬间照片' />
        ) : (
          <Table<Moment>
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
              showTotal: (count) => `共 ${count} 张`,
              onChange: (next) => load(matchId, next)
            }}
          />
        )}
      </Card>

      <Modal
        title='添加瞬间'
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onCreate}
        okText='添加'
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={560}
      >
        <Form form={form} layout='vertical' preserve={false}>
          <ImageUrlField
            name='momentUrl'
            label='瞬间图片'
            required
            placeholder='https://example.com/moment.jpg'
            extra='可直接上传 png/jpg/webp（超过 1MB 会自动压缩），也可以填写已有图片链接'
          />
          <Form.Item label='描述' name='description' extra='选填，展示在小程序瞬间列表'>
            <Input.TextArea rows={3} placeholder='如 决赛现场精彩瞬间' />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title='修改描述'
        open={descOpen}
        onCancel={() => setDescOpen(false)}
        onOk={onSaveDescription}
        okText='保存'
        cancelText='取消'
        confirmLoading={descSaving}
        destroyOnClose
      >
        <Form form={descForm} layout='vertical' preserve={false}>
          <Form.Item label='描述' name='description' extra='留空表示不展示描述'>
            <Input.TextArea rows={4} placeholder='输入这张瞬间的说明' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
