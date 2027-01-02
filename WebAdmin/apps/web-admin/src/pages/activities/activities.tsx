import { EditOutlined, PlusOutlined, ReloadOutlined, SolutionOutlined } from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../apis/client'
import type { Activity, Gender, InputField, MatchEvent, PaymentType, SaveActivityPayload, UploadField } from '../../apis/client'
import { MatchSelect } from '../../components/match-select'
import { useSelectedMatch } from '../../hooks/match-selection/match-selection'
import { PermissionGate } from '../../hooks/permission/permission'
import {
  GENDER_LABELS,
  INPUT_FIELD_LABELS,
  PAYMENT_TYPE_LABELS,
  UPLOAD_FIELD_LABELS,
  errorText,
  formatDateTime
} from '../../utils/format'

const DATE_FORMAT = 'YYYY-MM-DD'
const ISO_FORMAT = 'YYYY-MM-DDTHH:mm:ss'

type RangeValue = [Dayjs | null, Dayjs | null]

type ActivityFormValues = {
  eventId: string
  maxNumOfApps: number
  registrationDateSpan: [Dayjs, Dayjs]
  needCheckIn: boolean
  checkInDateSpan?: RangeValue
  genderRequirement?: Gender
  needBirthday: boolean
  birthdayRange?: RangeValue
  needTeamAmount: boolean
  teamMin?: number
  teamMax?: number
  inputFields: InputField[]
  uploadFields: UploadField[]
  paymentType: PaymentType
  fee?: number
  remark?: string
}

const INPUT_FIELD_OPTIONS = Object.entries(INPUT_FIELD_LABELS).map(([value, label]) => ({ value, label }))
const UPLOAD_FIELD_OPTIONS = Object.entries(UPLOAD_FIELD_LABELS).map(([value, label]) => ({ value, label }))
const GENDER_OPTIONS = Object.entries(GENDER_LABELS).map(([value, label]) => ({ value, label }))
const PAYMENT_OPTIONS = Object.entries(PAYMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }))

/** 服务端只允许在报名开始前修改配置 */
function isEditable(record: Activity): boolean {
  const start = record.registrationDateSpan?.startFrom
  if (!start) return true
  const parsed = dayjs(start)
  return parsed.isValid() ? dayjs().isBefore(parsed) : true
}

