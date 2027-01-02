import { QrcodeOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, InputNumber, Modal, Radio, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { QRCodeCanvas } from 'qrcode.react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { Board, BoardDisplayCategory, BoardDisplayKind, BoardDisplayParams } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import { WELCOME_TEMPLATE_COUNT } from '../screen/welcome-templates'
import { errorText } from '../../utils/format'
import './screen-console.css'

const CATEGORY_OPTIONS: { label: string; value: BoardDisplayCategory }[] = [
  { label: '实况屏幕', value: 'live' },
  { label: '通用屏幕', value: 'general' }
]

// 实况屏幕放比赛内容，通用屏幕放暖场内容；两者互斥
const KIND_OPTIONS: Record<BoardDisplayCategory, { label: string; value: BoardDisplayKind }[]> = {
  live: [
    { label: '实时对阵', value: 'liveBattle' },
    { label: '成绩表', value: 'scoreSheet' },
    { label: '排名', value: 'ranking' },
    { label: '出场顺序', value: 'runningOrder' },
    { label: '稍后回来', value: 'standby' }
  ],
  general: [
    { label: '欢迎页', value: 'welcome' },
    { label: '稍后回来', value: 'standby' }
  ]
}

type Draft = {
  category: BoardDisplayCategory
  kind: BoardDisplayKind
  params: BoardDisplayParams
}

function draftOf(board: Board): Draft {
  return {
    category: board.display?.category ?? 'live',
    kind: board.display?.kind ?? 'standby',
    params: board.display?.params ?? {}
  }
}

function screenUrl(matchId: string, code: string) {
  const { origin, pathname, search } = window.location
  // 保留入口查询参数（发布平台的 ?sharecode= 访问校验必须带在入口 URL 上，否则扫码提示「链接不完整」）
  return `${origin}${pathname}${search}#/screen?matchId=${encodeURIComponent(matchId)}&code=${encodeURIComponent(code)}`
}

export const ScreenConsolePage = () => {
  const { message } = App.useApp()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<Board[]>([])
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [qrTarget, setQrTarget] = useState<{ name: string; url: string } | null>(null)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const res = await api.getBoards(targetMatchId)
        const boards = res || []
        setItems(boards)
        setDrafts(Object.fromEntries(boards.map((board) => [board.id, draftOf(board)])))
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
    else {
      setItems([])
      setDrafts({})
    }
  }, [matchId, load])

  const patchDraft = (boardId: string, patch: Partial<Draft>) => {
    setDrafts((current) => {
      const base = current[boardId]
      if (!base) return current
      const next = { ...base, ...patch }
      // 切换屏幕分型后，原内容类型不再适用，回落到该分型的第一项
      if (patch.category && !KIND_OPTIONS[patch.category].some((option) => option.value === next.kind)) {
        next.kind = KIND_OPTIONS[patch.category][0].value
        next.params = {}
      }
      return { ...current, [boardId]: next }
    })
  }

  const onSave = async (board: Board) => {
    if (!matchId) return
    const draft = drafts[board.id]
    if (!draft) return
    setSavingId(board.id)
    try {
      await api.setBoardDisplay(matchId, board.id, {
        category: draft.category,
        kind: draft.kind,
        params: draft.kind === 'welcome' ? { welcomeIndex: draft.params.welcomeIndex ?? 1 } : {}
      })
      message.success('已下发到大屏')
      load(matchId)
    } catch (err) {
      message.error(errorText(err, '下发失败'))
    } finally {
      setSavingId(null)
    }
  }

  const columns: ColumnsType<Board> = [
    {
      title: '屏幕',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (value: string) => <Typography.Text strong>{value || '未命名屏幕'}</Typography.Text>
    },
    {
      title: '屏幕分型',
      key: 'category',
      width: 200,
      render: (_, record) => {
        const draft = drafts[record.id]
        if (!draft) return null
        return (
          <Radio.Group
            value={draft.category}
            options={CATEGORY_OPTIONS}
            optionType='button'
            size='small'
            onChange={(event) => patchDraft(record.id, { category: event.target.value })}
          />
        )
      }
    },
    {
      title: '显示内容',
      key: 'kind',
      width: 520,
      render: (_, record) => {
        const draft = drafts[record.id]
        if (!draft) return null
        return (
          <Space direction='vertical' size={8}>
            <Radio.Group
              value={draft.kind}
              options={KIND_OPTIONS[draft.category]}
              size='small'
              onChange={(event) => patchDraft(record.id, { kind: event.target.value, params: {} })}
            />
            {draft.kind === 'welcome' ? (
              <InputNumber
                min={1}
                max={WELCOME_TEMPLATE_COUNT}
                value={draft.params.welcomeIndex ?? 1}
                addonBefore='模板'
                size='small'
                onChange={(value) => patchDraft(record.id, { params: { welcomeIndex: value ?? 1 } })}
              />
            ) : null}
          </Space>
        )
      }
    },
    {
      title: '投屏链接',
      key: 'url',
      width: 420,
      render: (_, record) => {
        if (!matchId) return null
        const url = screenUrl(matchId, record.code)
        return (
          <Space size={4} align='center'>
            <Typography.Text copyable={{ text: url }} ellipsis={{ tooltip: url }} style={{ maxWidth: 300 }}>
              {url}
            </Typography.Text>
            <Button
              type='link'
              size='small'
              icon={<QrcodeOutlined />}
              onClick={() => setQrTarget({ name: record.name || '未命名屏幕', url })}
            >
              二维码
            </Button>
          </Space>
        )
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='board:write'>
          <Button
            type='link'
            size='small'
            icon={<SaveOutlined />}
            loading={savingId === record.id}
            onClick={() => onSave(record)}
          >
            下发
          </Button>
        </PermissionGate>
      )
    }
  ]

  return (
    <>
      <Card
        title='投屏控制台'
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
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再设置它的现场屏幕' />
        ) : (
          <Table<Board>
            rowKey='id'
            columns={columns}
            dataSource={items}
            loading={loading}
            scroll={{ x: 'max-content' }}
            pagination={false}
          />
        )}
      </Card>

      <Modal
        open={qrTarget !== null}
        title={qrTarget ? `${qrTarget.name} · 投屏二维码` : '投屏二维码'}
        footer={null}
        onCancel={() => setQrTarget(null)}
        destroyOnClose
        width={360}
      >
        {qrTarget ? (
          <div className='screen-console-qr'>
            <QRCodeCanvas value={qrTarget.url} size={240} includeMargin />
            <Typography.Text copyable={{ text: qrTarget.url }} className='screen-console-qr-url'>
              {qrTarget.url}
            </Typography.Text>
            <Typography.Text type='secondary'>手机 / 平板扫码即可打开大屏，无需登录</Typography.Text>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
