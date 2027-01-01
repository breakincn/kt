import { DeleteOutlined, EditOutlined, FileTextOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Cascader,
  DatePicker,
  Form,
  Image,
  Input,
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
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../../apis/client'
import type { CreateMatchPayload, Match, Season } from '../../apis/client'
import { ImageUrlField } from '../../components/image-url-field'
import { MATCH_VISUAL_RECOMMENDED, MATCH_VISUAL_SLOTS } from '../../components/display-slots'
import { PermissionGate } from '../../hooks/permission/permission'
import { errorText, formatDateTime, matchStatusLabel, resolveMatchStatus } from '../../utils/format'
import {
  composeRegionAddress,
  findRegionPath,
  loadRegionOptions,
  resolveRegionSelection
} from '../../utils/region'
import type { RegionOption } from '../../utils/region'

const PAGE_SIZE = 20

type MatchFormValues = {
  name: string
  visual?: string
  competitionStartFrom: Dayjs
  competitionEndAt: Dayjs
  // Cascader 的 value 路径（省 / 市 / 区县），选填
  region?: string[]
  // 详细地址；旧数据或只填此栏时按自由文本地址保存
  addressDetail?: string
  seasonId?: string
}

const STATUS_COLORS: Record<string, string> = {
  new: 'default',
  running: 'processing',
  finished: 'success'
}

// 服务端 Match 实体的 seasonId / competitionDate setter 要求赛事处于「未开始」，
// 否则整个 PUT 会抛错，因此只有 new 状态允许编辑
function isEditable(record: Match): boolean {
  return resolveMatchStatus(record) === 'new'
}

function matchVisual(record: Match): string | null {
  return record.visual || record.visualPath || null
}

export const MatchesPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<MatchFormValues>()
  const [introForm] = Form.useForm<{ content: string }>()
  const [items, setItems] = useState<Match[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [seasons, setSeasons] = useState<Season[]>([])
  const [seasonsLoading, setSeasonsLoading] = useState(false)
  const [regionOptions, setRegionOptions] = useState<RegionOption[]>([])
  const [regionLoading, setRegionLoading] = useState(false)
  // null 表示新建，有值表示编辑该赛事
  const [editing, setEditing] = useState<Match | null>(null)
  const [introTarget, setIntroTarget] = useState<Match | null>(null)
  const [introOpen, setIntroOpen] = useState(false)
  const [introSaving, setIntroSaving] = useState(false)

  const load = useCallback(
    async (currentPage: number, name: string) => {
      setLoading(true)
      try {
        const params: { perPage: number; currentPage: number; name?: string } = {
          perPage: PAGE_SIZE,
          currentPage
        }
        if (name.trim()) params.name = name.trim()
        const res = await api.getMatches(params)
        setItems(res?.data || [])
        setTotal(res?.pagination?.total || 0)
        setPage(currentPage)
      } catch (err) {
        message.error(errorText(err, '加载赛事失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    load(1, '')
  }, [load])

  const loadSeasons = useCallback(async () => {
    setSeasonsLoading(true)
    try {
      const res = await api.getSeasons({ perPage: 50, currentPage: 1 })
      setSeasons(res?.data || [])
    } catch {
      // 赛季列表拉取失败不阻塞创建赛事，管理员仍可不关联赛季
    } finally {
      setSeasonsLoading(false)
    }
  }, [])

  // 行政区划数据较大，按需加载（dynamic import 单独分包），首次打开弹窗时加载一次后复用
  const ensureRegionOptions = useCallback(async (): Promise<RegionOption[]> => {
    if (regionOptions.length) return regionOptions
    setRegionLoading(true)
    try {
      const options = await loadRegionOptions()
      setRegionOptions(options)
      return options
    } catch (err) {
      message.error(errorText(err, '加载行政区划数据失败，请重试'))
      return []
    } finally {
      setRegionLoading(false)
    }
  }, [regionOptions, message])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      competitionStartFrom: dayjs().hour(9).minute(0).second(0),
      competitionEndAt: dayjs().hour(18).minute(0).second(0)
    })
    void ensureRegionOptions()
    loadSeasons()
    setOpen(true)
  }

  const openEdit = async (record: Match) => {
    const options = await ensureRegionOptions()
    setEditing(record)
    form.resetFields()
    const location = record.location
    // 只有省 / 市 / 详细地址齐全且能在行政区划数据里匹配上，才回填三级联动；
    // 其余（历史自由文本地址、行政区划调整后对不上的旧数据）回退为「详细地址」里放完整原文
    const structured = !location?.province || !location?.city || !location?.detail ? null : location
    const regionPath =
      structured && options.length
        ? findRegionPath(options, {
            province: structured.province,
            city: structured.city,
            district: structured.district
          })
        : null
    form.setFieldsValue({
      name: record.name || '',
      visual: matchVisual(record) || '',
      competitionStartFrom: record.competitionStartFrom ? dayjs(record.competitionStartFrom) : undefined,
      competitionEndAt: record.competitionEndAt ? dayjs(record.competitionEndAt) : undefined,
      region: regionPath ?? undefined,
      addressDetail: regionPath && structured?.detail ? structured.detail : location?.address || '',
      seasonId: record.season?.id || undefined
    })
    loadSeasons()
    setOpen(true)
  }

  const onSave = async () => {
    let values: MatchFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }

    // 地址三选一：选了省市区 → 结构化地址；只填详细地址 → 旧式自由文本地址；都空 → 不设置地点
    const detail = values.addressDetail?.trim() || ''
    let location: CreateMatchPayload['location'] = null
    if (values.region?.length) {
      const selection = resolveRegionSelection(regionOptions, values.region)
      if (!selection) {
        message.error('行政区划数据已更新，请重新选择省 / 市 / 区县')
        return
      }
      location = {
        // 编辑时保留原有经纬度，表单只改地址，否则会被清空
        coordinate: editing?.location?.coordinate || null,
        address: composeRegionAddress(selection, detail),
        province: selection.province,
        city: selection.city,
        district: selection.district,
        detail
      }
    } else if (detail) {
      location = {
        coordinate: editing?.location?.coordinate || null,
        address: detail
      }
    }

    setSaving(true)
    try {
      // 服务端对 visual / location / seasonId 用的是 @IsNullable()：字段必须存在，留空只能传 null，
      // 完全不传（undefined）会校验失败
      const payload: CreateMatchPayload = {
        name: values.name.trim(),
        visual: values.visual?.trim() || null,
        competitionStartFrom: values.competitionStartFrom.format('YYYY-MM-DDTHH:mm:ss'),
        competitionEndAt: values.competitionEndAt.format('YYYY-MM-DDTHH:mm:ss'),
        location,
        seasonId: values.seasonId || null
      }
      if (editing) {
        await api.updateMatch(editing.id, payload)
        message.success('赛事已更新')
      } else {
        await api.createMatch(payload)
        message.success('赛事已创建')
      }
      setOpen(false)
      form.resetFields()
      // 编辑留在当前页，新建回到第一页
      load(editing ? page : 1, keyword)
    } catch (err) {
      message.error(errorText(err, editing ? '更新赛事失败' : '创建赛事失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: Match) => {
    try {
      await api.deleteMatch(record.id)
      message.success('赛事已删除')
      load(page, keyword)
    } catch (err) {
      message.error(errorText(err, '删除赛事失败'))
    }
  }

  const openIntroduction = async (record: Match) => {
    setIntroTarget(record)
    introForm.resetFields()
    setIntroOpen(true)
    try {
      const res = await api.getMatchIntroduction(record.id)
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
      await api.saveMatchIntroduction(introTarget.id, values.content)
      message.success('介绍已保存')
      setIntroOpen(false)
    } catch (err) {
      message.error(errorText(err, '保存介绍失败'))
    } finally {
      setIntroSaving(false)
    }
  }

  const columns: ColumnsType<Match> = [
    {
      title: '赛事名称',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => <Typography.Text strong>{value || '未命名赛事'}</Typography.Text>
    },
    {
      title: '宣传图',
      key: 'visual',
      width: 96,
      render: (_, record) => {
        const value = matchVisual(record)
        return value ? (
          <Image src={value} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <Typography.Text type='secondary'>—</Typography.Text>
        )
      }
    },
    {
      title: '所属赛季',
      key: 'season',
      width: 180,
      render: (_, record) => record.season?.name || <Typography.Text type='secondary'>未关联</Typography.Text>
    },
    {
      title: '比赛时间',
      key: 'time',
      width: 320,
      render: (_, record) => {
        const start = formatDateTime(record.competitionStartFrom)
        const end = formatDateTime(record.competitionEndAt)
        if (!start && !end) return '—'
        return `${start || '?'} ~ ${end || '?'}`
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (_, record) => {
        const status = resolveMatchStatus(record)
        const label = matchStatusLabel(status)
        return label ? <Tag color={STATUS_COLORS[status || ''] || 'default'}>{label}</Tag> : '—'
      }
    },
    {
      title: '比赛地址',
      key: 'address',
      render: (_, record) => record.location?.address || '—'
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='match:write'>
          <Space>
            {isEditable(record) ? (
              <Tooltip title='修改名称、时间、地址、所属赛季与宣传图'>
                <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  编辑
                </Button>
              </Tooltip>
            ) : (
              <Tooltip title='赛事已开始或已结束，服务端不允许再修改时间与所属赛季'>
                <Typography.Text type='secondary'>不可编辑</Typography.Text>
              </Tooltip>
            )}
            <Button type='link' size='small' icon={<FileTextOutlined />} onClick={() => openIntroduction(record)}>
              介绍
            </Button>
            <Popconfirm
              title='删除该赛事'
              description='赛事下的项目、官员、瞬间、报名、赛制与赛程都会一并删除，且不可恢复，确定继续？'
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
        title='赛事管理'
        extra={
          <Space>
            <Input.Search
              allowClear
              placeholder='搜索赛事名称'
              style={{ width: 240 }}
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onSearch={(value) => load(1, value)}
            />
            <Button icon={<ReloadOutlined />} onClick={() => load(page, keyword)} loading={loading}>
              刷新
            </Button>
            <PermissionGate code='match:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate}>
                新建赛事
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        <Table<Match>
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
            showTotal: (count) => `共 ${count} 场赛事`,
            onChange: (next) => load(next, keyword)
          }}
        />
      </Card>

      <Modal
        title={editing ? '编辑赛事' : '新建赛事'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建赛事'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={560}
        // 表单加长后在小屏幕上固定底部按钮，只滚动表单主体
        styles={{ body: { maxHeight: 'calc(100vh - 230px)', overflowY: 'auto' } }}
      >
        {editing ? (
          <Alert
            type='info'
            showIcon
            style={{ marginBottom: 16 }}
            message='保存后会覆盖该赛事的名称、时间、地址、所属赛季与宣传图'
          />
        ) : null}
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='赛事名称'
            name='name'
            rules={[
              { required: true, message: '请输入赛事名称' },
              { max: 60, message: '赛事名称不能超过 60 个字符' }
            ]}
          >
            <Input placeholder='如 2026 开跳街舞分站赛' allowClear />
          </Form.Item>
          <ImageUrlField
            name='visual'
            label='宣传图'
            placeholder='https://example.com/visual.jpg'
            extra='选填，可直接上传 png/jpg/webp（超过 1MB 会自动压缩），也可以填写已有图片链接'
            slots={MATCH_VISUAL_SLOTS}
            recommend={MATCH_VISUAL_RECOMMENDED}
          />
          <Form.Item
            label='比赛开始'
            name='competitionStartFrom'
            rules={[{ required: true, message: '请选择比赛开始时间' }]}
          >
            <DatePicker showTime={{ format: 'HH:mm' }} format='YYYY-MM-DD HH:mm' style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label='比赛结束'
            name='competitionEndAt'
            dependencies={['competitionStartFrom']}
            rules={[
              { required: true, message: '请选择比赛结束时间' },
              ({ getFieldValue }) => ({
                validator(_, value: Dayjs) {
                  const start = getFieldValue('competitionStartFrom') as Dayjs | undefined
                  if (!value || !start || !value.isBefore(start)) return Promise.resolve()
                  return Promise.reject(new Error('比赛结束时间不能早于开始时间'))
                }
              })
            ]}
          >
            <DatePicker showTime={{ format: 'HH:mm' }} format='YYYY-MM-DD HH:mm' style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label='比赛地址'
            name='region'
            extra='选填。选择省 / 市 / 区县后请填写下方详细地址；整项留空则不设置地点'
          >
            <Cascader
              options={regionOptions}
              placeholder={regionLoading ? '正在加载行政区划…' : '省 / 市 / 区县（可输入关键字搜索）'}
              allowClear
              showSearch={{
                filter: (inputValue, path) =>
                  path.some((option) => String(option.label ?? '').includes(inputValue.trim()))
              }}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item
            label='详细地址'
            name='addressDetail'
            dependencies={['region']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value: string | undefined) {
                  const region = getFieldValue('region') as string[] | undefined
                  if (region?.length && !(value || '').trim()) {
                    return Promise.reject(new Error('已选择省 / 市 / 区县，请填写详细地址'))
                  }
                  return Promise.resolve()
                }
              })
            ]}
            extra='未选择省 / 市 / 区县时，只按此处文本保存为自由地址；建议选择地区以便后续按城市筛选'
          >
            <Input placeholder='如 漕溪北路 1111 号 XX 体育馆' allowClear maxLength={120} />
          </Form.Item>
          <Form.Item label='所属赛季' name='seasonId' extra='选填，不选则为独立赛事'>
            <Select
              allowClear
              placeholder='不关联赛季'
              loading={seasonsLoading}
              options={seasons.map((season) => ({ value: season.id, label: season.name || '未命名赛季' }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`赛事介绍 · ${introTarget?.name || ''}`}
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
            extra='小程序端赛事详情页展示的文案'
          >
            <Input.TextArea rows={8} placeholder='输入赛事简介、赛程安排、参赛说明等' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
