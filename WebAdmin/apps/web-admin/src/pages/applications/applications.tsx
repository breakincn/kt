import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, SolutionOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Descriptions, Image, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../../apis/client'
import type { Activity, Application, ApplicationProfile } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import {
  APPLICATION_STATE_COLORS,
  applicationStateLabel,
  errorText,
  formatDateTime
} from '../../utils/format'

const TYPE_LABELS: Record<string, string> = {
  personal: '个人',
  group: '团体'
}

export const ApplicationsPage = () => {
  const { message } = App.useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [matchId, setMatchId] = useSelectedMatch(searchParams.get('matchId') || undefined)
  const [activityId, setActivityId] = useState<string | undefined>(searchParams.get('activityId') || undefined)
  const [activities, setActivities] = useState<Activity[]>([])
  const [items, setItems] = useState<Application[]>([])
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<Application | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [actingId, setActingId] = useState<string>()

  const loadActivities = useCallback(
    async (targetMatchId: string) => {
      try {
        const res = await api.getActivities(targetMatchId)
        setActivities(res || [])
      } catch (err) {
        message.error(errorText(err, '加载报名活动失败'))
      }
    },
    [message]
  )

  const load = useCallback(
    async (targetActivityId: string) => {
      setLoading(true)
      try {
        const res = await api.getApplications(targetActivityId)
        setItems(res || [])
      } catch (err) {
        message.error(errorText(err, '加载报名申请失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    if (matchId) loadActivities(matchId)
    else {
      setActivities([])
      setActivityId(undefined)
    }
  }, [matchId, loadActivities])

  useEffect(() => {
    if (activityId) load(activityId)
    else setItems([])
  }, [activityId, load])

  // 选择变化时同步到地址栏，方便从「报名活动」页跳转过来
  useEffect(() => {
    const next = new URLSearchParams()
    if (matchId) next.set('matchId', matchId)
    if (activityId) next.set('activityId', activityId)
    setSearchParams(next, { replace: true })
  }, [matchId, activityId, setSearchParams])

  const activityOptions = useMemo(
    () =>
      activities.map((activity) => ({
        value: activity.id,
        label: `${activity.event?.name || '未知项目'}（上限 ${activity.maxNumOfApps}）`
      })),
    [activities]
  )

  const runAction = async (record: Application, action: 'approve' | 'reject' | 'checkIn') => {
    setActingId(record.id)
    try {
      if (action === 'approve') await api.approveApplication(record.id)
      if (action === 'reject') await api.rejectApplication(record.id)
      if (action === 'checkIn') await api.checkInApplication(record.id)
      message.success(
        action === 'approve' ? '已通过该报名' : action === 'reject' ? '已退回该报名' : '已完成签到'
      )
      if (activityId) load(activityId)
    } catch (err) {
      message.error(errorText(err, '操作失败'))
    } finally {
      setActingId(undefined)
    }
  }

  const openDetail = async (record: Application) => {
    setDetailOpen(true)
    setDetailLoading(true)
    try {
      const res = await api.getApplication(record.id)
      setDetail(res)
    } catch (err) {
      message.error(errorText(err, '加载报名详情失败'))
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const columns: ColumnsType<Application> = [
    {
      title: '报名人',
      dataIndex: 'name',
      key: 'name',
      width: 140,
      render: (value?: string) => <Typography.Text strong>{value || '未填写'}</Typography.Text>
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (value?: string) => value || '—'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 90,
      render: (value?: string) => TYPE_LABELS[value || ''] || value || '—'
    },
    {
      title: '号码牌',
      dataIndex: 'bibNo',
      key: 'bibNo',
      width: 120,
      render: (value?: string | null) => value || <Typography.Text type='secondary'>—</Typography.Text>
    },
    {
      title: '状态',
      dataIndex: 'state',
      key: 'state',
      width: 110,
      render: (value?: string) => (
        <Tag color={APPLICATION_STATE_COLORS[value || ''] || 'default'}>{applicationStateLabel(value)}</Tag>
      )
    },
    {
      title: '参赛选手',
      key: 'profile',
      render: (_, record) => {
        const profiles = record.profile || []
        if (profiles.length === 0) return <Typography.Text type='secondary'>—</Typography.Text>
        return (
          <Space wrap>
            {profiles.map((profile, index) => (
              <Tag key={`${profile.athleteId || index}`}>
                {profile.athlete?.nickname || profile.name || '未命名选手'}
              </Tag>
            ))}
          </Space>
        )
      }
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (value?: string | null) => formatDateTime(value) || '—'
    },
    {
      title: '操作',
      key: 'actions',
      width: 260,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type='link' size='small' icon={<EyeOutlined />} onClick={() => openDetail(record)}>
            详情
          </Button>
          <PermissionGate code='application:approve'>
            {record.state === 'pending' ? (
              <>
                <Popconfirm
                  title='通过该报名'
                  description='通过后会自动分配号码牌，确定继续？'
                  okText='通过'
                  cancelText='取消'
                  onConfirm={() => runAction(record, 'approve')}
                >
                  <Button
                    type='link'
                    size='small'
                    icon={<CheckOutlined />}
                    loading={actingId === record.id}
                  >
                    通过
                  </Button>
                </Popconfirm>
                <Popconfirm
                  title='退回该报名'
                  description='退回后选手需要重新提交，确定继续？'
                  okText='退回'
                  okButtonProps={{ danger: true }}
                  cancelText='取消'
                  onConfirm={() => runAction(record, 'reject')}
                >
                  <Button
                    type='link'
                    size='small'
                    danger
                    icon={<CloseOutlined />}
                    loading={actingId === record.id}
                  >
                    退回
                  </Button>
                </Popconfirm>
              </>
            ) : null}
          </PermissionGate>
          <PermissionGate code='application:checkin'>
            {record.state === 'noShow' ? (
              <Popconfirm
                title='为该报名签到'
                description='签到后选手进入已检录状态，确定继续？'
                okText='签到'
                cancelText='取消'
                onConfirm={() => runAction(record, 'checkIn')}
              >
                <Button
                  type='link'
                  size='small'
                  icon={<SolutionOutlined />}
                  loading={actingId === record.id}
                >
                  签到
                </Button>
              </Popconfirm>
            ) : null}
          </PermissionGate>
        </Space>
      )
    }
  ]

  const profileColumns: ColumnsType<ApplicationProfile> = [
    {
      title: '选手',
      key: 'athlete',
      width: 140,
      render: (_, profile) => profile.athlete?.nickname || profile.name || '—'
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (value?: string) => value || '—'
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
      render: (value?: string) => value || '—'
    },
    {
      title: '证件号',
      dataIndex: 'idCard',
      key: 'idCard',
      width: 180,
      render: (value?: string | null) => value || '—'
    },
    {
      title: '紧急联系人',
      dataIndex: 'emergency',
      key: 'emergency',
      width: 140,
      render: (value?: string | null) => value || '—'
    },
    {
      title: '材料',
      key: 'photos',
      render: (_, profile) => {
        const photos = [...(profile.idCardPhoto || []), ...(profile.insurance || [])]
        if (photos.length === 0) return <Typography.Text type='secondary'>未上传</Typography.Text>
        return (
          <Image.PreviewGroup>
            <Space>
              {photos.map((url, index) => (
                <Image key={`${url}-${index}`} src={url} width={40} height={40} style={{ objectFit: 'cover' }} />
              ))}
            </Space>
          </Image.PreviewGroup>
        )
      }
    }
  ]

  return (
    <>
      <Card
        title='报名审批'
        extra={
          <Space>
            <MatchSelect value={matchId} onChange={(next) => setMatchId(next)} placeholder='选择赛事' />
            <Select
              style={{ width: 280 }}
              placeholder='选择报名活动'
              value={activityId}
              disabled={!matchId}
              options={activityOptions}
              onChange={(next) => setActivityId(next)}
              notFoundContent={matchId ? '该赛事还没有报名活动' : '请先选择赛事'}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => activityId && load(activityId)}
              loading={loading}
              disabled={!activityId}
            >
              刷新
            </Button>
          </Space>
        }
      >
        {!activityId ? (
          <Alert type='info' showIcon message='请先选择赛事与报名活动，再审批该项目的报名申请' />
        ) : (
          <Table<Application>
            rowKey='id'
            columns={columns}
            dataSource={items}
            loading={loading}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 条报名` }}
          />
        )}
      </Card>

      <Modal
        title='报名详情'
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={900}
        destroyOnClose
      >
        {detailLoading ? (
          <Typography.Text type='secondary'>加载中…</Typography.Text>
        ) : detail ? (
          <>
            <Descriptions size='small' column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label='报名人'>{detail.name || '—'}</Descriptions.Item>
              <Descriptions.Item label='手机号'>{detail.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label='类型'>{TYPE_LABELS[detail.type || ''] || detail.type || '—'}</Descriptions.Item>
              <Descriptions.Item label='状态'>
                <Tag color={APPLICATION_STATE_COLORS[detail.state || ''] || 'default'}>
                  {applicationStateLabel(detail.state)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label='号码牌'>{detail.bibNo || '—'}</Descriptions.Item>
              <Descriptions.Item label='提交时间'>{formatDateTime(detail.createdAt) || '—'}</Descriptions.Item>
            </Descriptions>
            <Table<ApplicationProfile>
              rowKey={(_, index) => String(index)}
              columns={profileColumns}
              dataSource={detail.profile || []}
              pagination={false}
              scroll={{ x: 'max-content' }}
              size='small'
            />
          </>
        ) : (
          <Typography.Text type='secondary'>未获取到报名详情</Typography.Text>
        )}
      </Modal>
    </>
  )
}
