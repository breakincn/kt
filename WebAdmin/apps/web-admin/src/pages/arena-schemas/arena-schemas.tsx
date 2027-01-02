import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../apis/client'
import type { ArenaSchemaItem, Official } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { errorText, officialTypeLabel } from '../../utils/format'

/** 只有裁判类官员可以进裁判组 */
const REFEREE_TYPES = new Set(['judge', 'headJudge', 'chair'])

type ArenaSchemaFormValues = {
  name: string
  referees: { members: string[] }[]
}

function flattenOfficials(grouped: Record<string, Official[]> | null | undefined): Official[] {
  if (!grouped) return []
  return Object.entries(grouped).flatMap(([type, list]) =>
    (list || []).map((official) => ({ ...official, type: official.type || type }))
  )
}

export const ArenaSchemasPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<ArenaSchemaFormValues>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<ArenaSchemaItem[]>([])
  const [officials, setOfficials] = useState<Official[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<ArenaSchemaItem | null>(null)

  const refereeOptions = useMemo(
    () =>
      officials
        .filter((official) => REFEREE_TYPES.has(official.type))
        .map((official) => ({
          value: official.id,
          label: `${official.name || '未命名'}（${officialTypeLabel(official.type)}）`
        })),
    [officials]
  )

  const officialName = useCallback(
    (id: string) => {
      const official = officials.find((item) => item.id === id)
      return official ? official.name || '未命名' : `已删除（${id}）`
    },
    [officials]
  )

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const [schemas, groupedOfficials] = await Promise.all([
          api.getArenaSchemas(targetMatchId),
          api.getOfficials(targetMatchId).catch(() => ({}) as Record<string, Official[]>)
        ])
        setItems(schemas || [])
        setOfficials(flattenOfficials(groupedOfficials))
      } catch (err) {
        message.error(errorText(err, '加载舞台方案失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    if (matchId) load(matchId)
    else {
      setItems([])
      setOfficials([])
    }
  }, [matchId, load])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ referees: [{ members: [] }] })
    setOpen(true)
  }

  const openEdit = (record: ArenaSchemaItem) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      name: record.name || '',
      referees: (record.referees || []).map((group) => ({ members: group || [] }))
    })
    setOpen(true)
  }

  const onSave = async () => {
    if (!matchId) return
    let values: ArenaSchemaFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    const referees = (values.referees || []).map((group) => group.members || [])
    const payload = { name: values.name.trim(), referees }
    setSaving(true)
    try {
      if (editing) {
        await api.updateArenaSchema(matchId, editing.id, payload)
        message.success('舞台方案已更新')
      } else {
        await api.createArenaSchema(matchId, payload)
        message.success('舞台方案已创建')
      }
      setOpen(false)
      form.resetFields()
      load(matchId)
    } catch (err) {
      message.error(errorText(err, editing ? '更新舞台方案失败' : '创建舞台方案失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: ArenaSchemaItem) => {
    if (!matchId) return
    try {
      await api.deleteArenaSchema(matchId, record.id)
      message.success('舞台方案已删除')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '删除舞台方案失败'))
    }
  }

  const columns: ColumnsType<ArenaSchemaItem> = [
    {
      title: '方案名称',
      dataIndex: 'name',
      key: 'name',
      width: 220,
      render: (value: string) => <Typography.Text strong>{value || '未命名方案'}</Typography.Text>
    },
    {
      title: '裁判组',
      key: 'referees',
      render: (_, record) =>
        (record.referees || []).length > 0 ? (
          <Space direction='vertical' size={4}>
            {(record.referees || []).map((group, index) => (
              <Space key={`${record.id}-${index}`} wrap>
                <Typography.Text type='secondary'>第 {index + 1} 组：</Typography.Text>
                {(group || []).length > 0 ? (
                  (group || []).map((id) => <Tag key={id}>{officialName(id)}</Tag>)
                ) : (
                  <Typography.Text type='secondary'>未指定</Typography.Text>
                )}
              </Space>
            ))}
          </Space>
        ) : (
          <Typography.Text type='secondary'>未配置裁判组</Typography.Text>
        )
    },
    {
      title: '组数',
      key: 'count',
      width: 90,
      render: (_, record) => (record.referees || []).length
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='arena-schema:write'>
          <Space>
            <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
              编辑
            </Button>
            <Popconfirm
              title='删除该舞台方案'
              description='已被赛程单元引用的方案删除后，需要重新为这些单元选择方案，确定继续？'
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
        title='舞台方案（场地与裁判配置）'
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
            <PermissionGate code='arena-schema:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!matchId}>
                新建方案
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它的舞台方案' />
        ) : (
          <>
            <Alert
              type='info'
              showIcon
              style={{ marginBottom: 16 }}
              message='每个裁判组对应赛程里的一个 cypher（并行打分单元）；方案组数必须不小于引用它的单元 cypher 总数'
            />
            {refereeOptions.length === 0 ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='该赛事还没有裁判类官员，请先到「赛事官员」添加裁判、裁判长或主评审'
              />
            ) : null}
            <Table<ArenaSchemaItem>
              rowKey='id'
              columns={columns}
              dataSource={items}
              loading={loading}
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 个方案` }}
            />
          </>
        )}
      </Card>

      <Modal
        title={editing ? '编辑舞台方案' : '新建舞台方案'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={640}
      >
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='方案名称'
            name='name'
            rules={[
              { required: true, message: '请输入方案名称' },
              { max: 60, message: '方案名称不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 主舞台三裁判' allowClear />
          </Form.Item>
          <Form.List
            name='referees'
            rules={[
              {
                validator: async (_, groups: ArenaSchemaFormValues['referees'] | undefined) => {
                  if (!groups || groups.length < 1) throw new Error('至少需要 1 个裁判组')
                }
              }
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <>
                <Typography.Text strong>裁判组</Typography.Text>
                {fields.map(({ key, name, ...restField }, index) => (
                  <Space key={key} align='baseline' style={{ display: 'flex', marginTop: 8 }}>
                    <Typography.Text type='secondary' style={{ width: 60 }}>
                      第 {index + 1} 组
                    </Typography.Text>
                    <Form.Item
                      {...restField}
                      name={[name, 'members']}
                      rules={[{ required: true, message: '请为该组选择至少 1 位裁判' }]}
                      style={{ marginBottom: 8, flex: 1 }}
                    >
                      <Select
                        mode='multiple'
                        placeholder='选择裁判'
                        options={refereeOptions}
                        style={{ minWidth: 320 }}
                      />
                    </Form.Item>
                    <Button
                      type='text'
                      danger
                      icon={<DeleteOutlined />}
                      disabled={fields.length <= 1}
                      onClick={() => remove(name)}
                    />
                  </Space>
                ))}
                <Button type='dashed' block icon={<PlusOutlined />} style={{ marginTop: 8 }} onClick={() => add({ members: [] })}>
                  添加裁判组
                </Button>
                <Form.ErrorList errors={errors} />
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  )
}
