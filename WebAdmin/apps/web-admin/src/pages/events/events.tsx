import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { BibNoSpec, DanceStyle, EventType, MatchEvent, SaveEventPayload } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import {
  DANCE_STYLE_LABELS,
  EVENT_TYPE_LABELS,
  danceStyleLabel,
  errorText,
  eventStatusLabel,
  eventTypeLabel
} from '../../utils/format'

type EventFormValues = {
  name: string
  type: EventType
  style: DanceStyle
  prefix?: string
  suffix?: string
  startNo: number
  endNo: number
}

const STATUS_COLORS: Record<string, string> = {
  new: 'default',
  running: 'processing',
  finished: 'success'
}

const TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const STYLE_OPTIONS = Object.entries(DANCE_STYLE_LABELS).map(([value, label]) => ({ value, label }))

/** 服务端号码牌前后缀只允许字母、连字符与下划线 */
const AFFIX_PATTERN = /^[a-zA-Z-_]+$/

function eventBibNoSpec(record: MatchEvent): BibNoSpec | null {
  return record.bibNoSpec || record.bibNo || null
}

export const EventsPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<EventFormValues>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<MatchEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  // null 表示新建，有值表示编辑该项目
  const [editing, setEditing] = useState<MatchEvent | null>(null)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const res = await api.getEvents(targetMatchId)
        setItems(res || [])
      } catch (err) {
        message.error(errorText(err, '加载赛事项目失败'))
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
    form.setFieldsValue({ type: 'single', style: 'breaking', startNo: 1, endNo: 100 })
    setOpen(true)
  }

  const openEdit = (record: MatchEvent) => {
    const spec = eventBibNoSpec(record)
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      name: record.name || '',
      type: (record.type as EventType) || 'single',
      style: (record.style as DanceStyle) || 'breaking',
      prefix: spec?.prefix || '',
      suffix: spec?.suffix || '',
      startNo: spec?.startNo ?? 1,
      endNo: spec?.endNo ?? 100
    })
    setOpen(true)
  }

  const onSave = async () => {
    if (!matchId) return
    let values: EventFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    const payload: SaveEventPayload = {
      name: values.name.trim(),
      type: values.type,
      style: values.style,
      bibNoSpec: {
        // 服务端对空串会抛 Invalid prefix，这里统一转成 null
        prefix: values.prefix?.trim() || null,
        suffix: values.suffix?.trim() || null,
        startNo: values.startNo,
        endNo: values.endNo
      }
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateEvent(editing.id, payload)
        message.success('项目已更新')
      } else {
        await api.createEvent(matchId, payload)
        message.success('项目已创建')
      }
      setOpen(false)
      form.resetFields()
      load(matchId)
    } catch (err) {
      message.error(errorText(err, editing ? '更新项目失败' : '创建项目失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: MatchEvent) => {
    if (!matchId) return
    try {
      await api.deleteEvent(record.id)
      message.success('项目已删除')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '删除项目失败'))
    }
  }

  const columns: ColumnsType<MatchEvent> = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名项目'}</Typography.Text>
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (value?: string) => <Tag>{eventTypeLabel(value)}</Tag>
    },
    {
      title: '舞种',
      dataIndex: 'style',
      key: 'style',
      width: 120,
      render: (value?: string) => danceStyleLabel(value)
    },
    {
      title: '号码牌规则',
      key: 'bibNoSpec',
      width: 240,
      render: (_, record) => {
        const spec = eventBibNoSpec(record)
        if (!spec) return <Typography.Text type='secondary'>—</Typography.Text>
        const prefix = spec.prefix || ''
        const suffix = spec.suffix || ''
        return (
          <Typography.Text>
            {prefix}
            {spec.startNo} ~ {spec.endNo}
            {suffix}
          </Typography.Text>
        )
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (value?: string) => (
        <Tag color={STATUS_COLORS[value || ''] || 'default'}>{eventStatusLabel(value)}</Tag>
      )
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => {
        const editable = !record.status || record.status === 'new'
        return (
          <PermissionGate code='event:write'>
            <Space>
              {editable ? (
                <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  编辑
                </Button>
              ) : (
                <Tooltip title='项目已开始或已结束，类型、舞种与号码牌规则不能再改'>
                  <Typography.Text type='secondary'>不可编辑</Typography.Text>
                </Tooltip>
              )}
              <Popconfirm
                title='删除该项目'
                description='项目下的报名、赛制与场次会一并删除，确定继续？'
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
    }
  ]

  return (
    <>
      <Card
        title='赛事项目'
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
            <PermissionGate code='event:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!matchId}>
                新建项目
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它下面的比赛项目' />
        ) : (
          <Table<MatchEvent>
            rowKey='id'
            columns={columns}
            dataSource={items}
            loading={loading}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 个项目` }}
          />
        )}
      </Card>

      <Modal
        title={editing ? '编辑项目' : '新建项目'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建项目'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={560}
      >
        {editing ? (
          <Alert
            type='info'
            showIcon
            style={{ marginBottom: 16 }}
            message='保存后会覆盖该项目的名称、类型、舞种与号码牌规则'
          />
        ) : null}
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='项目名称'
            name='name'
            rules={[
              { required: true, message: '请输入项目名称' },
              { max: 60, message: '项目名称不能超过 60 个字符' }
            ]}
            extra='同一赛事下项目名称不能重复'
          >
            <Input placeholder='如 成人组 Breaking 1v1' allowClear />
          </Form.Item>
          <Form.Item label='类型' name='type' rules={[{ required: true, message: '请选择项目类型' }]}>
            <Select options={TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item label='舞种' name='style' rules={[{ required: true, message: '请选择舞种' }]}>
            <Select options={STYLE_OPTIONS} />
          </Form.Item>
          <Form.Item
            label='号码牌前缀'
            name='prefix'
            extra='选填，只能包含字母、连字符与下划线'
            rules={[
              {
                validator(_, value: string | undefined) {
                  if (!value?.trim() || AFFIX_PATTERN.test(value.trim())) return Promise.resolve()
                  return Promise.reject(new Error('只能包含字母、连字符（-）与下划线（_）'))
                }
              }
            ]}
          >
            <Input placeholder='如 KT-' allowClear />
          </Form.Item>
          <Form.Item
            label='号码牌后缀'
            name='suffix'
            extra='选填，只能包含字母、连字符与下划线'
            rules={[
              {
                validator(_, value: string | undefined) {
                  if (!value?.trim() || AFFIX_PATTERN.test(value.trim())) return Promise.resolve()
                  return Promise.reject(new Error('只能包含字母、连字符（-）与下划线（_）'))
                }
              }
            ]}
          >
            <Input placeholder='如 _A' allowClear />
          </Form.Item>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item
              label='起始号码'
              name='startNo'
              rules={[{ required: true, message: '请输入起始号码' }]}
              style={{ flex: 1 }}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label='结束号码'
              name='endNo'
              dependencies={['startNo']}
              rules={[
                { required: true, message: '请输入结束号码' },
                ({ getFieldValue }) => ({
                  validator(_, value: number) {
                    const start = getFieldValue('startNo') as number | undefined
                    if (!value || !start || value > start) return Promise.resolve()
                    return Promise.reject(new Error('结束号码必须大于起始号码'))
                  }
                })
              ]}
              style={{ flex: 1 }}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item shouldUpdate noStyle>
            {({ getFieldValue }) => {
              const prefix = (getFieldValue('prefix') as string | undefined)?.trim() || ''
              const suffix = (getFieldValue('suffix') as string | undefined)?.trim() || ''
              const start = getFieldValue('startNo') as number | undefined
              const end = getFieldValue('endNo') as number | undefined
              const invalid = [prefix, suffix].filter((value) => value && !AFFIX_PATTERN.test(value))
              return (
                <div>
                  <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                    号码牌示例：{prefix}
                    {start ?? '?'} ~ {end ?? '?'}
                    {suffix}
                  </Typography.Text>
                  {invalid.length > 0 ? (
                    <div>
                      <Typography.Text type='danger' style={{ fontSize: 12 }}>
                        前缀/后缀只能包含字母、连字符（-）与下划线（_），不能含数字
                      </Typography.Text>
                    </div>
                  ) : null}
                </div>
              )
            }}
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
