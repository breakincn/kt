import { DeleteOutlined, EditOutlined, FileTextOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Image,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { Official, OfficialFunctionType, SaveOfficialPayload } from '../../apis/client'
import { ImageUrlField } from '../../components/image-url-field'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { OFFICIAL_TYPE_LABELS, errorText, officialTypeLabel } from '../../utils/format'

type OfficialFormValues = {
  name: string
  title?: string
  country: string
  functionType: OfficialFunctionType
  avatar?: string
}

const TYPE_OPTIONS = Object.entries(OFFICIAL_TYPE_LABELS).map(([value, label]) => ({ value, label }))

/** 服务端按职能分组返回，这里摊平成列表并保留职能字段 */
function flattenOfficials(grouped: Record<string, Official[]> | null | undefined): Official[] {
  if (!grouped) return []
  return Object.entries(grouped).flatMap(([type, list]) =>
    (list || []).map((official) => ({ ...official, type: official.type || type }))
  )
}

export const OfficialsPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<OfficialFormValues>()
  const [introForm] = Form.useForm<{ content: string }>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<Official[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Official | null>(null)
  const [introTarget, setIntroTarget] = useState<Official | null>(null)
  const [introOpen, setIntroOpen] = useState(false)
  const [introSaving, setIntroSaving] = useState(false)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const res = await api.getOfficials(targetMatchId)
        setItems(flattenOfficials(res))
      } catch (err) {
        message.error(errorText(err, '加载官员失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    if (matchId) load(matchId)
    else setItems([])
  }, [matchId, load])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ functionType: 'judge' })
    setOpen(true)
  }

  const openEdit = (record: Official) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      name: record.name || '',
      title: record.title || '',
      country: record.country || '',
      functionType: (record.type as OfficialFunctionType) || 'judge',
      avatar: record.avatar || ''
    })
    setOpen(true)
  }

  const onSave = async () => {
    if (!matchId) return
    let values: OfficialFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    const payload: SaveOfficialPayload = {
      name: values.name.trim(),
      title: values.title?.trim() || null,
      country: values.country.trim(),
      functionType: values.functionType,
      avatar: values.avatar?.trim() || null
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateOfficial(editing.id, payload)
        message.success('官员信息已更新')
      } else {
        await api.createOfficial(matchId, payload)
        message.success('官员已添加')
      }
      setOpen(false)
      form.resetFields()
      load(matchId)
    } catch (err) {
      message.error(errorText(err, editing ? '更新官员失败' : '添加官员失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: Official) => {
    if (!matchId) return
    try {
      await api.deleteOfficial(record.id)
      message.success('官员已删除')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '删除官员失败'))
    }
  }

  const openIntroduction = async (record: Official) => {
    setIntroTarget(record)
    introForm.resetFields()
    setIntroOpen(true)
    try {
      const res = await api.getOfficialIntroduction(record.id)
      introForm.setFieldsValue({ content: res?.content || '' })
    } catch (err) {
      message.error(errorText(err, '加载介绍失败'))
    }
  }

  const onSaveIntroduction = async () => {
    if (!introTarget) return
    let values: { content: string }
    try {
      values = await introForm.validateFields()
    } catch {
      return
    }
    setIntroSaving(true)
    try {
      await api.saveOfficialIntroduction(introTarget.id, values.content)
      message.success('介绍已保存')
      setIntroOpen(false)
    } catch (err) {
      message.error(errorText(err, '保存介绍失败'))
    } finally {
      setIntroSaving(false)
    }
  }

  const columns: ColumnsType<Official> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名'}</Typography.Text>
    },
    {
      title: '职能',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (value?: string) => <Tag color='blue'>{officialTypeLabel(value)}</Tag>
    },
    {
      title: '头衔',
      dataIndex: 'title',
      key: 'title',
      width: 160,
      render: (value?: string | null) => value || <Typography.Text type='secondary'>—</Typography.Text>
    },
    {
      title: '国家 / 地区',
      dataIndex: 'country',
      key: 'country',
      width: 140,
      render: (value?: string) => value || '—'
    },
    {
      title: '头像',
      dataIndex: 'avatar',
      key: 'avatar',
      width: 96,
      render: (value?: string | null) =>
        value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
    },
    {
      title: '操作',
      key: 'actions',
      width: 220,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='official:write'>
          <Space>
            <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
              编辑
            </Button>
            <Button type='link' size='small' icon={<FileTextOutlined />} onClick={() => openIntroduction(record)}>
              介绍
            </Button>
            <Popconfirm
              title='删除该官员'
              description='删除后其账号将无法登录执裁端，确定继续？'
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
        title='赛事官员'
        extra={
          <Space>
            <MatchSelect value={matchId} onChange={(next) => setMatchId(next)} placeholder='选择赛事' />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => matchId && load(matchId)}
              loading={loading}
              disabled={!matchId}
            >
              刷新
            </Button>
            <PermissionGate code='official:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!matchId}>
                添加官员
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它的官员（裁判、DJ、MC 等）' />
        ) : (
          <Table<Official>
            rowKey='id'
            columns={columns}
            dataSource={items}
            loading={loading}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 位官员` }}
          />
        )}
      </Card>

      <Modal
        title={editing ? '编辑官员' : '添加官员'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '添加'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={560}
      >
        {editing ? (
          <Alert
            type='warning'
            showIcon
            style={{ marginBottom: 16 }}
            message='修改后职能不会变更；如需更换职能，请删除后重新添加'
          />
        ) : (
          <Alert
            type='info'
            showIcon
            style={{ marginBottom: 16 }}
            message='裁判、裁判长、主评审、叫号员、检录员会自动创建执裁账号'
          />
        )}
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='姓名'
            name='name'
            rules={[
              { required: true, message: '请输入姓名' },
              { max: 60, message: '姓名不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 张三' allowClear />
          </Form.Item>
          <Form.Item label='职能' name='functionType' rules={[{ required: true, message: '请选择职能' }]}>
            <Select options={TYPE_OPTIONS} disabled={!!editing} />
          </Form.Item>
          <Form.Item label='头衔' name='title' extra='选填，如「国际级裁判」'>
            <Input placeholder='如 国际级裁判' allowClear />
          </Form.Item>
          <Form.Item
            label='国家 / 地区'
            name='country'
            rules={[{ required: true, message: '请输入国家或地区' }]}
          >
            <Input placeholder='如 中国' allowClear />
          </Form.Item>
          <ImageUrlField
            name='avatar'
            label='头像'
            placeholder='https://example.com/avatar.jpg'
            extra='选填，可直接上传 png/jpg/webp（超过 1MB 会自动压缩），也可以填写已有图片链接'
          />
        </Form>
      </Modal>

      <Modal
        title={`官员介绍 · ${introTarget?.name || ''}`}
        open={introOpen}
        onCancel={() => setIntroOpen(false)}
        onOk={onSaveIntroduction}
        okText='保存介绍'
        cancelText='取消'
        confirmLoading={introSaving}
        destroyOnClose
        width={640}
      >
        <Form form={introForm} layout='vertical' preserve={false}>
          <Form.Item
            label='介绍内容'
            name='content'
            rules={[{ required: true, message: '请输入介绍内容' }]}
            extra='小程序端官员详情页展示的文案'
          >
            <Input.TextArea rows={8} placeholder='输入该官员的简介、执裁经历等' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
