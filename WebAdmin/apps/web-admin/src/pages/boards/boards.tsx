import { DeleteOutlined, EditOutlined, FundProjectionScreenOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Form, Input, Modal, Popconfirm, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../apis/client'
import type { Board } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { errorText } from '../../utils/format'

type BoardFormValues = { name: string }

export const BoardsPage = () => {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [form] = Form.useForm<BoardFormValues>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<Board[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Board | null>(null)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const res = await api.getBoards(targetMatchId)
        setItems(res || [])
      } catch (err) {
        message.error(errorText(err, '加载屏幕失败'))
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
    setOpen(true)
  }

  const openEdit = (record: Board) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({ name: record.name || '' })
    setOpen(true)
  }

  const onSave = async () => {
    if (!matchId) return
    let values: BoardFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateBoard(matchId, editing.id, values.name.trim())
        message.success('屏幕已更新')
      } else {
        await api.createBoard(matchId, values.name.trim())
        message.success('屏幕已添加')
      }
      setOpen(false)
      form.resetFields()
      load(matchId)
    } catch (err) {
      message.error(errorText(err, editing ? '更新屏幕失败' : '添加屏幕失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: Board) => {
    if (!matchId) return
    try {
      await api.deleteBoard(matchId, record.id)
      message.success('屏幕已删除')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '删除屏幕失败'))
    }
  }

  const columns: ColumnsType<Board> = [
    {
      title: '屏幕名称',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名屏幕'}</Typography.Text>
    },
    {
      title: '屏幕编码',
      dataIndex: 'code',
      key: 'code',
      width: 220,
      render: (value?: string) =>
        value ? <Typography.Text copyable>{value}</Typography.Text> : <Typography.Text type='secondary'>—</Typography.Text>
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='board:write'>
          <Space>
            <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
              改名
            </Button>
            <Popconfirm
              title='删除该屏幕'
              description='删除后该屏幕将无法再投屏展示赛程与比分，确定继续？'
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
        title='屏幕管理'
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
            <Button
              icon={<FundProjectionScreenOutlined />}
              onClick={() => navigate('/screen-console')}
              disabled={!matchId}
            >
              投屏控制台
            </Button>
            <PermissionGate code='board:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate} disabled={!matchId}>
                添加屏幕
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它的现场屏幕' />
        ) : (
          <Table<Board>
            rowKey='id'
            columns={columns}
            dataSource={items}
            loading={loading}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 块屏幕` }}
          />
        )}
      </Card>

      <Modal
        title={editing ? '修改屏幕名称' : '添加屏幕'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '添加'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='屏幕名称'
            name='name'
            rules={[
              { required: true, message: '请输入屏幕名称' },
              { max: 60, message: '屏幕名称不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 主舞台大屏' allowClear />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