export const ActivitiesPage = () => {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [form] = Form.useForm<ActivityFormValues>()
  const [matchId, setMatchId] = useSelectedMatch()
  const [items, setItems] = useState<Activity[]>([])
  const [events, setEvents] = useState<MatchEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)

  const needCheckIn = Form.useWatch('needCheckIn', form)
  const needBirthday = Form.useWatch('needBirthday', form)
  const needTeamAmount = Form.useWatch('needTeamAmount', form)
  const paymentType = Form.useWatch('paymentType', form)

  const load = useCallback(
    async (targetMatchId: string) => {
      setLoading(true)
      try {
        const [activities, eventList] = await Promise.all([
          api.getActivities(targetMatchId),
          api.getEvents(targetMatchId).catch(() => [] as MatchEvent[])
        ])
        setItems(activities || [])
        setEvents(eventList || [])
      } catch (err) {
        message.error(errorText(err, '加载报名活动失败'))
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
      setEvents([])
    }
  }, [matchId, load])

  /** 已经配置过报名活动的项目不能再建（服务端 eventId 唯一） */
  const eventOptions = useMemo(() => {
    const usedEventIds = new Set(items.map((activity) => activity.event?.id || activity.eventId))
    return events
      .filter((event) => !usedEventIds.has(event.id))
      .map((event) => ({ value: event.id, label: event.name || '未命名项目' }))
  }, [events, items])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      maxNumOfApps: 32,
      needCheckIn: false,
      needBirthday: false,
      needTeamAmount: false,
      inputFields: ['realName', 'phone'],
      uploadFields: [],
      paymentType: 'free'
    })
    setOpen(true)
  }

  const openEdit = (record: Activity) => {
    setEditing(record)
    form.resetFields()
    const requirement = record.requirement || {}
    form.setFieldsValue({
      eventId: record.event?.id || record.eventId,
      maxNumOfApps: record.maxNumOfApps,
      registrationDateSpan: [
        dayjs(record.registrationDateSpan?.startFrom),
        dayjs(record.registrationDateSpan?.endAt)
      ] as [Dayjs, Dayjs],
      needCheckIn: !!record.checkInDateSpan,
      checkInDateSpan: record.checkInDateSpan
        ? ([dayjs(record.checkInDateSpan.startFrom), dayjs(record.checkInDateSpan.endAt)] as RangeValue)
        : undefined,
      genderRequirement: (requirement.genderRequirement as Gender) || undefined,
      needBirthday: !!requirement.birthdayRequirement,
      birthdayRange: requirement.birthdayRequirement
        ? ([dayjs(requirement.birthdayRequirement.startFrom), dayjs(requirement.birthdayRequirement.endAt)] as RangeValue)
        : undefined,
      needTeamAmount: !!requirement.teamMemberAmountRequirement,
      teamMin: requirement.teamMemberAmountRequirement?.min,
      teamMax: requirement.teamMemberAmountRequirement?.max,
      inputFields: (record.inputFields || []) as InputField[],
      uploadFields: (record.uploadFields || []) as UploadField[],
      paymentType: (record.payment?.paymentType as PaymentType) || 'free',
      fee: record.payment?.fee ?? undefined,
      remark: record.remark || ''
    })
    setOpen(true)
  }

  const onSave = async () => {
    let values: ActivityFormValues
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    const eventId = editing ? editing.event?.id || editing.eventId || values.eventId : values.eventId
    if (!eventId) {
      message.error('请选择关联的赛事项目')
      return
    }
    const payload: SaveActivityPayload = {
      eventId,
      maxNumOfApps: Number(values.maxNumOfApps),
      requirement: {
        birthdayRequirement:
          values.needBirthday && values.birthdayRange?.[0] && values.birthdayRange?.[1]
            ? {
                startFrom: values.birthdayRange[0].format(ISO_FORMAT),
                endAt: values.birthdayRange[1].format(ISO_FORMAT)
              }
            : null,
        teamMemberAmountRequirement:
          values.needTeamAmount && values.teamMin !== undefined && values.teamMax !== undefined
            ? { min: Number(values.teamMin), max: Number(values.teamMax) }
            : null,
        genderRequirement: values.genderRequirement || null
      },
      registrationDateSpan: {
        startFrom: values.registrationDateSpan[0].format(ISO_FORMAT),
        endAt: values.registrationDateSpan[1].format(ISO_FORMAT)
      },
      checkInDateSpan:
        values.needCheckIn && values.checkInDateSpan?.[0] && values.checkInDateSpan?.[1]
          ? {
              startFrom: values.checkInDateSpan[0].format(ISO_FORMAT),
              endAt: values.checkInDateSpan[1].format(ISO_FORMAT)
            }
          : null,
      inputFields: values.inputFields || [],
      uploadFields: values.uploadFields || [],
      payment: {
        paymentType: values.paymentType,
        fee: values.paymentType === 'custom' ? Number(values.fee) : null
      },
      remark: values.remark?.trim() || null
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateActivity(editing.id, payload)
        message.success('报名配置已更新')
      } else {
        await api.createActivity(payload)
        message.success('报名活动已创建')
      }
      setOpen(false)
      form.resetFields()
      if (matchId) load(matchId)
    } catch (err) {
      message.error(errorText(err, editing ? '更新报名配置失败' : '创建报名活动失败'))
    } finally {
      setSaving(false)
    }
  }

  const columns: ColumnsType<Activity> = [
    {
      title: '关联项目',
      key: 'event',
      width: 200,
      render: (_, record) => <Typography.Text strong>{record.event?.name || '未知项目'}</Typography.Text>
    },
    {
      title: '报名时间',
      key: 'registration',
      width: 230,
      render: (_, record) =>
        `${formatDateTime(record.registrationDateSpan?.startFrom) || '?'} ~ ${
          formatDateTime(record.registrationDateSpan?.endAt) || '?'
        }`
    },
    {
      title: '检录时间',
      key: 'checkIn',
      width: 230,
      render: (_, record) =>
        record.checkInDateSpan
          ? `${formatDateTime(record.checkInDateSpan.startFrom) || '?'} ~ ${
              formatDateTime(record.checkInDateSpan.endAt) || '?'
            }`
          : <Typography.Text type='secondary'>无需检录</Typography.Text>
    },
    {
      title: '名额上限',
      dataIndex: 'maxNumOfApps',
      key: 'maxNumOfApps',
      width: 96,
      render: (value: number) => value ?? '—'
    },
    {
      title: '收费',
      key: 'payment',
      width: 110,
      render: (_, record) =>
        record.payment?.paymentType === 'custom' ? (
          <Tag color='gold'>¥{record.payment.fee}</Tag>
        ) : (
          <Tag>免费</Tag>
        )
    },
    {
      title: '报名信息与要求',
      key: 'fields',
      render: (_, record) => {
        const requirement = record.requirement || {}
        const requirementTags: string[] = []
        if (requirement.genderRequirement) {
          requirementTags.push(`限${GENDER_LABELS[requirement.genderRequirement] || ''}性`)
        }
        if (requirement.birthdayRequirement) requirementTags.push('限制出生日期')
        if (requirement.teamMemberAmountRequirement) {
          requirementTags.push(
            `团队 ${requirement.teamMemberAmountRequirement.min}~${requirement.teamMemberAmountRequirement.max} 人`
          )
        }
        return (
          <Space wrap>
            {(record.inputFields || []).map((field) => (
              <Tag key={field} color='blue'>
                {INPUT_FIELD_LABELS[field] || field}
              </Tag>
            ))}
            {(record.uploadFields || []).map((field) => (
              <Tag key={field} color='purple'>
                {UPLOAD_FIELD_LABELS[field] || field}
              </Tag>
            ))}
            {requirementTags.map((tag) => (
              <Tag key={tag} color='default'>
                {tag}
              </Tag>
            ))}
          </Space>
        )
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <PermissionGate code='activity:write'>
            {isEditable(record) ? (
              <Button type='link' size='small' icon={<EditOutlined />} onClick={() => openEdit(record)}>
                编辑
              </Button>
            ) : (
              <Tooltip title='报名已开始或已结束，服务端不允许再修改配置'>
                <Typography.Text type='secondary'>不可编辑</Typography.Text>
              </Tooltip>
            )}
          </PermissionGate>
          <PermissionGate code='application:read'>
            <Button
              type='link'
              size='small'
              icon={<SolutionOutlined />}
              onClick={() =>
                navigate(`/applications?matchId=${encodeURIComponent(matchId || '')}&activityId=${encodeURIComponent(record.id)}`)
              }
            >
              报名审批
            </Button>
          </PermissionGate>
        </Space>
      )
    }
  ]

  return (
    <>
      <Card
        title='报名活动'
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
            <PermissionGate code='activity:write'>
              <Button
                type='primary'
                icon={<PlusOutlined />}
                onClick={openCreate}
                disabled={!matchId || eventOptions.length === 0}
              >
                新建报名活动
              </Button>
            </PermissionGate>
          </Space>
        }
      >
        {!matchId ? (
          <Alert type='info' showIcon message='请先在右上角选择一场赛事，再管理它下面各项目的报名配置' />
        ) : (
          <>
            <Alert
              type='info'
              showIcon
              style={{ marginBottom: 16 }}
              message='每个赛事项目只能有一个报名活动；配置了检录时间后，审核通过的报名会先进入「未到场」，现场签到后才算「已检录」'
            />
            {eventOptions.length === 0 ? (
              <Alert
                type='warning'
                showIcon
                style={{ marginBottom: 16 }}
                message='该赛事下所有项目都已配置报名活动，如需新增请先到「赛事项目」创建新项目'
              />
            ) : null}
            <Table<Activity>
              rowKey='id'
              columns={columns}
              dataSource={items}
              loading={loading}
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 20, showTotal: (count) => `共 ${count} 个报名活动` }}
            />
          </>
        )}
      </Card>

      <Modal
        title={editing ? '编辑报名配置' : '新建报名活动'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={onSave}
        okText={editing ? '保存修改' : '创建'}
        cancelText='取消'
        confirmLoading={saving}
        destroyOnClose
        width={720}
      >
        <Form form={form} layout='vertical' preserve={false}>
          <Form.Item
            label='关联赛事项目'
            name='eventId'
            rules={[{ required: true, message: '请选择关联的赛事项目' }]}
            extra={editing ? '创建后不可更换关联项目' : '只能选择尚未配置报名活动的项目'}
          >
            <Select options={eventOptions} disabled={!!editing} placeholder='选择项目' showSearch optionFilterProp='label' />
          </Form.Item>
          <Form.Item
            label='报名名额上限'
            name='maxNumOfApps'
            rules={[{ required: true, message: '请输入名额上限' }]}
          >
            <InputNumber min={1} precision={0} style={{ width: 200 }} />
          </Form.Item>
          <Form.Item
            label='报名时间'
            name='registrationDateSpan'
            rules={[{ required: true, message: '请选择报名起止日期' }]}
            extra='报名开始后配置将不可修改'
          >
            <DatePicker.RangePicker format={DATE_FORMAT} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label='需要现场检录' name='needCheckIn' valuePropName='checked'>
            <Switch />
          </Form.Item>
          {needCheckIn ? (
            <Form.Item
              label='检录时间'
              name='checkInDateSpan'
              rules={[{ required: true, message: '请选择检录起止日期' }]}
            >
              <DatePicker.RangePicker format={DATE_FORMAT} style={{ width: '100%' }} />
            </Form.Item>
          ) : null}

          <Typography.Text strong>报名要求</Typography.Text>
          <Form.Item label='性别要求' name='genderRequirement' style={{ marginTop: 8 }} extra='留空表示不限'>
            <Select allowClear placeholder='不限' options={GENDER_OPTIONS} style={{ width: 200 }} />
          </Form.Item>
          <Form.Item label='限制出生日期' name='needBirthday' valuePropName='checked'>
            <Switch />
          </Form.Item>
          {needBirthday ? (
            <Form.Item
              label='出生日期范围'
              name='birthdayRange'
              rules={[{ required: true, message: '请选择出生日期范围' }]}
            >
              <DatePicker.RangePicker format={DATE_FORMAT} style={{ width: '100%' }} />
            </Form.Item>
          ) : null}
          <Form.Item label='限制团队人数' name='needTeamAmount' valuePropName='checked'>
            <Switch />
          </Form.Item>
          {needTeamAmount ? (
            <Space>
              <Form.Item
                label='最少人数'
                name='teamMin'
                rules={[{ required: true, message: '请输入最少人数' }]}
              >
                <InputNumber min={1} precision={0} style={{ width: 140 }} />
              </Form.Item>
              <Form.Item
                label='最多人数'
                name='teamMax'
                dependencies={['teamMin']}
                rules={[
                  { required: true, message: '请输入最多人数' },
                  ({ getFieldValue }) => ({
                    validator(_, value: number | undefined) {
                      const min = getFieldValue('teamMin') as number | undefined
                      if (value === undefined || min === undefined || value >= min) return Promise.resolve()
                      return Promise.reject(new Error('最多人数不能小于最少人数'))
                    }
                  })
                ]}
              >
                <InputNumber min={1} precision={0} style={{ width: 140 }} />
              </Form.Item>
            </Space>
          ) : null}

          <Typography.Text strong>报名信息</Typography.Text>
          <Form.Item
            label='必填输入项'
            name='inputFields'
            style={{ marginTop: 8 }}
            rules={[{ required: true, message: '请至少选择一项必填输入项' }]}
          >
            <Checkbox.Group options={INPUT_FIELD_OPTIONS} />
          </Form.Item>
          <Form.Item label='必传图片' name='uploadFields' extra='可留空，表示不需要上传材料'>
            <Checkbox.Group options={UPLOAD_FIELD_OPTIONS} />
          </Form.Item>

          <Typography.Text strong>收费</Typography.Text>
          <Form.Item label='收费方式' name='paymentType' style={{ marginTop: 8 }} rules={[{ required: true }]}>
            <Radio.Group options={PAYMENT_OPTIONS} />
          </Form.Item>
          {paymentType === 'custom' ? (
            <Form.Item
              label='报名费（元）'
              name='fee'
              rules={[{ required: true, message: '请输入报名费金额' }]}
            >
              <InputNumber min={1} precision={2} style={{ width: 200 }} />
            </Form.Item>
          ) : null}
          <Form.Item label='报名备注' name='remark' extra='选填，展示在报名页'>
            <Input.TextArea rows={3} placeholder='如 请自备护具、提前 30 分钟到场检录' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
