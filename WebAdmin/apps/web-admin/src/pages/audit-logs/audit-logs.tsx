import { ReloadOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, DatePicker, Input, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Dayjs } from 'dayjs'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { AuditLogItem } from '../../apis/client'
import { SUB_ROLE_LABELS, errorText, formatDateTime, permissionLabel } from '../../utils/format'

const PAGE_SIZE = 20

export const AuditLogsPage = () => {
  const { message } = App.useApp()
  const [items, setItems] = useState<AuditLogItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [action, setAction] = useState('')
  const [actorUserId, setActorUserId] = useState('')
  const [range, setRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true)
      try {
        const res = await api.getAuditLogs({
          perPage: PAGE_SIZE,
          currentPage: targetPage,
          action: action.trim() || undefined,
          actorUserId: actorUserId.trim() || undefined,
          startFrom: range?.[0] ? range[0].toISOString() : undefined,
          endAt: range?.[1] ? range[1].toISOString() : undefined
        })
        setItems(res.data || [])
        setTotal(res.pagination?.total ?? 0)
      } catch (err) {
        message.error(errorText(err, '加载操作日志失败'))
      } finally {
        setLoading(false)
      }
    },
    [message, action, actorUserId, range]
  )

  useEffect(() => {
    load(page)
  }, [load, page])

  const columns: ColumnsType<AuditLogItem> = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (value?: string | null) => formatDateTime(value) || '—'
    },
    {
      title: '操作人',
      key: 'actor',
      width: 200,
      render: (_, record) => (
        <Space direction='vertical' size={0}>
          <Typography.Text>{record.actorUsername || record.actorNickname || record.actorUserId}</Typography.Text>
          {record.actorSubRole ? (
            <Tag color='blue'>{SUB_ROLE_LABELS[record.actorSubRole] || record.actorSubRole}</Tag>
          ) : (
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              主账号
            </Typography.Text>
          )}
        </Space>
      )
    },
    {
      title: '动作',
      dataIndex: 'action',
      key: 'action',
      width: 200,
      render: (value: string) =>
        value.includes(':') ? <Tag>{permissionLabel(value)}</Tag> : <Tag color='purple'>{value}</Tag>
    },
    {
      title: '请求',
      key: 'request',
      render: (_, record) => (
        <Space direction='vertical' size={0}>
          <Typography.Text code>
            {record.method} {record.path}
          </Typography.Text>
          {record.entityId ? (
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              {record.entityType} · {record.entityId}
            </Typography.Text>
          ) : null}
        </Space>
      )
    },
    {
      title: '结果',
      dataIndex: 'statusCode',
      key: 'statusCode',
      width: 90,
      render: (value: number) => <Tag color={value < 400 ? 'success' : 'error'}>{value}</Tag>
    }
  ]

  return (
    <Card
      title='操作日志'
      extra={
        <Space>
          <Input
            placeholder='按动作过滤，如 season:write'
            value={action}
            onChange={(e) => setAction(e.target.value)}
            allowClear
            style={{ width: 220 }}
          />
          <Input
            placeholder='按操作人 ID 过滤'
            value={actorUserId}
            onChange={(e) => setActorUserId(e.target.value)}
            allowClear
            style={{ width: 200 }}
          />
          <DatePicker.RangePicker
            showTime
            value={range}
            onChange={(values) => setRange(values as [Dayjs | null, Dayjs | null] | null)}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setPage(1)
              load(1)
            }}
            loading={loading}
          >
            查询
          </Button>
        </Space>
      }
    >
      <Alert
        type='info'
        showIcon
        style={{ marginBottom: 16 }}
        message='记录本租户下所有写操作（新增、修改、删除、审批），密码与登录码已脱敏'
      />
      <Table<AuditLogItem>
        rowKey='id'
        columns={columns}
        dataSource={items}
        loading={loading}
        scroll={{ x: 'max-content' }}
        expandable={{
          expandedRowRender: (record) => (
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {record.payloadJson ? JSON.stringify(record.payloadJson, null, 2) : '（无请求体）'}
            </pre>
          )
        }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total,
          showSizeChanger: false,
          showTotal: (count) => `共 ${count} 条记录`,
          onChange: (next) => setPage(next)
        }}
      />
    </Card>
  )
}
