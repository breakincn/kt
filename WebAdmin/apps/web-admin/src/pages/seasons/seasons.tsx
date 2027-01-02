import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  FileTextOutlined,
  PlusOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import {
  App,
  AutoComplete,
  Button,
  Card,
  DatePicker,
  Form,
  Image,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tooltip,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { api } from '../../apis/client'
import type { CreateSeasonPayload, Season } from '../../apis/client'
import { ImageUrlField } from '../../components/image-url-field'
import { SEASON_VISUAL_RECOMMENDED, SEASON_VISUAL_SLOTS } from '../../components/display-slots'
import { PermissionGate } from '../../hooks/permission/permission'
import { errorText, formatDateTime, formatDateTimeBrief } from '../../utils/format'
import {
  invalidateQueryCache,
  readQueryCache,
  seasonNameOptionsKey,
  writeQueryCache
} from '../../utils/query-cache'

const PAGE_SIZE = 20

type SeasonFormValues = {
  name: string
  logo?: string
  visual?: string
  startFrom: Dayjs
  endAt: Dayjs
}

function seasonLogo(record: Season): string | null {
  return record.logo || record.logoPath || null
}

function seasonVisual(record: Season): string | null {
  return record.visual || record.visualPath || null
}

export const SeasonsPage = () => {
  const { message } = App.useApp()
  const [form] = Form.useForm<SeasonFormValues>()
  const [introForm] = Form.useForm<{ content: string }>()
  const [items, setItems] = useState<Season[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  // null 表示新建，有值表示编辑该赛季
  const [editing, setEditing] = useState<Season | null>(null)
  const [introTarget, setIntroTarget] = useState<Season | null>(null)
  const [introOpen, setIntroOpen] = useState(false)
  const [introSaving, setIntroSaving] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [nameOptions, setNameOptions] = useState<{ value: string; label: string }[]>([])
  const [nameOptionsLoading, setNameOptionsLoading] = useState(false)
  const nameTimer = useRef<ReturnType<typeof setTimeout>>()
  const nameSeq = useRef(0)
  // 回车时若本次按键已经选中了下拉候选，就不再按关键字做模糊查询
  const pickedRef = useRef(false)
  // 输入框当前文本，用来判断「由非空变为空」以触发恢复全部
  const typedNameRef = useRef('')

  const load = useCallback(
    async (currentPage: number, name: string) => {
      setLoading(true)
      try {
        const params: { perPage: number; currentPage: number; name?: string } = {
          perPage: PAGE_SIZE,
          currentPage
        }
        if (name.trim()) params.name = name.trim()
        const res = await api.getSeasons(params)
        setItems(res?.data || [])
        setTotal(res?.pagination?.total || 0)
        setPage(currentPage)
      } catch (err) {
        message.error(errorText(err, '加载赛季失败'))
      } finally {
        setLoading(false)
      }
    },
    [message]
  )

  useEffect(() => {
    load(1, '')
  }, [load])

  const fetchNameOptions = useCallback(
    async (name: string) => {
      const key = seasonNameOptionsKey(name)
      const hit = readQueryCache<{ value: string; label: string }[]>(key)
      if (hit) {
        nameSeq.current += 1
        setNameOptionsLoading(false)
        setNameOptions(hit.value)
        return
      }
      const seq = ++nameSeq.current
      setNameOptionsLoading(true)
      setNameOptions([])
      try {
        const params: { perPage: number; currentPage: number; name?: string } = {
          perPage: PAGE_SIZE,
          currentPage: 1
        }
        if (name.trim()) params.name = name.trim()
        const res = await api.getSeasons(params)
        if (seq !== nameSeq.current) return
        const seen = new Set<string>()
        const options: { value: string; label: string }[] = []
        for (const season of res?.data || []) {
          const label = season.name || '未命名赛季'
          if (seen.has(label)) continue
          seen.add(label)
          options.push({ value: label, label })
        }
        setNameOptions(options)
        writeQueryCache(key, options)
      } catch (err) {
        if (seq !== nameSeq.current) return
        message.error(errorText(err, '加载赛季失败'))
      } finally {
        if (seq === nameSeq.current) setNameOptionsLoading(false)
      }
    },
    [message]
  )

  useEffect(
    () => () => {
      clearTimeout(nameTimer.current)
    },
    []
  )

  const onKeywordChange = (value: string) => {
    const text = typeof value === 'string' ? value : ''
    const previous = typedNameRef.current
    typedNameRef.current = text
    setKeyword(text)
    // 输入过程不查询；只有清空输入框（× 或删空）时恢复全部赛季
    if (!text && previous) load(1, '')
  }

  const onKeywordSearch = (text: string) => {
    clearTimeout(nameTimer.current)
    nameTimer.current = setTimeout(() => {
      void fetchNameOptions(text)
    }, 300)
  }

  const onKeywordDropdown = (open: boolean) => {
    pickedRef.current = false
    if (!open) return
    clearTimeout(nameTimer.current)
    void fetchNameOptions(keyword)
  }

  const onKeywordSelect = (name: string) => {
    pickedRef.current = true
    setTimeout(() => {
      pickedRef.current = false
    }, 0)
    typedNameRef.current = name
    setKeyword(name)
    load(1, name)
  }

  const onKeywordKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const picked = pickedRef.current
    pickedRef.current = false
    if (event.key !== 'Enter' || picked) return
    load(1, keyword)
  }

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      startFrom: dayjs().hour(9).minute(0).second(0),
      endAt: dayjs().hour(18).minute(0).second(0)
    })
    setOpen(true)
  }

  const openEdit = (record: Season) => {
    setEditing(record)
    form.setFieldsValue({
      name: record.name || '',
      logo: seasonLogo(record) || '',
      visual: seasonVisual(record) || '',
      startFrom: record.startFrom ? dayjs(record.startFrom) : undefined,
      endAt: record.endAt ? dayjs(record.endAt) : undefined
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
        visual: values.visual?.trim() || null,
        // 日期选择器只到分钟，秒统一归零，避免出现 09:00:36 这类脏数据
        startFrom: values.startFrom.second(0).format('YYYY-MM-DDTHH:mm:ss'),
        endAt: values.endAt.second(0).format('YYYY-MM-DDTHH:mm:ss')
      }
      if (editing) {
        await api.updateSeason(editing.id, payload)
        message.success('赛季已更新')
      } else {
        await api.createSeason(payload)
        message.success('赛季已创建')
      }
      invalidateQueryCache('season:')
      setOpen(false)
      form.resetFields()
      // 编辑留在当前页，新建回到第一页
      load(editing ? page : 1, keyword)
    } catch (err) {
      message.error(errorText(err, editing ? '更新赛季失败' : '创建赛季失败'))
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (record: Season) => {
    try {
      await api.deleteSeason(record.id)
      message.success('赛季已删除')
      // 赛事表的 seasonId 是级联删除，删赛季会连带删掉其赛事，赛事候选缓存也要清
      invalidateQueryCache('season:')
      invalidateQueryCache('match:')
      load(page, keyword)
    } catch (err) {
      message.error(errorText(err, '删除赛季失败'))
    }
  }

  const openIntroduction = async (record: Season) => {
    setIntroTarget(record)
    introForm.resetFields()
    setIntroOpen(true)
    try {
      const res = await api.getSeasonIntroduction(record.id)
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
      await api.saveSeasonIntroduction(introTarget.id, values.content)
      message.success('介绍已保存')
      setIntroOpen(false)
    } catch (err) {
      message.error(errorText(err, '保存介绍失败'))
    } finally {
      setIntroSaving(false)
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
      title: '赛季时间',
      key: 'seasonDate',
      width: 320,
      render: (_, record) => {
        const start = formatDateTimeBrief(record.startFrom)
        const end = formatDateTimeBrief(record.endAt)
        if (!start && !end) return <Typography.Text type='secondary'>—</Typography.Text>
        return (
          <Typography.Text style={{ whiteSpace: 'nowrap' }}>{[start, end].filter(Boolean).join(' ~ ')}</Typography.Text>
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
      width: 220,
      fixed: 'right',
      render: (_, record) => (
        <PermissionGate code='season:write'>
          <Space>
            <Tooltip title='修改名称、时间、Logo 与宣传图'>
              <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
                编辑
              </Button>
            </Tooltip>
            <Button type='link' size='small' icon={<FileTextOutlined />} onClick={() => openIntroduction(record)}>
              介绍
            </Button>
            <Popconfirm
              title='删除该赛季'
              description='赛季下的所有赛事、项目、报名与赛程都会一并删除，且不可恢复，确定继续？'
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
        title='赛季管理'
        extra={
          <Space>
            <AutoComplete
              allowClear
              placeholder='搜索赛季名称'
              style={{ width: 240 }}
              value={keyword}
              options={nameOptions}
              suffixIcon={<DownOutlined />}
              notFoundContent={nameOptionsLoading ? '加载中…' : '无匹配赛季'}
              onChange={onKeywordChange}
              onSearch={onKeywordSearch}
              onSelect={onKeywordSelect}
              onKeyDown={onKeywordKeyDown}
              onDropdownVisibleChange={onKeywordDropdown}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                invalidateQueryCache('season:')
                load(page, keyword)
              }}
              loading={loading}
            >
              刷新
            </Button>
            <PermissionGate code='season:write'>
              <Button type='primary' icon={<PlusOutlined />} onClick={openCreate}>
                新建赛季
              </Button>
            </PermissionGate>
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
            onChange: (next) => load(next, keyword)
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
          <Form.Item
            label='赛季开始'
            name='startFrom'
            rules={[{ required: true, message: '请选择赛季开始时间' }]}
          >
            <DatePicker showTime={{ format: 'HH:mm' }} format='YYYY-MM-DD HH:mm' style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label='赛季结束'
            name='endAt'
            dependencies={['startFrom']}
            rules={[
              { required: true, message: '请选择赛季结束时间' },
              ({ getFieldValue }) => ({
                validator(_, value: Dayjs) {
                  const start = getFieldValue('startFrom') as Dayjs | undefined
                  if (!value || !start || !value.isBefore(start)) return Promise.resolve()
                  return Promise.reject(new Error('赛季结束时间不能早于开始时间'))
                }
              })
            ]}
          >
            <DatePicker showTime={{ format: 'HH:mm' }} format='YYYY-MM-DD HH:mm' style={{ width: '100%' }} />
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

      <Modal
        title={`赛季介绍 · ${introTarget?.name || ''}`}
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
            extra='小程序端赛季详情页展示的文案'
          >
            <Input.TextArea rows={8} placeholder='输入赛季简介、赛程安排、参赛说明等' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
